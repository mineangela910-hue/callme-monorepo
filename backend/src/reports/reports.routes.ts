import { Router } from 'express';
import { ReportsController } from './reports.controller';
import { authenticate, authorize } from '../shared/middleware/auth.middleware';

const router = Router();
const controller = new ReportsController();

router.use(authenticate);
router.use(authorize('ADMIN', 'MANAGER', 'SUPERVISOR'));

router.get('/dashboard', controller.getDashboard);
router.get('/agents', controller.getAgentPerformance);
router.get('/campaigns', controller.getCampaignStats);
router.get('/calls/hourly', controller.getHourlyCallVolume);

export { router as reportsRouter };
