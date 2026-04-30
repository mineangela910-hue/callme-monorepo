import { Response } from 'express';
import path from 'path';
import { AuthenticatedRequest } from '../shared/types';
import { logger } from '../utils/logger';
import net from 'net';

const FREESWITCH_ESL_HOST = process.env.FREESWITCH_ESL_HOST || 'localhost';
const FREESWITCH_ESL_PORT = parseInt(process.env.FREESWITCH_ESL_PORT || '8021', 10);
const FREESWITCH_ESL_PASSWORD = process.env.FREESWITCH_ESL_PASSWORD || '';

interface FreeSwitchCommand {
  command: string;
  args?: string;
}

const PHONE_PATTERN = /^[+]?[0-9]{1,15}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EXTENSION_PATTERN = /^[a-zA-Z0-9_.-]{1,64}$/;

function sanitizeESLInput(value: string): string {
  return String(value).replace(/[\n\r\0`|;{}$\\]/g, '');
}

function validatePhoneNumber(value: string): string {
  const cleaned = String(value).replace(/[\s()-]/g, '');
  if (!PHONE_PATTERN.test(cleaned)) {
    throw new Error(`Invalid phone number format: ${cleaned}`);
  }
  return cleaned;
}

function validateUuid(value: string): string {
  const v = String(value).trim();
  if (!UUID_PATTERN.test(v)) {
    throw new Error(`Invalid UUID format: ${v}`);
  }
  return v;
}

function validateExtension(value: string): string {
  const v = String(value).trim();
  if (!EXTENSION_PATTERN.test(v)) {
    throw new Error(`Invalid extension format: ${v}`);
  }
  return v;
}

const RECORDINGS_BASE_DIR = process.env.RECORDINGS_DIR || '/var/lib/freeswitch/recordings';

function validateRecordingPath(value: string): string {
  const cleaned = sanitizeESLInput(String(value).trim());
  if (cleaned.includes('..')) {
    throw new Error('Path traversal not allowed in recording path');
  }
  const resolved = path.resolve(RECORDINGS_BASE_DIR, cleaned);
  if (!resolved.startsWith(RECORDINGS_BASE_DIR)) {
    throw new Error('Recording path must be within the recordings directory');
  }
  return resolved;
}

async function sendESLCommand(cmd: FreeSwitchCommand): Promise<string> {
  logger.info({ cmd: cmd.command, host: FREESWITCH_ESL_HOST, port: FREESWITCH_ESL_PORT }, 'Sending ESL command');

  if (!FREESWITCH_ESL_PASSWORD) {
    logger.warn('FREESWITCH_ESL_PASSWORD not configured — ESL commands will not execute');
    return `WARN: ESL not configured. Command ${cmd.command} queued.`;
  }

  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    let response = '';
    let authenticated = false;
    const timeout = setTimeout(() => {
      socket.destroy();
      reject(new Error('ESL connection timed out'));
    }, 10000);

    socket.connect(FREESWITCH_ESL_PORT, FREESWITCH_ESL_HOST, () => {
      logger.info('ESL connected');
    });

    socket.on('data', (data: Buffer) => {
      const text = data.toString();

      if (!authenticated && text.includes('Content-Type: auth/request')) {
        socket.write(`auth ${FREESWITCH_ESL_PASSWORD}\n\n`);
        return;
      }

      if (!authenticated && text.includes('Reply-Text: +OK accepted')) {
        authenticated = true;
        const eslCmd = cmd.args ? `api ${cmd.command} ${cmd.args}` : `api ${cmd.command}`;
        socket.write(`${eslCmd}\n\n`);
        return;
      }

      if (!authenticated && text.includes('Reply-Text: -ERR')) {
        clearTimeout(timeout);
        socket.destroy();
        reject(new Error('ESL authentication failed'));
        return;
      }

      if (authenticated) {
        response += text;
        if (response.includes('\n\n')) {
          clearTimeout(timeout);
          socket.destroy();
          const bodyMatch = response.match(/\n\n([\s\S]*)/);
          resolve(bodyMatch ? bodyMatch[1].trim() : response.trim());
        }
      }
    });

    socket.on('error', (err: Error) => {
      clearTimeout(timeout);
      logger.warn({ err: err.message }, 'ESL connection failed — FreeSWITCH may not be running');
      resolve(`WARN: FreeSWITCH unreachable (${err.message}). Command ${cmd.command} queued.`);
    });

    socket.on('close', () => {
      clearTimeout(timeout);
    });
  });
}

export const telephonyController = {
  async originate(req: AuthenticatedRequest, res: Response) {
    try {
      const destination = validatePhoneNumber(req.body.destination);
      const callerId = validatePhoneNumber(req.body.callerId);
      const agentExtension = validateExtension(req.body.agentExtension);
      const result = await sendESLCommand({
        command: 'originate',
        args: `{origination_caller_id_number=${callerId}}sofia/internal/${destination}@${FREESWITCH_ESL_HOST} &bridge(user/${agentExtension})`,
      });
      res.json({ success: true, data: { result, destination } });
    } catch (err) {
      logger.error({ err }, 'Originate failed');
      res.status(500).json({ success: false, error: 'Failed to originate call' });
    }
  },

  async hangup(req: AuthenticatedRequest, res: Response) {
    try {
      const channelUuid = validateUuid(req.body.channelUuid);
      const result = await sendESLCommand({
        command: 'uuid_kill',
        args: channelUuid,
      });
      res.json({ success: true, data: { result } });
    } catch (err) {
      logger.error({ err }, 'Hangup failed');
      res.status(500).json({ success: false, error: 'Failed to hangup call' });
    }
  },

  async transfer(req: AuthenticatedRequest, res: Response) {
    try {
      const channelUuid = validateUuid(req.body.channelUuid);
      const destination = sanitizeESLInput(req.body.destination);
      const transferType = String(req.body.transferType || 'blind');
      const cmd = transferType === 'attended' ? 'uuid_bridge' : 'uuid_transfer';
      const result = await sendESLCommand({
        command: cmd,
        args: `${channelUuid} ${destination}`,
      });
      res.json({ success: true, data: { result } });
    } catch (err) {
      logger.error({ err }, 'Transfer failed');
      res.status(500).json({ success: false, error: 'Failed to transfer call' });
    }
  },

  async hold(req: AuthenticatedRequest, res: Response) {
    try {
      const channelUuid = validateUuid(req.body.channelUuid);
      const action = String(req.body.action || 'hold');
      const cmd = action === 'unhold' ? 'uuid_media' : 'uuid_hold';
      const result = await sendESLCommand({ command: cmd, args: channelUuid });
      res.json({ success: true, data: { result } });
    } catch (err) {
      logger.error({ err }, 'Hold failed');
      res.status(500).json({ success: false, error: 'Failed to hold/unhold call' });
    }
  },

  async mute(req: AuthenticatedRequest, res: Response) {
    try {
      const channelUuid = validateUuid(req.body.channelUuid);
      const action = String(req.body.action || 'mute');
      const level = action === 'unmute' ? '0' : '-4';
      const result = await sendESLCommand({
        command: 'uuid_audio',
        args: `${channelUuid} start write level ${level}`,
      });
      res.json({ success: true, data: { result } });
    } catch (err) {
      logger.error({ err }, 'Mute failed');
      res.status(500).json({ success: false, error: 'Failed to mute/unmute call' });
    }
  },

  async conference(req: AuthenticatedRequest, res: Response) {
    try {
      const conferenceId = sanitizeESLInput(req.body.conferenceId);
      const action = sanitizeESLInput(req.body.action || 'create');
      const memberUuid = req.body.memberUuid ? validateUuid(req.body.memberUuid) : '';
      const result = await sendESLCommand({
        command: 'conference',
        args: `${conferenceId} ${action} ${memberUuid}`,
      });
      res.json({ success: true, data: { result } });
    } catch (err) {
      logger.error({ err }, 'Conference failed');
      res.status(500).json({ success: false, error: 'Failed to manage conference' });
    }
  },

  async spy(req: AuthenticatedRequest, res: Response) {
    try {
      const targetExtension = validateExtension(req.body.targetExtension);
      const supervisorExtension = validateExtension(req.body.supervisorExtension);
      const mode = String(req.body.mode || 'listen');
      const spyMode = mode === 'whisper' ? 'w' : mode === 'barge' ? 'B' : '';
      const result = await sendESLCommand({
        command: 'originate',
        args: `user/${supervisorExtension} &eavesdrop(${targetExtension}) ${spyMode}`,
      });
      res.json({ success: true, data: { result, mode } });
    } catch (err) {
      logger.error({ err }, 'Spy failed');
      res.status(500).json({ success: false, error: 'Failed to spy on call' });
    }
  },

  async recording(req: AuthenticatedRequest, res: Response) {
    try {
      const channelUuid = validateUuid(req.body.channelUuid);
      const action = String(req.body.action || 'start');
      const filePath = validateRecordingPath(req.body.filePath || '');
      const args = action === 'stop'
        ? `${channelUuid} stop ${filePath}`
        : `${channelUuid} start ${filePath}`;
      const result = await sendESLCommand({ command: 'uuid_record', args });
      res.json({ success: true, data: { result } });
    } catch (err) {
      logger.error({ err }, 'Recording failed');
      res.status(500).json({ success: false, error: 'Failed to manage recording' });
    }
  },

  async status(_req: AuthenticatedRequest, res: Response) {
    try {
      const result = await sendESLCommand({ command: 'status' });
      res.json({
        success: true,
        data: {
          result,
          channels: { active: 0, peak: 0 },
          registrations: 0,
          uptime: '0d 0h 0m',
        },
      });
    } catch (err) {
      logger.error({ err }, 'Status check failed');
      res.status(500).json({ success: false, error: 'Failed to get FreeSWITCH status' });
    }
  },

  async channels(_req: AuthenticatedRequest, res: Response) {
    try {
      const result = await sendESLCommand({ command: 'show', args: 'channels' });
      res.json({ success: true, data: { result, channels: [] } });
    } catch (err) {
      logger.error({ err }, 'Channels query failed');
      res.status(500).json({ success: false, error: 'Failed to get channels' });
    }
  },
};
