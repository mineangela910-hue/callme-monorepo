import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { AuthPayload } from '../shared/types';
import { logger } from '../utils/logger';

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret && process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production');
  }
  return secret || (process.env.NODE_ENV === 'test' ? 'test-jwt-secret' : 'dev-jwt-secret');
}

const JWT_SECRET = getJwtSecret();

interface AgentStatus {
  userId: string;
  tenantId: string;
  status: 'AVAILABLE' | 'ON_CALL' | 'BREAK' | 'AFTER_CALL' | 'OFFLINE';
  currentCallId?: string;
}

const agentStatuses = new Map<string, AgentStatus>();

export function setupWebSocket(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: (process.env.FRONTEND_URL || 'http://localhost:5173').split(','),
      credentials: true,
    },
    path: '/ws',
  });

  io.use((socket: Socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication required'));

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as AuthPayload;
      socket.data.user = decoded;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = socket.data.user as AuthPayload;
    const tenantRoom = `tenant:${user.tenantId}`;

    socket.join(tenantRoom);
    logger.info({ userId: user.userId, tenantId: user.tenantId }, 'WebSocket connected');

    agentStatuses.set(user.userId, {
      userId: user.userId,
      tenantId: user.tenantId,
      status: 'AVAILABLE',
    });

    io.to(tenantRoom).emit('agent:status_update', {
      userId: user.userId,
      status: 'AVAILABLE',
    });

    socket.on('agent:set_status', (data: { status: AgentStatus['status'] }) => {
      const current = agentStatuses.get(user.userId);
      if (current) {
        current.status = data.status;
        agentStatuses.set(user.userId, current);
        io.to(tenantRoom).emit('agent:status_update', {
          userId: user.userId,
          status: data.status,
        });
      }
    });

    socket.on('call:started', (data: { callId: string; leadId?: string }) => {
      io.to(tenantRoom).emit('call:started', {
        callId: data.callId,
        agentId: user.userId,
        leadId: data.leadId,
      });
    });

    socket.on('call:ended', (data: { callId: string; duration: number }) => {
      io.to(tenantRoom).emit('call:ended', {
        callId: data.callId,
        agentId: user.userId,
        duration: data.duration,
      });
    });

    socket.on('supervisor:listen', (data: { callId: string }) => {
      if (user.role === 'SUPERVISOR' || user.role === 'MANAGER' || user.role === 'ADMIN') {
        socket.join(`call:${data.callId}`);
        logger.info({ userId: user.userId, callId: data.callId }, 'Supervisor listening');
      }
    });

    socket.on('ai:transcription', (data: { callId: string; text: string; timestamp: number }) => {
      io.to(tenantRoom).emit('ai:transcription', data);
    });

    socket.on('ai:sentiment', (data: { callId: string; sentiment: number; label: string }) => {
      io.to(tenantRoom).emit('ai:sentiment', data);
    });

    socket.on('ai:suggestion', (data: { callId: string; suggestion: string }) => {
      io.to(tenantRoom).emit('ai:suggestion', data);
    });

    socket.on('disconnect', () => {
      agentStatuses.delete(user.userId);
      io.to(tenantRoom).emit('agent:status_update', {
        userId: user.userId,
        status: 'OFFLINE',
      });
      logger.info({ userId: user.userId }, 'WebSocket disconnected');
    });
  });

  return io;
}
