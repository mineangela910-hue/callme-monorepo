/**
 * Calls Module Tests — CallMe Backend
 *
 * Tests call management: listing, creation, update, multi-tenant isolation.
 */

const mockPrisma = {
  call: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  },
};

jest.mock('../src/shared/prisma', () => ({
  prisma: mockPrisma,
}));

import { CallsController } from '../src/calls/calls.controller';

const controller = new CallsController();

function createMockReq(overrides: Record<string, unknown> = {}) {
  return {
    user: { userId: 'user-001', tenantId: 'tenant-001', email: 'a@b.com', role: 'AGENT' as const },
    query: {},
    params: {},
    body: {},
    ...overrides,
  } as any;
}

function createMockRes() {
  const res: any = {
    statusCode: 200,
    body: null,
    status(code: number) { res.statusCode = code; return res; },
    json(data: unknown) { res.body = data; return res; },
  };
  return res;
}

describe('Calls Module', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/v1/calls', () => {
    it('should list calls filtered by tenantId', async () => {
      const mockCalls = [
        { id: 'call-1', tenantId: 'tenant-001', phoneNumber: '+33612345678', direction: 'OUTBOUND', status: 'COMPLETED' },
        { id: 'call-2', tenantId: 'tenant-001', phoneNumber: '+33623456789', direction: 'INBOUND', status: 'IN_PROGRESS' },
      ];
      mockPrisma.call.findMany.mockResolvedValue(mockCalls);
      mockPrisma.call.count.mockResolvedValue(2);

      const req = createMockReq();
      const res = createMockRes();
      const next = jest.fn();

      await controller.list(req, res, next);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.pagination.total).toBe(2);

      // Verify tenantId was used in the query
      const whereArg = mockPrisma.call.findMany.mock.calls[0][0].where;
      expect(whereArg.tenantId).toBe('tenant-001');
    });

    it('should filter calls by direction', async () => {
      mockPrisma.call.findMany.mockResolvedValue([]);
      mockPrisma.call.count.mockResolvedValue(0);

      const req = createMockReq({ query: { direction: 'OUTBOUND' } });
      const res = createMockRes();
      const next = jest.fn();

      await controller.list(req, res, next);

      const whereArg = mockPrisma.call.findMany.mock.calls[0][0].where;
      expect(whereArg.direction).toBe('OUTBOUND');
    });

    it('should filter calls by date range', async () => {
      mockPrisma.call.findMany.mockResolvedValue([]);
      mockPrisma.call.count.mockResolvedValue(0);

      const req = createMockReq({
        query: { startDate: '2025-01-01', endDate: '2025-12-31' },
      });
      const res = createMockRes();
      const next = jest.fn();

      await controller.list(req, res, next);

      const whereArg = mockPrisma.call.findMany.mock.calls[0][0].where;
      expect(whereArg.startedAt).toBeDefined();
      expect(whereArg.startedAt.gte).toBeInstanceOf(Date);
      expect(whereArg.startedAt.lte).toBeInstanceOf(Date);
    });

    it('should paginate results', async () => {
      mockPrisma.call.findMany.mockResolvedValue([]);
      mockPrisma.call.count.mockResolvedValue(100);

      const req = createMockReq({ query: { page: '3', limit: '10' } });
      const res = createMockRes();
      const next = jest.fn();

      await controller.list(req, res, next);

      const findArgs = mockPrisma.call.findMany.mock.calls[0][0];
      expect(findArgs.skip).toBe(20); // (3-1) * 10
      expect(findArgs.take).toBe(10);
      expect(res.body.pagination.page).toBe(3);
      expect(res.body.pagination.totalPages).toBe(10);
    });
  });

  describe('POST /api/v1/calls', () => {
    it('should create a new call with tenantId from auth', async () => {
      const newCall = {
        id: 'call-new', tenantId: 'tenant-001', agentId: 'user-001',
        phoneNumber: '+33699999999', direction: 'OUTBOUND', status: 'RINGING',
      };
      mockPrisma.call.create.mockResolvedValue(newCall);

      const req = createMockReq({
        body: { phoneNumber: '+33699999999', direction: 'OUTBOUND' },
      });
      const res = createMockRes();
      const next = jest.fn();

      await controller.create(req, res, next);

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);

      const createArg = mockPrisma.call.create.mock.calls[0][0].data;
      expect(createArg.tenantId).toBe('tenant-001');
      expect(createArg.agentId).toBe('user-001');
    });
  });

  describe('PUT /api/v1/calls/:id', () => {
    it('should update call status and disposition', async () => {
      mockPrisma.call.updateMany.mockResolvedValue({ count: 1 });

      const req = createMockReq({
        params: { id: 'call-001' },
        body: { status: 'COMPLETED', disposition: 'Sale' },
      });
      const res = createMockRes();
      const next = jest.fn();

      await controller.update(req, res, next);

      expect(res.body.success).toBe(true);

      const updateArg = mockPrisma.call.updateMany.mock.calls[0][0];
      expect(updateArg.where.tenantId).toBe('tenant-001');
      expect(updateArg.where.id).toBe('call-001');
    });

    it('should reject update from different tenant (call not found)', async () => {
      mockPrisma.call.updateMany.mockResolvedValue({ count: 0 });

      const req = createMockReq({
        params: { id: 'call-from-other-tenant' },
        body: { status: 'COMPLETED' },
      });
      const res = createMockRes();
      const next = jest.fn();

      await controller.update(req, res, next);

      // The error should be passed to next()
      expect(next).toHaveBeenCalled();
      const error = next.mock.calls[0][0];
      expect(error.message).toContain('not found');
    });
  });

  describe('POST /api/v1/calls/:id/end', () => {
    it('should end a call and calculate duration', async () => {
      const startTime = new Date(Date.now() - 120000); // 2 minutes ago
      mockPrisma.call.findFirst.mockResolvedValue({
        id: 'call-001', tenantId: 'tenant-001', startedAt: startTime,
      });
      mockPrisma.call.update.mockResolvedValue({});

      const req = createMockReq({
        params: { id: 'call-001' },
        body: { disposition: 'Interested', notes: 'Good call' },
      });
      const res = createMockRes();
      const next = jest.fn();

      await controller.endCall(req, res, next);

      expect(res.body.success).toBe(true);
      expect(res.body.data.duration).toBeGreaterThan(100);

      const updateArg = mockPrisma.call.update.mock.calls[0][0];
      expect(updateArg.data.status).toBe('COMPLETED');
      expect(updateArg.data.endedAt).toBeInstanceOf(Date);
    });
  });
});
