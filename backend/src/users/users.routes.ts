import { Router } from 'express';
import { UsersController } from './users.controller';
import { authenticate, authorize } from '../shared/middleware/auth.middleware';
import { validate } from '../shared/middleware/validate.middleware';
import { createUserSchema, updateUserSchema } from './users.schemas';

const router = Router();
const controller = new UsersController();

router.use(authenticate);

router.get('/', authorize('ADMIN', 'MANAGER', 'SUPERVISOR'), controller.list);
router.get('/:id', controller.getById);
router.post('/', authorize('ADMIN', 'MANAGER'), validate(createUserSchema), controller.create);
router.put('/:id', authorize('ADMIN', 'MANAGER'), validate(updateUserSchema), controller.update);
router.delete('/:id', authorize('ADMIN'), controller.delete);
router.patch('/:id/status', authorize('ADMIN', 'MANAGER'), controller.updateStatus);

export { router as usersRouter };
