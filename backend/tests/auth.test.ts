/**
 * Auth Module Tests — CallMe Backend
 *
 * Tests authentication flows: register, login, token refresh, protected routes.
 * Uses mocked Prisma client to avoid requiring a running database.
 */

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = 'test-jwt-secret';
const JWT_REFRESH_SECRET = 'test-refresh-secret';

// Mock Prisma
const mockPrisma = {
  tenant: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
  user: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
  },
};

jest.mock('../src/shared/prisma', () => ({
  prisma: mockPrisma,
}));

process.env.JWT_SECRET = JWT_SECRET;
process.env.JWT_REFRESH_SECRET = JWT_REFRESH_SECRET;
process.env.NODE_ENV = 'test';

import { AuthService } from '../src/auth/auth.service';

const authService = new AuthService();

describe('Auth Module', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/v1/auth/register', () => {
    it('should create a new tenant and admin user', async () => {
      const input = {
        tenantName: 'Test Corp',
        tenantSlug: 'test-corp',
        email: 'admin@test.com',
        password: 'Secret123!',
        firstName: 'Admin',
        lastName: 'Test',
      };

      mockPrisma.tenant.findUnique.mockResolvedValue(null);
      mockPrisma.tenant.create.mockResolvedValue({
        id: 'tenant-001',
        name: 'Test Corp',
        slug: 'test-corp',
        email: 'admin@test.com',
        users: [{
          id: 'user-001',
          email: 'admin@test.com',
          firstName: 'Admin',
          lastName: 'Test',
          role: 'ADMIN',
          tenantId: 'tenant-001',
        }],
      });

      const result = await authService.registerTenant(input);

      expect(result.tenant.id).toBe('tenant-001');
      expect(result.tenant.slug).toBe('test-corp');
      expect(result.user.email).toBe('admin@test.com');
      expect(result.user.role).toBe('ADMIN');
      expect(result.token).toBeDefined();
      expect(result.refreshToken).toBeDefined();

      // Verify password was hashed
      const createCall = mockPrisma.tenant.create.mock.calls[0][0];
      const storedHash = createCall.data.users.create.passwordHash;
      expect(storedHash).not.toBe(input.password);
      const isMatch = await bcrypt.compare(input.password, storedHash);
      expect(isMatch).toBe(true);
    });

    it('should reject duplicate tenant slug', async () => {
      mockPrisma.tenant.findUnique.mockResolvedValue({ id: 'existing', slug: 'test-corp' });

      await expect(authService.registerTenant({
        tenantName: 'Test Corp',
        tenantSlug: 'test-corp',
        email: 'admin@test.com',
        password: 'Secret123!',
        firstName: 'Admin',
        lastName: 'Test',
      })).rejects.toThrow('Tenant slug already taken');
    });

    it('should hash the password with bcrypt (cost factor 12)', async () => {
      mockPrisma.tenant.findUnique.mockResolvedValue(null);
      mockPrisma.tenant.create.mockResolvedValue({
        id: 'tenant-002', name: 'Test', slug: 'test',
        email: 'a@b.com',
        users: [{ id: 'u1', email: 'a@b.com', firstName: 'A', lastName: 'B', role: 'ADMIN', tenantId: 'tenant-002' }],
      });

      await authService.registerTenant({
        tenantName: 'Test', tenantSlug: 'test', email: 'a@b.com',
        password: 'MyPassword!', firstName: 'A', lastName: 'B',
      });

      const createCall = mockPrisma.tenant.create.mock.calls[0][0];
      const storedHash = createCall.data.users.create.passwordHash;
      // bcrypt hashes start with $2a$ or $2b$ and include the cost factor
      expect(storedHash).toMatch(/^\$2[ab]\$12\$/);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    const mockUser = {
      id: 'user-001',
      tenantId: 'tenant-001',
      email: 'agent@test.com',
      passwordHash: '',
      firstName: 'Agent',
      lastName: 'Test',
      role: 'AGENT' as const,
      status: 'ACTIVE' as const,
    };

    beforeAll(async () => {
      mockUser.passwordHash = await bcrypt.hash('ValidPass123!', 12);
    });

    it('should return JWT tokens on valid credentials', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(mockUser);
      mockPrisma.user.update.mockResolvedValue(mockUser);

      const result = await authService.login({ email: 'agent@test.com', password: 'ValidPass123!' });

      expect(result.token).toBeDefined();
      expect(result.refreshToken).toBeDefined();
      expect(result.user.email).toBe('agent@test.com');
      expect(result.user.role).toBe('AGENT');

      // Verify token is valid JWT
      const decoded = jwt.verify(result.token, JWT_SECRET) as { userId: string; role: string };
      expect(decoded.userId).toBe('user-001');
      expect(decoded.role).toBe('AGENT');
    });

    it('should reject invalid password', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(mockUser);

      await expect(authService.login({
        email: 'agent@test.com',
        password: 'WrongPassword!',
      })).rejects.toThrow('Invalid email or password');
    });

    it('should reject non-existent email', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);

      await expect(authService.login({
        email: 'nobody@test.com',
        password: 'AnyPass!',
      })).rejects.toThrow('Invalid email or password');
    });

    it('should reject inactive users', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({ ...mockUser, status: 'SUSPENDED' });

      await expect(authService.login({
        email: 'agent@test.com',
        password: 'ValidPass123!',
      })).rejects.toThrow('Account is not active');
    });

    it('should update lastLoginAt on successful login', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(mockUser);
      mockPrisma.user.update.mockResolvedValue(mockUser);

      await authService.login({ email: 'agent@test.com', password: 'ValidPass123!' });

      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-001' },
        data: { lastLoginAt: expect.any(Date) },
      });
    });
  });

  describe('POST /api/v1/auth/refresh', () => {
    it('should return new token pair on valid refresh token', async () => {
      const payload = { userId: 'user-001', tenantId: 'tenant-001', email: 'a@b.com', role: 'AGENT' as const };
      const refreshToken = jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: 604800 });

      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-001', tenantId: 'tenant-001', email: 'a@b.com', role: 'AGENT', status: 'ACTIVE',
      });

      const result = await authService.refreshToken(refreshToken);

      expect(result.token).toBeDefined();
      expect(result.refreshToken).toBeDefined();
      expect(result.token).not.toBe(refreshToken);
    });

    it('should reject invalid refresh token', async () => {
      await expect(authService.refreshToken('invalid-token'))
        .rejects.toThrow('Invalid refresh token');
    });

    it('should reject refresh for inactive user', async () => {
      const payload = { userId: 'user-001', tenantId: 'tenant-001', email: 'a@b.com', role: 'AGENT' as const };
      const refreshToken = jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: 604800 });

      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-001', status: 'SUSPENDED',
      });

      await expect(authService.refreshToken(refreshToken))
        .rejects.toThrow('Invalid refresh token');
    });
  });

  describe('JWT Token Validation', () => {
    it('should generate tokens with correct expiration', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({
        id: 'user-001', tenantId: 'tenant-001', email: 'a@b.com',
        passwordHash: await bcrypt.hash('Pass!', 12),
        firstName: 'A', lastName: 'B', role: 'ADMIN', status: 'ACTIVE',
      });
      mockPrisma.user.update.mockResolvedValue({});

      const result = await authService.login({ email: 'a@b.com', password: 'Pass!' });

      const accessDecoded = jwt.decode(result.token) as { exp: number; iat: number };
      const refreshDecoded = jwt.decode(result.refreshToken) as { exp: number; iat: number };

      // Access token: 15 minutes = 900 seconds
      expect(accessDecoded.exp - accessDecoded.iat).toBe(900);
      // Refresh token: 7 days = 604800 seconds
      expect(refreshDecoded.exp - refreshDecoded.iat).toBe(604800);
    });

    it('should include tenantId in token payload for multi-tenant isolation', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({
        id: 'user-001', tenantId: 'tenant-xyz', email: 'a@b.com',
        passwordHash: await bcrypt.hash('Pass!', 12),
        firstName: 'A', lastName: 'B', role: 'AGENT', status: 'ACTIVE',
      });
      mockPrisma.user.update.mockResolvedValue({});

      const result = await authService.login({ email: 'a@b.com', password: 'Pass!' });

      const decoded = jwt.verify(result.token, JWT_SECRET) as { tenantId: string };
      expect(decoded.tenantId).toBe('tenant-xyz');
    });
  });
});
