/**
 * Campaigns Module Tests — CallMe Backend
 *
 * Tests campaign management including the predictive dialer engine.
 */

const mockPrisma = {
  campaign: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    updateMany: jest.fn(),
    deleteMany: jest.fn(),
  },
  campaignAgent: {
    count: jest.fn(),
    deleteMany: jest.fn(),
    createMany: jest.fn(),
  },
  call: {
    count: jest.fn(),
    create: jest.fn(),
  },
  lead: {
    findMany: jest.fn(),
  },
};

jest.mock('../src/shared/prisma', () => ({
  prisma: mockPrisma,
}));

import { CampaignsController } from '../src/campaigns/campaigns.controller';
import * as dialerEngine from '../src/campaigns/dialer.engine';

const controller = new CampaignsController();

function createMockReq(overrides: Record<string, unknown> = {}) {
  return {
    user: { userId: 'user-001', tenantId: 'tenant-001', email: 'a@b.com', role: 'ADMIN' as const },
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

describe('Campaigns Module', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/v1/campaigns', () => {
    it('should list campaigns for tenant', async () => {
      const mockCampaigns = [
        { id: 'camp-1', tenantId: 'tenant-001', name: 'Prospection Q2', type: 'PREDICTIVE', status: 'ACTIVE' },
        { id: 'camp-2', tenantId: 'tenant-001', name: 'Support', type: 'MANUAL', status: 'DRAFT' },
      ];
      mockPrisma.campaign.findMany.mockResolvedValue(mockCampaigns);
      mockPrisma.campaign.count.mockResolvedValue(2);

      const req = createMockReq();
      const res = createMockRes();
      const next = jest.fn();

      await controller.list(req, res, next);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(2);

      const whereArg = mockPrisma.campaign.findMany.mock.calls[0][0].where;
      expect(whereArg.tenantId).toBe('tenant-001');
    });

    it('should filter by campaign type', async () => {
      mockPrisma.campaign.findMany.mockResolvedValue([]);
      mockPrisma.campaign.count.mockResolvedValue(0);

      const req = createMockReq({ query: { type: 'PREDICTIVE' } });
      const res = createMockRes();
      const next = jest.fn();

      await controller.list(req, res, next);

      const whereArg = mockPrisma.campaign.findMany.mock.calls[0][0].where;
      expect(whereArg.type).toBe('PREDICTIVE');
    });
  });

  describe('POST /api/v1/campaigns', () => {
    it('should create a campaign with dialer config', async () => {
      const dialerConfig = {
        pacingRatio: 1.5,
        maxAbandonRate: 0.03,
        ringTimeout: 25,
      };

      mockPrisma.campaign.create.mockResolvedValue({
        id: 'camp-new', tenantId: 'tenant-001', name: 'New Campaign',
        type: 'PREDICTIVE', status: 'DRAFT', dialerConfig,
      });

      const req = createMockReq({
        body: {
          name: 'New Campaign', type: 'PREDICTIVE',
          dialerConfig,
        },
      });
      const res = createMockRes();
      const next = jest.fn();

      await controller.create(req, res, next);

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);

      const createArg = mockPrisma.campaign.create.mock.calls[0][0].data;
      expect(createArg.tenantId).toBe('tenant-001');
      expect(createArg.type).toBe('PREDICTIVE');
      expect(createArg.dialerConfig).toEqual(dialerConfig);
    });

    it('should validate campaign type enum', async () => {
      mockPrisma.campaign.create.mockResolvedValue({
        id: 'camp-new', tenantId: 'tenant-001', name: 'Manual Campaign',
        type: 'MANUAL', status: 'DRAFT',
      });

      const req = createMockReq({
        body: { name: 'Manual Campaign', type: 'MANUAL' },
      });
      const res = createMockRes();
      const next = jest.fn();

      await controller.create(req, res, next);

      expect(res.body.success).toBe(true);
    });
  });

  describe('Campaign Agents', () => {
    it('should assign agents to campaign', async () => {
      mockPrisma.campaign.findFirst.mockResolvedValue({
        id: 'camp-001', tenantId: 'tenant-001',
      });
      mockPrisma.campaignAgent.deleteMany.mockResolvedValue({ count: 0 });
      mockPrisma.campaignAgent.createMany.mockResolvedValue({ count: 3 });

      const req = createMockReq({
        params: { id: 'camp-001' },
        body: { agentIds: ['agent-1', 'agent-2', 'agent-3'] },
      });
      const res = createMockRes();
      const next = jest.fn();

      await controller.assignAgents(req, res, next);

      expect(res.body.success).toBe(true);
      expect(mockPrisma.campaignAgent.createMany).toHaveBeenCalled();

      const createArg = mockPrisma.campaignAgent.createMany.mock.calls[0][0];
      expect(createArg.data).toHaveLength(3);
    });

    it('should prevent assigning to non-existent campaign', async () => {
      mockPrisma.campaign.findFirst.mockResolvedValue(null);

      const req = createMockReq({
        params: { id: 'non-existent' },
        body: { agentIds: ['agent-1'] },
      });
      const res = createMockRes();
      const next = jest.fn();

      await controller.assignAgents(req, res, next);

      expect(next).toHaveBeenCalled();
      const error = next.mock.calls[0][0];
      expect(error.message).toContain('not found');
    });
  });

  describe('Predictive Dialer Engine', () => {
    it('should start dialer for a campaign', async () => {
      mockPrisma.campaign.findFirst.mockResolvedValue({
        id: 'camp-001', tenantId: 'tenant-001', type: 'PREDICTIVE',
        dialerConfig: { pacingRatio: 1.5 },
        agents: [{ agent: { id: 'a1' } }, { agent: { id: 'a2' } }],
        _count: { calls: 0 },
      });

      const state = await dialerEngine.startDialer('camp-001', 'tenant-001');

      expect(state.status).toBe('RUNNING');
      expect(state.stats.activeAgents).toBe(2);
      expect(state.config.pacingRatio).toBe(1.5);
    });

    it('should calculate correct calls for progressive mode', async () => {
      mockPrisma.campaign.findFirst.mockResolvedValue({
        id: 'camp-002', tenantId: 'tenant-001', type: 'PROGRESSIVE',
        dialerConfig: {},
        agents: [{ agent: { id: 'a1' } }, { agent: { id: 'a2' } }, { agent: { id: 'a3' } }],
        _count: { calls: 0 },
      });

      await dialerEngine.startDialer('camp-002', 'tenant-001');

      mockPrisma.campaign.findFirst.mockResolvedValue({
        id: 'camp-002', tenantId: 'tenant-001', type: 'PROGRESSIVE',
      });
      mockPrisma.call.count.mockResolvedValue(1); // 1 active call
      mockPrisma.campaignAgent.count.mockResolvedValue(3); // 3 agents
      mockPrisma.lead.findMany.mockResolvedValue([
        { id: 'lead-1', phone: '+33600000001', firstName: 'A', lastName: 'B' },
        { id: 'lead-2', phone: '+33600000002', firstName: 'C', lastName: 'D' },
      ]);
      mockPrisma.call.create.mockResolvedValue({});

      const result = await dialerEngine.runDialerCycle('camp-002', 'tenant-001');

      // Progressive: 1 call per available agent, 3 agents - 1 active = 2 calls
      expect(result.callsInitiated).toBe(2);
    });

    it('should record call outcomes and update stats', () => {
      dialerEngine.recordCallOutcome('camp-001', 'answered', 120);
      dialerEngine.recordCallOutcome('camp-001', 'answered', 180);
      dialerEngine.recordCallOutcome('camp-001', 'abandoned');

      const stats = dialerEngine.getDialerStats('camp-001');

      expect(stats.answeredCalls).toBeGreaterThanOrEqual(2);
      expect(stats.abandonedCalls).toBeGreaterThanOrEqual(1);
    });

    it('should pause and stop dialer', () => {
      const paused = dialerEngine.pauseDialer('camp-001');
      expect(paused.status).toBe('PAUSED');

      const stopped = dialerEngine.stopDialer('camp-001');
      expect(stopped.status).toBe('IDLE');
    });
  });
});
