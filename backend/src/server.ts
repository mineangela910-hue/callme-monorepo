import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { createServer } from 'http';
import { rateLimit } from 'express-rate-limit';
import { logger } from './utils/logger';
import { authRouter } from './auth/auth.routes';
import { usersRouter } from './users/users.routes';
import { leadsRouter } from './leads/leads.routes';
import { callsRouter } from './calls/calls.routes';
import { campaignsRouter } from './campaigns/campaigns.routes';
import { reportsRouter } from './reports/reports.routes';
import { contactsRouter } from './contacts/contacts.routes';
import { aiOrchestratorRouter } from './ai-orchestrator/ai-orchestrator.routes';
import { telephonyRouter } from './telephony/telephony.routes';
import { errorHandler } from './shared/middleware/error.middleware';
import { setupWebSocket } from './websocket/ws.server';

const app = express();
const httpServer = createServer(app);

const PORT = process.env.PORT || 3000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// Security & Middleware
app.use(helmet());
app.use(cors({
  origin: FRONTEND_URL.split(','),
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

// Health Check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), version: '0.2.0' });
});

// API Routes
const API_PREFIX = '/api/v1';
app.use(`${API_PREFIX}/auth`, authRouter);
app.use(`${API_PREFIX}/users`, usersRouter);
app.use(`${API_PREFIX}/leads`, leadsRouter);
app.use(`${API_PREFIX}/calls`, callsRouter);
app.use(`${API_PREFIX}/campaigns`, campaignsRouter);
app.use(`${API_PREFIX}/reports`, reportsRouter);
app.use(`${API_PREFIX}/contacts`, contactsRouter);
app.use(`${API_PREFIX}/ai`, aiOrchestratorRouter);
app.use(`${API_PREFIX}/telephony`, telephonyRouter);

// Error Handler
app.use(errorHandler);

// WebSocket
setupWebSocket(httpServer);

// Start Server
httpServer.listen(PORT, () => {
  logger.info(`CALLME Backend running on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

export { app, httpServer };
