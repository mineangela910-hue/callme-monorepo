import { Router } from 'express';
import { AuthController } from './auth.controller';
import { authenticate } from '../shared/middleware/auth.middleware';
import { validate } from '../shared/middleware/validate.middleware';
import { loginSchema, registerTenantSchema, refreshTokenSchema } from './auth.schemas';

const router = Router();
const controller = new AuthController();

router.post('/register', validate(registerTenantSchema), controller.registerTenant);
router.post('/login', validate(loginSchema), controller.login);
router.post('/refresh', validate(refreshTokenSchema), controller.refreshToken);
router.post('/logout', authenticate, controller.logout);
router.get('/me', authenticate, controller.getMe);
router.get('/permissions', authenticate, controller.getPermissions);

export { router as authRouter };
