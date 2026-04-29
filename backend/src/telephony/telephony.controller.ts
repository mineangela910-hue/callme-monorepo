import { Response } from 'express';
import { AuthenticatedRequest } from '../shared/types';
import { logger } from '../utils/logger';

const FREESWITCH_ESL_HOST = process.env.FREESWITCH_ESL_HOST || 'localhost';
const FREESWITCH_ESL_PORT = process.env.FREESWITCH_ESL_PORT || '8021';
const FREESWITCH_ESL_PASSWORD = process.env.FREESWITCH_ESL_PASSWORD || 'ClueCon';

interface FreeSwitchCommand {
  command: string;
  args?: string;
}

async function sendESLCommand(cmd: FreeSwitchCommand): Promise<string> {
  logger.info({ cmd, host: FREESWITCH_ESL_HOST, port: FREESWITCH_ESL_PORT }, 'Sending ESL command');
  // Stub: In production, connect via ESL (Event Socket Library)
  return `OK: ${cmd.command} ${cmd.args || ''} (stub - ESL password: ${FREESWITCH_ESL_PASSWORD.substring(0, 2)}***)`;
}

export const telephonyController = {
  async originate(req: AuthenticatedRequest, res: Response) {
    const { destination, callerId, agentExtension } = req.body;
    const result = await sendESLCommand({
      command: 'originate',
      args: `{origination_caller_id_number=${String(callerId)}}sofia/internal/${String(destination)}@${FREESWITCH_ESL_HOST} &bridge(user/${String(agentExtension)})`,
    });
    res.json({ success: true, data: { result, destination: String(destination) } });
  },

  async hangup(req: AuthenticatedRequest, res: Response) {
    const { channelUuid } = req.body;
    const result = await sendESLCommand({
      command: 'uuid_kill',
      args: String(channelUuid),
    });
    res.json({ success: true, data: { result } });
  },

  async transfer(req: AuthenticatedRequest, res: Response) {
    const { channelUuid, destination, transferType = 'blind' } = req.body;
    const cmd = String(transferType) === 'attended' ? 'uuid_bridge' : 'uuid_transfer';
    const result = await sendESLCommand({
      command: cmd,
      args: `${String(channelUuid)} ${String(destination)}`,
    });
    res.json({ success: true, data: { result } });
  },

  async hold(req: AuthenticatedRequest, res: Response) {
    const { channelUuid, action = 'hold' } = req.body;
    const cmd = String(action) === 'unhold' ? 'uuid_media' : 'uuid_hold';
    const result = await sendESLCommand({ command: cmd, args: String(channelUuid) });
    res.json({ success: true, data: { result } });
  },

  async mute(req: AuthenticatedRequest, res: Response) {
    const { channelUuid, action = 'mute' } = req.body;
    const level = String(action) === 'unmute' ? '0' : '-4';
    const result = await sendESLCommand({
      command: 'uuid_audio',
      args: `${String(channelUuid)} start write level ${level}`,
    });
    res.json({ success: true, data: { result } });
  },

  async conference(req: AuthenticatedRequest, res: Response) {
    const { conferenceId, action = 'create', memberUuid } = req.body;
    const result = await sendESLCommand({
      command: 'conference',
      args: `${String(conferenceId)} ${String(action)} ${memberUuid ? String(memberUuid) : ''}`,
    });
    res.json({ success: true, data: { result } });
  },

  async spy(req: AuthenticatedRequest, res: Response) {
    const { targetExtension, supervisorExtension, mode = 'listen' } = req.body;
    const spyMode = String(mode) === 'whisper' ? 'w' : String(mode) === 'barge' ? 'B' : '';
    const result = await sendESLCommand({
      command: 'originate',
      args: `user/${String(supervisorExtension)} &eavesdrop(${String(targetExtension)}) ${spyMode}`,
    });
    res.json({ success: true, data: { result, mode: String(mode) } });
  },

  async recording(req: AuthenticatedRequest, res: Response) {
    const { channelUuid, action = 'start', filePath } = req.body;
    const cmd = String(action) === 'stop' ? 'uuid_record' : 'uuid_record';
    const args = String(action) === 'stop'
      ? `${String(channelUuid)} stop ${String(filePath)}`
      : `${String(channelUuid)} start ${String(filePath)}`;
    const result = await sendESLCommand({ command: cmd, args });
    res.json({ success: true, data: { result } });
  },

  async status(_req: AuthenticatedRequest, res: Response) {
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
  },

  async channels(_req: AuthenticatedRequest, res: Response) {
    const result = await sendESLCommand({ command: 'show', args: 'channels' });
    res.json({ success: true, data: { result, channels: [] } });
  },
};
