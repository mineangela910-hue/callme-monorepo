export interface User {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'MANAGER' | 'SUPERVISOR' | 'AGENT';
  tenantId: string;
  status?: string;
  extension?: string;
  avatar?: string;
}

export interface Lead {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  company?: string;
  source: string;
  status: string;
  score: number;
  notes?: string;
  createdAt: string;
  _count?: { calls: number };
}

export interface Call {
  id: string;
  direction: 'INBOUND' | 'OUTBOUND';
  status: string;
  phoneNumber: string;
  duration: number;
  disposition?: string;
  notes?: string;
  startedAt: string;
  endedAt?: string;
  lead?: { firstName: string; lastName: string; phone: string };
  agent?: { firstName: string; lastName: string };
  campaign?: { name: string };
}

export interface Campaign {
  id: string;
  name: string;
  description?: string;
  type: string;
  status: string;
  maxConcurrent: number;
  callsPerAgent: number;
  createdAt: string;
  _count?: { calls: number; agents: number };
}

export interface DashboardStats {
  totalAgents: number;
  activeAgents: number;
  totalLeads: number;
  totalCalls: number;
  todayCalls: number;
  activeCampaigns: number;
  avgCallDuration: number;
}

export interface AgentStatus {
  userId: string;
  status: 'AVAILABLE' | 'ON_CALL' | 'BREAK' | 'AFTER_CALL' | 'OFFLINE';
  currentCallId?: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
