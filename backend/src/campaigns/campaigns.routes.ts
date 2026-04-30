import { Router } from 'express';
import { CampaignsController } from './campaigns.controller';
import { authenticate, authorize } from '../shared/middleware/auth.middleware';
import { validate } from '../shared/middleware/validate.middleware';
import { createCampaignSchema, updateCampaignSchema } from './campaigns.schemas';

const router = Router();
const controller = new CampaignsController();

router.use(authenticate);

router.get('/', controller.list);
router.get('/:id', controller.getById);
router.post('/', authorize('ADMIN', 'MANAGER'), validate(createCampaignSchema), controller.create);
router.put('/:id', authorize('ADMIN', 'MANAGER'), validate(updateCampaignSchema), controller.update);
router.delete('/:id', authorize('ADMIN'), controller.delete);
router.post('/:id/agents', authorize('ADMIN', 'MANAGER', 'SUPERVISOR'), controller.assignAgents);
router.patch('/:id/status', authorize('ADMIN', 'MANAGER'), controller.updateStatus);

// Predictive Dialer routes
router.post('/:id/dialer/start', authorize('ADMIN', 'MANAGER', 'SUPERVISOR'), controller.startDialer);
router.post('/:id/dialer/cycle', authorize('ADMIN', 'MANAGER', 'SUPERVISOR'), controller.runDialerCycle);
router.post('/:id/dialer/pause', authorize('ADMIN', 'MANAGER', 'SUPERVISOR'), controller.pauseDialer);
router.post('/:id/dialer/stop', authorize('ADMIN', 'MANAGER', 'SUPERVISOR'), controller.stopDialer);
router.get('/:id/dialer/stats', controller.getDialerStats);

export { router as campaignsRouter };
