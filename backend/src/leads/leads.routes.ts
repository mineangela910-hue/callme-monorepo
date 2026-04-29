import { Router } from 'express';
import { LeadsController } from './leads.controller';
import { authenticate } from '../shared/middleware/auth.middleware';
import { validate } from '../shared/middleware/validate.middleware';
import { createLeadSchema, updateLeadSchema } from './leads.schemas';

const router = Router();
const controller = new LeadsController();

router.use(authenticate);

router.get('/', controller.list);
router.get('/stats', controller.getStats);
router.get('/:id', controller.getById);
router.post('/', validate(createLeadSchema), controller.create);
router.put('/:id', validate(updateLeadSchema), controller.update);
router.delete('/:id', controller.delete);
router.post('/import', controller.importLeads);

export { router as leadsRouter };
