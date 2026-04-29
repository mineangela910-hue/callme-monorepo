import { Router } from 'express';
import { telephonyController } from './telephony.controller';
import { authenticate } from '../shared/middleware/auth.middleware';

const router = Router();
router.use(authenticate);

// Call control
router.post('/originate', telephonyController.originate);
router.post('/hangup', telephonyController.hangup);
router.post('/transfer', telephonyController.transfer);
router.post('/hold', telephonyController.hold);
router.post('/mute', telephonyController.mute);
router.post('/conference', telephonyController.conference);

// Supervisor
router.post('/spy', telephonyController.spy);

// Recording
router.post('/recording', telephonyController.recording);

// Status
router.get('/status', telephonyController.status);
router.get('/channels', telephonyController.channels);

export { router as telephonyRouter };
