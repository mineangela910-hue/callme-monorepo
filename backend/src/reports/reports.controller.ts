import { Response, NextFunction } from 'express';
import { prisma } from '../shared/prisma';
import { AuthenticatedRequest } from '../shared/types';

export class ReportsController {
  async getDashboard(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const tenantId = req.user!.tenantId;
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [
        totalAgents, activeAgents, totalLeads, totalCalls,
        todayCalls, activeCampaigns, avgCallDuration,
      ] = await Promise.all([
        prisma.user.count({ where: { tenantId, role: 'AGENT' } }),
        prisma.user.count({ where: { tenantId, role: 'AGENT', status: 'ACTIVE' } }),
        prisma.lead.count({ where: { tenantId } }),
        prisma.call.count({ where: { tenantId } }),
        prisma.call.count({ where: { tenantId, startedAt: { gte: today } } }),
        prisma.campaign.count({ where: { tenantId, status: 'ACTIVE' } }),
        prisma.call.aggregate({
          where: { tenantId, status: 'COMPLETED' },
          _avg: { duration: true },
        }),
      ]);

      res.json({
        success: true,
        data: {
          totalAgents,
          activeAgents,
          totalLeads,
          totalCalls,
          todayCalls,
          activeCampaigns,
          avgCallDuration: Math.round(avgCallDuration._avg.duration || 0),
        },
      });
    } catch (err) {
      next(err);
    }
  }

  async getAgentPerformance(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const tenantId = req.user!.tenantId;
      const agents = await prisma.user.findMany({
        where: { tenantId, role: 'AGENT' },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          status: true,
          _count: { select: { calls: true } },
        },
      });

      const agentStats = await Promise.all(
        agents.map(async (agent) => {
          const callStats = await prisma.call.aggregate({
            where: { agentId: agent.id, status: 'COMPLETED' },
            _avg: { duration: true },
            _count: true,
          });
          return {
            ...agent,
            totalCalls: callStats._count,
            avgDuration: Math.round(callStats._avg.duration || 0),
          };
        }),
      );

      res.json({ success: true, data: agentStats });
    } catch (err) {
      next(err);
    }
  }

  async getCampaignStats(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const tenantId = req.user!.tenantId;
      const campaigns = await prisma.campaign.findMany({
        where: { tenantId },
        include: {
          _count: { select: { calls: true, agents: true } },
        },
        orderBy: { createdAt: 'desc' },
      });

      res.json({ success: true, data: campaigns });
    } catch (err) {
      next(err);
    }
  }

  async getHourlyCallVolume(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const tenantId = req.user!.tenantId;
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const calls = await prisma.call.findMany({
        where: { tenantId, startedAt: { gte: today } },
        select: { startedAt: true, status: true },
      });

      const hourly: Record<number, number> = {};
      for (let h = 0; h < 24; h++) hourly[h] = 0;
      calls.forEach((call) => {
        const hour = call.startedAt.getHours();
        hourly[hour]++;
      });

      res.json({
        success: true,
        data: Object.entries(hourly).map(([hour, count]) => ({
          hour: Number(hour),
          count,
        })),
      });
    } catch (err) {
      next(err);
    }
  }
}
