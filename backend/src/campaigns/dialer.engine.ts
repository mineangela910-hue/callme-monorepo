import { prisma } from '../shared/prisma';
import { logger } from '../utils/logger';

/**
 * Predictive Dialer Engine
 *
 * Supports 4 dialing modes:
 * - MANUAL: Agent manually selects and dials leads
 * - PREVIEW: System presents lead info, agent decides to dial
 * - PROGRESSIVE: System auto-dials one call per available agent
 * - PREDICTIVE: System over-dials based on statistical pacing to minimize agent idle time
 */

interface DialerConfig {
  maxAbandonRate: number;    // Target max abandon rate (default 3% per ARCEP/Ofcom)
  pacingRatio: number;       // Calls-to-agent ratio for predictive mode
  ringTimeout: number;       // Seconds before marking as no-answer
  wrapUpTime: number;        // Seconds for post-call wrap-up
  retryDelay: number;        // Minutes before retrying a failed call
  maxRetries: number;        // Max retry attempts per lead
}

interface DialerStats {
  campaignId: string;
  activeAgents: number;
  availableAgents: number;
  activeCalls: number;
  callsInQueue: number;
  answeredCalls: number;
  abandonedCalls: number;
  abandonRate: number;
  asr: number;               // Answer Seizure Ratio
  aht: number;               // Average Handle Time (seconds)
  pacingRatio: number;
}

interface CampaignDialerState {
  campaignId: string;
  status: 'IDLE' | 'RUNNING' | 'PAUSED' | 'COOLDOWN';
  stats: DialerStats;
  config: DialerConfig;
  lastDialTime: Date | null;
  totalDialed: number;
  totalAnswered: number;
  totalAbandoned: number;
}

const DEFAULT_CONFIG: DialerConfig = {
  maxAbandonRate: 0.03,
  pacingRatio: 1.2,
  ringTimeout: 30,
  wrapUpTime: 15,
  retryDelay: 30,
  maxRetries: 3,
};

const campaignStates = new Map<string, CampaignDialerState>();

function getDialerState(campaignId: string): CampaignDialerState {
  if (!campaignStates.has(campaignId)) {
    campaignStates.set(campaignId, {
      campaignId,
      status: 'IDLE',
      stats: {
        campaignId,
        activeAgents: 0,
        availableAgents: 0,
        activeCalls: 0,
        callsInQueue: 0,
        answeredCalls: 0,
        abandonedCalls: 0,
        abandonRate: 0,
        asr: 0,
        aht: 0,
        pacingRatio: DEFAULT_CONFIG.pacingRatio,
      },
      config: { ...DEFAULT_CONFIG },
      lastDialTime: null,
      totalDialed: 0,
      totalAnswered: 0,
      totalAbandoned: 0,
    });
  }
  return campaignStates.get(campaignId)!;
}

/**
 * Calculate optimal pacing ratio using Erlang-C inspired formula.
 * Adjusts the ratio based on current abandon rate to stay within limits.
 */
function calculatePacingRatio(state: CampaignDialerState): number {
  const { stats, config } = state;

  if (stats.availableAgents === 0) return 0;

  const currentAbandonRate = stats.abandonRate;
  let ratio = config.pacingRatio;

  // If abandon rate is too high, reduce pacing
  if (currentAbandonRate > config.maxAbandonRate) {
    const excess = currentAbandonRate - config.maxAbandonRate;
    ratio = Math.max(1.0, ratio - excess * 10);
    logger.info({ campaignId: state.campaignId, currentAbandonRate, newRatio: ratio }, 'Reducing pacing ratio due to high abandon rate');
  }

  // If abandon rate is very low and we have idle agents, increase pacing
  if (currentAbandonRate < config.maxAbandonRate * 0.5 && stats.availableAgents > 1) {
    ratio = Math.min(2.5, ratio + 0.1);
  }

  return ratio;
}

/**
 * Calculate how many calls to initiate based on the dialing mode.
 */
