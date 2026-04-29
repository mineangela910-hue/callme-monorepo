import { Response, NextFunction } from 'express';
import { prisma } from '../shared/prisma';
import { AuthenticatedRequest } from '../shared/types';
import { AppError } from '../shared/middleware/error.middleware';
import { CreateCallInput, UpdateCallInput } from './calls.schemas';

export class CallsController {
  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { page = 1, limit = 20, direction, status, agentId, startDate, endDate } = req.query;
      const tenantId = req.user!.tenantId;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const where: any = { tenantId };
      if (direction) where.direction = String(direction);
      if (status) where.status = String(status);
      if (agentId) where.agentId = String(agentId);
      if (startDate || endDate) {
        where.startedAt = {};
        if (startDate) where.startedAt.gte = new Date(String(startDate));
        if (endDate) where.startedAt.lte = new Date(String(endDate));
      }

      const [calls, total] = await Promise.all([
        prisma.call.findMany({
          where,
          include: {
            lead: { select: { firstName: true, lastName: true, phone: true } },
            agent: { select: { firstName: true, lastName: true } },
            campaign: { select: { name: true } },
          },
          skip: (Number(page) - 1) * Number(limit),
          take: Number(limit),
          orderBy: { startedAt: 'desc' },
        }),
        prisma.call.count({ where }),
      ]);

      res.json({
        success: true,
        data: calls,
        pagination: {
          page: Number(page), limit: Number(limit), total,
          totalPages: Math.ceil(total / Number(limit)),
        },
      });
    } catch (err) {
      next(err);
    }
  }

  async getActive(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const calls = await prisma.call.findMany({
        where: {
          tenantId: req.user!.tenantId,
          status: { in: ['RINGING', 'IN_PROGRESS'] },
        },
        include: {
          lead: { select: { firstName: true, lastName: true, phone: true } },
          agent: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { startedAt: 'desc' },
      });
      res.json({ success: true, data: calls });
    } catch (err) {
      next(err);
    }
  }

  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const call = await prisma.call.findFirst({
        where: { id: String(req.params.id), tenantId: req.user!.tenantId },
        include: {
          lead: true,
          agent: { select: { firstName: true, lastName: true, email: true } },
          campaign: { select: { name: true } },
          recording: true,
          aiAnalysis: true,
        },
      });
      if (!call) throw new AppError(404, 'Call not found');
      res.json({ success: true, data: call });
    } catch (err) {
      next(err);
    }
  }

  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const input = req.body as CreateCallInput;
      const call = await prisma.call.create({
        data: {
          tenantId: req.user!.tenantId,
          agentId: req.user!.userId,
          phoneNumber: input.phoneNumber,
          direction: input.direction,
          leadId: input.leadId,
          campaignId: input.campaignId,
        },
      });
      res.status(201).json({ success: true, data: call });
    } catch (err) {
      next(err);
    }
  }

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const input = req.body as UpdateCallInput;
      const result = await prisma.call.updateMany({
        where: { id: String(req.params.id), tenantId: req.user!.tenantId },
        data: input,
      });
      if (result.count === 0) throw new AppError(404, 'Call not found');
      res.json({ success: true, message: 'Call updated' });
    } catch (err) {
      next(err);
    }
  }

  async endCall(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const call = await prisma.call.findFirst({
        where: { id: String(req.params.id), tenantId: req.user!.tenantId },
      });
      if (!call) throw new AppError(404, 'Call not found');

      const endedAt = new Date();
      const duration = Math.floor((endedAt.getTime() - call.startedAt.getTime()) / 1000);

      await prisma.call.update({
        where: { id: call.id },
        data: {
          status: 'COMPLETED',
          endedAt,
          duration,
          disposition: req.body.disposition,
          notes: req.body.notes,
        },
      });

      res.json({ success: true, message: 'Call ended', data: { duration } });
    } catch (err) {
      next(err);
    }
  }

  async transferCall(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { targetAgentId } = req.body;
      if (!targetAgentId) throw new AppError(400, 'Target agent ID required');

      const result = await prisma.call.updateMany({
        where: { id: String(req.params.id), tenantId: req.user!.tenantId },
        data: { agentId: targetAgentId, status: 'TRANSFERRED' },
      });
      if (result.count === 0) throw new AppError(404, 'Call not found');
      res.json({ success: true, message: 'Call transferred' });
    } catch (err) {
      next(err);
    }
  }

  async getStats(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const tenantId = req.user!.tenantId;
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [totalCalls, todayCalls, avgDuration, byStatus] = await Promise.all([
        prisma.call.count({ where: { tenantId } }),
        prisma.call.count({ where: { tenantId, startedAt: { gte: today } } }),
        prisma.call.aggregate({ where: { tenantId, status: 'COMPLETED' }, _avg: { duration: true } }),
        prisma.call.groupBy({ by: ['status'], where: { tenantId }, _count: true }),
      ]);

      res.json({
        success: true,
        data: {
          totalCalls,
          todayCalls,
          avgDuration: Math.round(avgDuration._avg.duration || 0),
          byStatus: byStatus.reduce((acc, item) => {
            acc[item.status] = item._count;
            return acc;
          }, {} as Record<string, number>),
        },
      });
    } catch (err) {
      next(err);
    }
  }
}
