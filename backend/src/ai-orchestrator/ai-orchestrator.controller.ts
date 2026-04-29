import { Response } from 'express';
import { AuthenticatedRequest } from '../shared/types';
import { logger } from '../utils/logger';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

async function callAIService(endpoint: string, body: Record<string, unknown>): Promise<unknown> {
  try {
    const response = await fetch(`${AI_SERVICE_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return await response.json();
  } catch (error) {
    logger.error({ error, endpoint }, 'AI service call failed');
    throw new Error(`AI service unavailable: ${endpoint}`);
  }
}

export const aiOrchestratorController = {
  async transcribe(req: AuthenticatedRequest, res: Response) {
    const { audioUrl, language = 'fr' } = req.body;
    const result = await callAIService('/api/v1/transcribe', { audio_url: String(audioUrl), language: String(language) });
    res.json({ success: true, data: result });
  },

  async summarize(req: AuthenticatedRequest, res: Response) {
    const { text, maxLength = 200 } = req.body;
    const result = await callAIService('/api/v1/summarize', { text: String(text), max_length: Number(maxLength) });
    res.json({ success: true, data: result });
  },

  async sentiment(req: AuthenticatedRequest, res: Response) {
    const { text } = req.body;
    const result = await callAIService('/api/v1/sentiment', { text: String(text) });
    res.json({ success: true, data: result });
  },

  async qualityScore(req: AuthenticatedRequest, res: Response) {
    const { transcription, agentId } = req.body;
    const result = await callAIService('/api/v1/quality-score', {
      transcription: String(transcription),
      agent_id: agentId ? String(agentId) : undefined,
    });
    res.json({ success: true, data: result });
  },

  async agentAssist(req: AuthenticatedRequest, res: Response) {
    const { transcription, context, leadInfo } = req.body;
    const result = await callAIService('/api/v1/agent-assist', {
      transcription: String(transcription),
      context: context || {},
      lead_info: leadInfo || {},
    });
    res.json({ success: true, data: result });
  },

  async fraudDetection(req: AuthenticatedRequest, res: Response) {
    const { callId, transcription, metadata } = req.body;
    const result = await callAIService('/api/v1/fraud-detection', {
      call_id: String(callId),
      transcription: String(transcription),
      metadata: metadata || {},
    });
    res.json({ success: true, data: result });
  },

  async voiceBiometrics(req: AuthenticatedRequest, res: Response) {
    const { audioUrl, speakerId, action = 'verify' } = req.body;
    const result = await callAIService('/api/v1/voice-biometrics', {
      audio_url: String(audioUrl),
      speaker_id: speakerId ? String(speakerId) : undefined,
      action: String(action),
    });
    res.json({ success: true, data: result });
  },

  async tts(req: AuthenticatedRequest, res: Response) {
    const { text, voice = 'fr-FR-Standard-A', speed = 1.0 } = req.body;
    const result = await callAIService('/api/v1/tts', {
      text: String(text),
      voice: String(voice),
      speed: Number(speed),
    });
    res.json({ success: true, data: result });
  },

  async coaching(req: AuthenticatedRequest, res: Response) {
    const { agentId, callIds, type = 'evaluation' } = req.body;
    const result = await callAIService('/api/v1/coaching', {
      agent_id: String(agentId),
      call_ids: callIds || [],
      type: String(type),
    });
    res.json({ success: true, data: result });
  },

  async healthCheck(_req: AuthenticatedRequest, res: Response) {
    try {
      const response = await fetch(`${AI_SERVICE_URL}/health`);
      const data = await response.json();
      res.json({ success: true, data });
    } catch {
      res.status(503).json({ success: false, error: 'AI service unavailable' });
    }
  },
};
