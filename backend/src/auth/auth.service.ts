import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../shared/prisma';
import { AppError } from '../shared/middleware/error.middleware';
import { AuthPayload } from '../shared/types';
import { LoginInput, RegisterTenantInput } from './auth.schemas';

function requireEnv(name: string, fallback?: string): string {
  const value = process.env[name] || fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  if (process.env.NODE_ENV === 'production' && !process.env[name]) {
    throw new Error(`${name} must be explicitly set in production (no fallback allowed)`);
  }
  return value;
}

const JWT_SECRET = requireEnv('JWT_SECRET', process.env.NODE_ENV === 'test' ? 'test-jwt-secret' : 'dev-jwt-secret');
const JWT_REFRESH_SECRET = requireEnv('JWT_REFRESH_SECRET', process.env.NODE_ENV === 'test' ? 'test-refresh-secret' : 'dev-refresh-secret');
const JWT_EXPIRATION = process.env.JWT_EXPIRATION || '15m';
const JWT_REFRESH_EXPIRATION = process.env.JWT_REFRESH_EXPIRATION || '7d';

export class AuthService {
  async registerTenant(input: RegisterTenantInput) {
    const existingTenant = await prisma.tenant.findUnique({
      where: { slug: input.tenantSlug },
    });
    if (existingTenant) {
      throw new AppError(409, 'Tenant slug already taken');
    }

    const passwordHash = await bcrypt.hash(input.password, 12);

    const tenant = await prisma.tenant.create({
      data: {
        name: input.tenantName,
        slug: input.tenantSlug,
        email: input.email,
        phone: input.phone,
        users: {
          create: {
            email: input.email,
            passwordHash,
            firstName: input.firstName,
            lastName: input.lastName,
            role: 'ADMIN',
          },
        },
      },
      include: { users: true },
    });

    const adminUser = tenant.users[0];
    const tokens = this.generateTokens({
      userId: adminUser.id,
      tenantId: tenant.id,
      email: adminUser.email,
      role: adminUser.role,
    });

    return {
      tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug },
      user: { id: adminUser.id, email: adminUser.email, role: adminUser.role },
      ...tokens,
    };
  }

  async login(input: LoginInput) {
    const whereClause = input.tenantId
      ? { tenantId: input.tenantId, email: input.email }
      : undefined;

    const user = whereClause
      ? await prisma.user.findUnique({ where: { tenantId_email: whereClause } })
      : await prisma.user.findFirst({ where: { email: input.email } });

    if (!user) {
      throw new AppError(401, 'Invalid email or password');
    }

    const validPassword = await bcrypt.compare(input.password, user.passwordHash);
    if (!validPassword) {
      throw new AppError(401, 'Invalid email or password');
    }

    if (user.status !== 'ACTIVE') {
      throw new AppError(403, 'Account is not active');
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const payload: AuthPayload = {
      userId: user.id,
      tenantId: user.tenantId,
      email: user.email,
      role: user.role,
    };

    const tokens = this.generateTokens(payload);

    return {
      token: tokens.token,
      refreshToken: tokens.refreshToken,
      user: {
        userId: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        tenantId: user.tenantId,
      },
    };
  }

  async refreshToken(refreshToken: string) {
    try {
      const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET) as AuthPayload;

      const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
      if (!user || user.status !== 'ACTIVE') {
        throw new AppError(401, 'User not found or inactive');
      }

      const payload: AuthPayload = {
        userId: user.id,
        tenantId: user.tenantId,
        email: user.email,
        role: user.role,
      };

      return this.generateTokens(payload);
    } catch {
      throw new AppError(401, 'Invalid refresh token');
    }
  }

  private generateTokens(payload: AuthPayload) {
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: 900 });
    const refreshToken = jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: 604800 });
    return { token, refreshToken };
  }
}