function calculateCallsToMake(state: CampaignDialerState, mode: string): number {
  const { stats } = state;

  switch (mode) {
    case 'MANUAL':
      return 0; // Agent controls dialing

    case 'PREVIEW':
      return 0; // Agent previews and decides

    case 'PROGRESSIVE':
      // One call per available agent
      return Math.max(0, stats.availableAgents - stats.activeCalls);

    case 'PREDICTIVE': {
      const ratio = calculatePacingRatio(state);
      const targetCalls = Math.ceil(stats.availableAgents * ratio);
      const callsNeeded = Math.max(0, targetCalls - stats.activeCalls);
      return callsNeeded;
    }

    default:
      return 0;
  }
}

/**
 * Get the next leads to dial for a campaign.
 */
async function getNextLeads(campaignId: string, tenantId: string, count: number): Promise<Array<{ id: string; phone: string; firstName: string; lastName: string }>> {
  if (count <= 0) return [];

  const leads = await prisma.lead.findMany({
    where: {
      tenantId,
      status: { in: ['NEW', 'CONTACTED'] },
      calls: {
        none: {
          campaignId,
          status: { in: ['RINGING', 'IN_PROGRESS'] },
        },
      },
    },
    select: {
      id: true,
      phone: true,
      firstName: true,
      lastName: true,
    },
    orderBy: [
      { score: 'desc' },
      { createdAt: 'asc' },
    ],
    take: count,
  });

  return leads;
}

/**
 * Start or resume the dialer for a campaign.
 */
export async function startDialer(campaignId: string, tenantId: string): Promise<CampaignDialerState> {
  const campaign = await prisma.campaign.findFirst({
    where: { id: campaignId, tenantId },
    include: {
      agents: { include: { agent: true } },
      _count: { select: { calls: true } },
    },
  });

  if (!campaign) {
    throw new Error('Campaign not found');
  }

  const state = getDialerState(campaignId);

  // Parse dialer config from campaign
  const rawConfig = campaign.dialerConfig as Record<string, unknown> | null;
  if (rawConfig) {
    if (typeof rawConfig.maxAbandonRate === 'number') state.config.maxAbandonRate = rawConfig.maxAbandonRate;
    if (typeof rawConfig.pacingRatio === 'number') state.config.pacingRatio = rawConfig.pacingRatio;
    if (typeof rawConfig.ringTimeout === 'number') state.config.ringTimeout = rawConfig.ringTimeout;
    if (typeof rawConfig.wrapUpTime === 'number') state.config.wrapUpTime = rawConfig.wrapUpTime;
    if (typeof rawConfig.retryDelay === 'number') state.config.retryDelay = rawConfig.retryDelay;
    if (typeof rawConfig.maxRetries === 'number') state.config.maxRetries = rawConfig.maxRetries;
  }

  state.status = 'RUNNING';
  state.stats.activeAgents = campaign.agents.length;

  logger.info({
    campaignId,
    type: campaign.type,
    agents: campaign.agents.length,
    config: state.config,
  }, 'Dialer started');

  return state;
}

/**
 * Run one dialer cycle — evaluate and initiate calls as needed.
 */
