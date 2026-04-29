import { Router } from 'express';
import { contactsController } from './contacts.controller';
import { authenticate } from '../shared/middleware/auth.middleware';

const router = Router();
router.use(authenticate);

router.get('/', contactsController.list);
router.get('/:id', contactsController.getById);
router.post('/', contactsController.create);
router.put('/:id', contactsController.update);
router.delete('/:id', contactsController.delete);

export { router as contactsRouter };
