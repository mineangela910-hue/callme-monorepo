import { Router } from 'express';
import { aiOrchestratorController } from './ai-orchestrator.controller';
import { authenticate } from '../shared/middleware/auth.middleware';

const router = Router();
router.use(authenticate);

router.get('/health', aiOrchestratorController.healthCheck);
router.post('/transcribe', aiOrchestratorController.transcribe);
router.post('/summarize', aiOrchestratorController.summarize);
router.post('/sentiment', aiOrchestratorController.sentiment);
router.post('/quality-score', aiOrchestratorController.qualityScore);
router.post('/agent-assist', aiOrchestratorController.agentAssist);
router.post('/fraud-detection', aiOrchestratorController.fraudDetection);
router.post('/voice-biometrics', aiOrchestratorController.voiceBiometrics);
router.post('/tts', aiOrchestratorController.tts);
router.post('/coaching', aiOrchestratorController.coaching);

export { router as aiOrchestratorRouter };
