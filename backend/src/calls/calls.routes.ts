import { Router } from 'express';
import { CallsController } from './calls.controller';
import { authenticate } from '../shared/middleware/auth.middleware';
import { validate } from '../shared/middleware/validate.middleware';
import { createCallSchema, updateCallSchema } from './calls.schemas';

const router = Router();
const controller = new CallsController();

router.use(authenticate);

router.get('/', controller.list);
router.get('/active', controller.getActive);
router.get('/stats', controller.getStats);
router.get('/:id', controller.getById);
router.post('/', validate(createCallSchema), controller.create);
router.put('/:id', validate(updateCallSchema), controller.update);
router.post('/:id/end', controller.endCall);
router.post('/:id/transfer', controller.transferCall);

export { router as callsRouter };
