import { Response, NextFunction } from 'express';
import { prisma } from '../shared/prisma';
import { AuthenticatedRequest } from '../shared/types';
import { AppError } from '../shared/middleware/error.middleware';
import { CreateLeadInput, UpdateLeadInput } from './leads.schemas';

export class LeadsController {
  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { page = 1, limit = 20, status, source, search } = req.query;
      const tenantId = req.user!.tenantId;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const where: any = { tenantId };
      if (status) where.status = String(status);
      if (source) where.source = String(source);
      if (search) {
        where.OR = [
          { firstName: { contains: search as string, mode: 'insensitive' } },
          { lastName: { contains: search as string, mode: 'insensitive' } },
          { phone: { contains: search as string } },
          { email: { contains: search as string, mode: 'insensitive' } },
        ];
      }

      const [leads, total] = await Promise.all([
        prisma.lead.findMany({
          where,
          include: { _count: { select: { calls: true } } },
          skip: (Number(page) - 1) * Number(limit),
          take: Number(limit),
          orderBy: { createdAt: 'desc' },
        }),
        prisma.lead.count({ where }),
      ]);

      res.json({
        success: true,
        data: leads,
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
      const lead = await prisma.lead.findFirst({
        where: { id: String(req.params.id), tenantId: req.user!.tenantId },
        include: {
          calls: {
            orderBy: { startedAt: 'desc' },
            take: 10,
            include: { agent: { select: { firstName: true, lastName: true } } },
          },
          contact: true,
        },
      });
      if (!lead) throw new AppError(404, 'Lead not found');
      res.json({ success: true, data: lead });
    } catch (err) {
      next(err);
    }
  }

  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const input = req.body as CreateLeadInput;
      const lead = await prisma.lead.create({
        data: {
          tenantId: req.user!.tenantId,
          ...input,
          customFields: (input.customFields || {}) as object,
        },
      });
      res.status(201).json({ success: true, data: lead });
    } catch (err) {
      next(err);
    }
  }

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const input = req.body as UpdateLeadInput;
      const result = await prisma.lead.updateMany({
        where: { id: String(req.params.id), tenantId: req.user!.tenantId },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        data: input as any,
      });
      if (result.count === 0) throw new AppError(404, 'Lead not found');
      res.json({ success: true, message: 'Lead updated' });
    } catch (err) {
      next(err);
    }
  }

  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await prisma.lead.deleteMany({
        where: { id: String(req.params.id), tenantId: req.user!.tenantId },
      });
      if (result.count === 0) throw new AppError(404, 'Lead not found');
      res.json({ success: true, message: 'Lead deleted' });
    } catch (err) {
      next(err);
    }
  }

  async importLeads(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { leads } = req.body as { leads: CreateLeadInput[] };
      if (!Array.isArray(leads) || leads.length === 0) {
        throw new AppError(400, 'No leads provided');
      }

      const created = await prisma.lead.createMany({
        data: leads.map(lead => ({
          tenantId: req.user!.tenantId,
          firstName: lead.firstName,
          lastName: lead.lastName,
          phone: lead.phone,
          email: lead.email,
          company: lead.company,
          source: 'IMPORT',
        })),
        skipDuplicates: true,
      });

      res.status(201).json({ success: true, data: { imported: created.count } });
    } catch (err) {
      next(err);
    }
  }

  async getStats(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const tenantId = req.user!.tenantId;
      const [total, byStatus] = await Promise.all([
        prisma.lead.count({ where: { tenantId } }),
        prisma.lead.groupBy({
          by: ['status'],
          where: { tenantId },
          _count: true,
        }),
      ]);

      res.json({
        success: true,
        data: {
          total,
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
