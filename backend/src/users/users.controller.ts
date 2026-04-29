import { Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../shared/prisma';
import { AuthenticatedRequest } from '../shared/types';
import { AppError } from '../shared/middleware/error.middleware';
import { CreateUserInput, UpdateUserInput } from './users.schemas';

export class UsersController {
  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { page = 1, limit = 20, role, status } = req.query;
      const tenantId = req.user!.tenantId;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const where: any = {
        tenantId,
        ...(role && { role: String(role) }),
        ...(status && { status: String(status) }),
      };

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where,
          select: {
            id: true, email: true, firstName: true, lastName: true,
            role: true, status: true, extension: true, lastLoginAt: true,
            createdAt: true,
          },
          skip: (Number(page) - 1) * Number(limit),
          take: Number(limit),
          orderBy: { createdAt: 'desc' },
        }),
        prisma.user.count({ where }),
      ]);

      res.json({
        success: true,
        data: users,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          totalPages: Math.ceil(total / Number(limit)),
        },
      });
    } catch (err) {
      next(err);
    }
  }

  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = await prisma.user.findFirst({
        where: { id: String(req.params.id), tenantId: req.user!.tenantId },
        select: {
          id: true, email: true, firstName: true, lastName: true,
          role: true, status: true, extension: true, avatar: true,
          lastLoginAt: true, createdAt: true, updatedAt: true,
        },
      });
      if (!user) throw new AppError(404, 'User not found');
      res.json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  }

  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const input = req.body as CreateUserInput;
      const tenantId = req.user!.tenantId;

      const existing = await prisma.user.findUnique({
        where: { tenantId_email: { tenantId, email: input.email } },
      });
      if (existing) throw new AppError(409, 'User with this email already exists');

      const passwordHash = await bcrypt.hash(input.password, 12);
      const user = await prisma.user.create({
        data: {
          tenantId,
          email: input.email,
          passwordHash,
          firstName: input.firstName,
          lastName: input.lastName,
          role: input.role,
          extension: input.extension,
        },
        select: {
          id: true, email: true, firstName: true, lastName: true,
          role: true, status: true, createdAt: true,
        },
      });

      res.status(201).json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  }

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const input = req.body as UpdateUserInput;
      const user = await prisma.user.updateMany({
        where: { id: String(req.params.id), tenantId: req.user!.tenantId },
        data: input,
      });
      if (user.count === 0) throw new AppError(404, 'User not found');
      res.json({ success: true, message: 'User updated' });
    } catch (err) {
      next(err);
    }
  }

  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (req.params.id === req.user!.userId) {
        throw new AppError(400, 'Cannot delete yourself');
      }
      const result = await prisma.user.deleteMany({
        where: { id: String(req.params.id), tenantId: req.user!.tenantId },
      });
      if (result.count === 0) throw new AppError(404, 'User not found');
      res.json({ success: true, message: 'User deleted' });
    } catch (err) {
      next(err);
    }
  }

  async updateStatus(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { status } = req.body;
      const result = await prisma.user.updateMany({
        where: { id: String(req.params.id), tenantId: req.user!.tenantId },
        data: { status },
      });
      if (result.count === 0) throw new AppError(404, 'User not found');
      res.json({ success: true, message: 'Status updated' });
    } catch (err) {
      next(err);
    }
  }
}
