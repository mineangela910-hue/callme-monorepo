import { Response, NextFunction } from 'express';
import { prisma } from '../shared/prisma';
import { AuthenticatedRequest } from '../shared/types';
import { AppError } from '../shared/middleware/error.middleware';
import { CreateCampaignInput, UpdateCampaignInput } from './campaigns.schemas';
import * as dialerEngine from './dialer.engine';

export class CampaignsController {
  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { page = 1, limit = 20, status, type } = req.query;
      const tenantId = req.user!.tenantId;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const where: any = { tenantId };
      if (status) where.status = String(status);
      if (type) where.type = String(type);

      const [campaigns, total] = await Promise.all([
        prisma.campaign.findMany({
          where,
          include: {
            _count: { select: { calls: true, agents: true } },
          },
          skip: (Number(page) - 1) * Number(limit),
          take: Number(limit),
          orderBy: { createdAt: 'desc' },
        }),
        prisma.campaign.count({ where }),
      ]);

      res.json({
        success: true,
        data: campaigns,
        pagination: {
          page: Number(page), limit: Number(limit), total,
          totalPages: Math.ceil(total / Number(limit)),
        },
      });
    } catch (err) {
      next(err);
    }
  }

  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const campaign = await prisma.campaign.findFirst({
        where: { id: String(req.params.id), tenantId: req.user!.tenantId },
        include: {
          agents: {
            include: { agent: { select: { id: true, firstName: true, lastName: true, email: true } } },
          },
          _count: { select: { calls: true } },
        },
      });
      if (!campaign) throw new AppError(404, 'Campaign not found');
      res.json({ success: true, data: campaign });
    } catch (err) {
      next(err);
    }
  }

  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const input = req.body as CreateCampaignInput;
      const campaign = await prisma.campaign.create({
        data: {
          tenantId: req.user!.tenantId,
          name: input.name,
          description: input.description,
          type: input.type,
          script: input.script,
          startDate: input.startDate ? new Date(input.startDate) : undefined,
          endDate: input.endDate ? new Date(input.endDate) : undefined,
          maxConcurrent: input.maxConcurrent,
          callsPerAgent: input.callsPerAgent,
          dialerConfig: (input.dialerConfig || {}) as object,
        },
      });
      res.status(201).json({ success: true, data: campaign });
    } catch (err) {
      next(err);
    }
  }

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const input = req.body as UpdateCampaignInput;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data: any = { ...input };
      if (input.startDate) data.startDate = new Date(input.startDate);
      if (input.endDate) data.endDate = new Date(input.endDate);

      const result = await prisma.campaign.updateMany({
        where: { id: String(req.params.id), tenantId: req.user!.tenantId },
        data,
      });
      if (result.count === 0) throw new AppError(404, 'Campaign not found');
      res.json({ success: true, message: 'Campaign updated' });
    } catch (err) {
      next(err);
    }
  }

  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await prisma.campaign.deleteMany({
        where: { id: String(req.params.id), tenantId: req.user!.tenantId },
      });
      if (result.count === 0) throw new AppError(404, 'Campaign not found');
      res.json({ success: true, message: 'Campaign deleted' });
    } catch (err) {
      next(err);
    }
  }

  async assignAgents(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { agentIds } = req.body as { agentIds: string[] };
      if (!Array.isArray(agentIds)) throw new AppError(400, 'agentIds must be an array');

      const campaign = await prisma.campaign.findFirst({
        where: { id: String(req.params.id), tenantId: req.user!.tenantId },
      });
      if (!campaign) throw new AppError(404, 'Campaign not found');

      await prisma.campaignAgent.deleteMany({ where: { campaignId: campaign.id } });

      await prisma.campaignAgent.createMany({
        data: agentIds.map(agentId => ({
          campaignId: campaign.id,
          agentId,
        })),
        skipDuplicates: true,
      });

      res.json({ success: true, message: 'Agents assigned' });
    } catch (err) {
      next(err);
    }
  }

  async updateStatus(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { status } = req.body;
      const result = await prisma.campaign.updateMany({
        where: { id: String(req.params.id), tenantId: req.user!.tenantId },
        data: { status },
      });
      if (result.count === 0) throw new AppError(404, 'Campaign not found');
      res.json({ success: true, message: 'Campaign status updated' });
    } catch (err) {
      next(err);
    }
  }

  async startDialer(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const state = await dialerEngine.startDialer(String(req.params.id), req.user!.tenantId);
      res.json({ success: true, data: state });
    } catch (err) {
      next(err);
    }
  }

  async runDialerCycle(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await dialerEngine.runDialerCycle(String(req.params.id), req.user!.tenantId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async pauseDialer(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      await dialerEngine.verifyCampaignOwnership(String(req.params.id), req.user!.tenantId);
      const state = dialerEngine.pauseDialer(String(req.params.id));
      res.json({ success: true, data: state });
    } catch (err) {
      next(err);
    }
  }

  async stopDialer(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      await dialerEngine.verifyCampaignOwnership(String(req.params.id), req.user!.tenantId);
      const state = dialerEngine.stopDialer(String(req.params.id));
      res.json({ success: true, data: state });
    } catch (err) {
      next(err);
    }
  }

  async getDialerStats(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      await dialerEngine.verifyCampaignOwnership(String(req.params.id), req.user!.tenantId);
      const stats = dialerEngine.getDialerStats(String(req.params.id));
      const status = dialerEngine.getDialerStatus(String(req.params.id));
      res.json({ success: true, data: { ...stats, dialerStatus: status.status } });
    } catch (err) {
      next(err);
    }
  }
}
