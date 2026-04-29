import { Response, NextFunction } from 'express';
import { AuthService } from './auth.service';
import { AuthenticatedRequest, PERMISSIONS } from '../shared/types';
import { LoginInput, RegisterTenantInput, RefreshTokenInput } from './auth.schemas';

const authService = new AuthService();

export class AuthController {
  async registerTenant(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const input = req.body as RegisterTenantInput;
      const result = await authService.registerTenant(input);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async login(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const input = req.body as LoginInput;
      const result = await authService.login(input);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  async refreshToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { refreshToken } = req.body as RefreshTokenInput;
      const result = await authService.refreshToken(refreshToken);
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  async logout(_req: AuthenticatedRequest, res: Response) {
    res.json({ success: true, message: 'Logged out successfully' });
  }

  async getMe(req: AuthenticatedRequest, res: Response) {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }
    res.json({ success: true, user: req.user });
  }

  async getPermissions(req: AuthenticatedRequest, res: Response) {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }
    const permissions = PERMISSIONS[req.user.role] || [];
    res.json({ success: true, permissions });
  }
}
