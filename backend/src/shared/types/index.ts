import { Request } from 'express';
import { UserRole } from '@prisma/client';

export interface AuthPayload {
  userId: string;
  tenantId: string;
  email: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const PERMISSIONS: Record<UserRole, string[]> = {
  ADMIN: [
    'users:read', 'users:write', 'users:delete',
    'leads:read', 'leads:write', 'leads:delete',
    'calls:read', 'calls:write', 'calls:listen', 'calls:barge',
    'campaigns:read', 'campaigns:write', 'campaigns:delete',
    'reports:read', 'reports:export',
    'settings:read', 'settings:write',
    'billing:read', 'billing:write',
    'ai:read', 'ai:configure',
  ],
  MANAGER: [
    'users:read', 'users:write',
    'leads:read', 'leads:write', 'leads:delete',
    'calls:read', 'calls:write', 'calls:listen', 'calls:barge',
    'campaigns:read', 'campaigns:write',
    'reports:read', 'reports:export',
    'settings:read',
    'ai:read',
  ],
  SUPERVISOR: [
    'users:read',
    'leads:read', 'leads:write',
    'calls:read', 'calls:write', 'calls:listen', 'calls:barge',
    'campaigns:read',
    'reports:read',
    'ai:read',
  ],
  AGENT: [
    'leads:read', 'leads:write',
    'calls:read', 'calls:write',
    'campaigns:read',
    'ai:read',
  ],
};