export async function runDialerCycle(campaignId: string, tenantId: string): Promise<{
  callsInitiated: number;
  leads: Array<{ id: string; phone: string; firstName: string; lastName: string }>;
  stats: DialerStats;
}> {
  const campaign = await prisma.campaign.findFirst({
    where: { id: campaignId, tenantId },
  });

  if (!campaign) {
    throw new Error('Campaign not found');
  }

  const state = getDialerState(campaignId);
  if (state.status !== 'RUNNING') {
    return { callsInitiated: 0, leads: [], stats: state.stats };
  }

  // Update stats from DB
  const [activeCalls, activeAgentCount] = await Promise.all([
    prisma.call.count({
      where: {
        campaignId,
        tenantId,
        status: { in: ['RINGING', 'IN_PROGRESS'] },
      },
    }),
    prisma.campaignAgent.count({ where: { campaignId } }),
  ]);

  state.stats.activeCalls = activeCalls;
  state.stats.activeAgents = activeAgentCount;
  state.stats.availableAgents = Math.max(0, activeAgentCount - activeCalls);

  // Calculate abandon rate
  if (state.totalDialed > 0) {
    state.stats.abandonRate = state.totalAbandoned / state.totalDialed;
  }

  // Determine how many calls to make
  const callsToMake = calculateCallsToMake(state, campaign.type);

  if (callsToMake <= 0) {
    return { callsInitiated: 0, leads: [], stats: state.stats };
  }

  // Get leads to dial
  const leads = await getNextLeads(campaignId, tenantId, callsToMake);

  // Create call records for each lead
  for (const lead of leads) {
    await prisma.call.create({
      data: {
        tenantId,
        campaignId,
        leadId: lead.id,
        phoneNumber: lead.phone,
        direction: 'OUTBOUND',
        status: 'RINGING',
      },
    });
    state.totalDialed++;
  }

  state.stats.callsInQueue = leads.length;
  state.lastDialTime = new Date();
  state.stats.pacingRatio = calculatePacingRatio(state);

  logger.info({
    campaignId,
    callsInitiated: leads.length,
    pacingRatio: state.stats.pacingRatio,
    abandonRate: state.stats.abandonRate,
  }, 'Dialer cycle completed');

  return {
    callsInitiated: leads.length,
    leads,
    stats: state.stats,
  };
}

/**
 * Pause the dialer for a campaign.
 */
export function pauseDialer(campaignId: string): CampaignDialerState {
  const state = getDialerState(campaignId);
  state.status = 'PAUSED';
  logger.info({ campaignId }, 'Dialer paused');
  return state;
}

/**
 * Stop the dialer for a campaign.
 */
export function stopDialer(campaignId: string): CampaignDialerState {
  const state = getDialerState(campaignId);
  state.status = 'IDLE';
  logger.info({ campaignId, stats: state.stats }, 'Dialer stopped');
  return state;
}

/**
 * Record a call outcome to update dialer statistics.
 */
export function recordCallOutcome(campaignId: string, outcome: 'answered' | 'abandoned' | 'no_answer' | 'busy', duration?: number): void {
  const state = getDialerState(campaignId);

  switch (outcome) {
    case 'answered':
      state.totalAnswered++;
      state.stats.answeredCalls++;
      if (duration && state.stats.answeredCalls > 0) {
        state.stats.aht = ((state.stats.aht * (state.stats.answeredCalls - 1)) + duration) / state.stats.answeredCalls;
      }
      break;
    case 'abandoned':
      state.totalAbandoned++;
      state.stats.abandonedCalls++;
      break;
  }

  // Update ASR
  if (state.totalDialed > 0) {
    state.stats.asr = state.totalAnswered / state.totalDialed;
    state.stats.abandonRate = state.totalAbandoned / state.totalDialed;
  }

  // Cooldown if abandon rate exceeds limit
  if (state.stats.abandonRate > state.config.maxAbandonRate * 1.5 && state.status === 'RUNNING') {
    state.status = 'COOLDOWN';
    logger.warn({ campaignId, abandonRate: state.stats.abandonRate }, 'Dialer entering cooldown due to high abandon rate');

    setTimeout(() => {
      if (state.status === 'COOLDOWN') {
        state.status = 'RUNNING';
        logger.info({ campaignId }, 'Dialer exiting cooldown');
      }
    }, 30000);
  }
}

/**
 * Verify that a campaign belongs to the given tenant.
 */
export async function verifyCampaignOwnership(campaignId: string, tenantId: string): Promise<void> {
  const campaign = await prisma.campaign.findFirst({
    where: { id: campaignId, tenantId },
    select: { id: true },
  });
  if (!campaign) {
    throw new Error('Campaign not found');
  }
}

/**
 * Get dialer stats for a campaign.
 */
export function getDialerStats(campaignId: string): DialerStats {
  return getDialerState(campaignId).stats;
}

/**
 * Get dialer state for a campaign.
 */
export function getDialerStatus(campaignId: string): CampaignDialerState {
  return getDialerState(campaignId);
}
