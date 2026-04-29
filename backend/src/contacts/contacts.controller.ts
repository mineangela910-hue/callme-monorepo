import { Response } from 'express';
import { prisma } from '../shared/prisma';
import { AuthenticatedRequest } from '../shared/types';

export const contactsController = {
  async list(req: AuthenticatedRequest, res: Response) {
    const tenantId = req.user!.tenantId;
    const { search, page = '1', limit = '20' } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = { tenantId };
    if (search) {
      const s = String(search);
      where.OR = [
        { firstName: { contains: s, mode: 'insensitive' } },
        { lastName: { contains: s, mode: 'insensitive' } },
        { phone: { contains: s } },
        { email: { contains: s, mode: 'insensitive' } },
        { company: { contains: s, mode: 'insensitive' } },
      ];
    }

    const [contacts, total] = await Promise.all([
      prisma.contact.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        include: { lead: { select: { status: true, score: true } } },
      }),
      prisma.contact.count({ where }),
    ]);

    res.json({
      success: true,
      data: contacts,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  },

  async getById(req: AuthenticatedRequest, res: Response) {
    const tenantId = req.user!.tenantId;
    const contact = await prisma.contact.findFirst({
      where: { id: String(req.params.id), tenantId },
      include: { lead: true },
    });
    if (!contact) return res.status(404).json({ success: false, error: 'Contact not found' });
    res.json({ success: true, data: contact });
  },

  async create(req: AuthenticatedRequest, res: Response) {
    const tenantId = req.user!.tenantId;
    const { firstName, lastName, phone, email, company, address, city, country, tags, leadId } = req.body;

    const contact = await prisma.contact.create({
      data: {
        tenantId,
        leadId: String(leadId),
        firstName: String(firstName),
        lastName: String(lastName),
        phone: String(phone),
        email: email ? String(email) : undefined,
        company: company ? String(company) : undefined,
        address: address ? String(address) : undefined,
        city: city ? String(city) : undefined,
        country: country ? String(country) : undefined,
        tags: tags || [],
      },
    });
    res.status(201).json({ success: true, data: contact });
  },

  async update(req: AuthenticatedRequest, res: Response) {
    const tenantId = req.user!.tenantId;
    const existing = await prisma.contact.findFirst({
      where: { id: String(req.params.id), tenantId },
    });
    if (!existing) return res.status(404).json({ success: false, error: 'Contact not found' });

    const contact = await prisma.contact.update({
      where: { id: String(req.params.id) },
      data: req.body,
    });
    res.json({ success: true, data: contact });
  },

  async delete(req: AuthenticatedRequest, res: Response) {
    const tenantId = req.user!.tenantId;
    const existing = await prisma.contact.findFirst({
      where: { id: String(req.params.id), tenantId },
    });
    if (!existing) return res.status(404).json({ success: false, error: 'Contact not found' });

    await prisma.contact.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, message: 'Contact deleted' });
  },
};
