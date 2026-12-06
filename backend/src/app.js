import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { getEmqxBridgeStatus } from './services/iotProcessor.js';
import adminRoutes from './routes/admin.routes.js';
import alertsRoutes from './routes/alerts.routes.js';
import announcementsRoutes from './routes/announcements.routes.js';
import authRoutes from './routes/auth.routes.js';
import iotRoutes from './routes/iot.routes.js';
import metaRoutes from './routes/meta.routes.js';
import notificationsRoutes from './routes/notifications.routes.js';
import reportsRoutes from './routes/reports.routes.js';
import votesRoutes from './routes/votes.routes.js';

const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.clientOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true
  })
);

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 400,
    standardHeaders: true,
    legacyHeaders: false
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.get('/api/v1/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'road-alerts-api',
    dbConfigured: Boolean(env.databaseUrl),
    storageConfigured: Boolean(env.supabaseUrl && env.supabaseServiceRoleKey),
    emqx: getEmqxBridgeStatus(),
    timestamp: new Date().toISOString()
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/meta', metaRoutes);
app.use('/api/v1/alerts', alertsRoutes);
app.use('/api/v1/alerts/:id/vote', votesRoutes);
app.use('/api/v1/reports', reportsRoutes);
app.use('/api/v1/announcements', announcementsRoutes);
app.use('/api/v1/notifications', notificationsRoutes);
app.use('/api/v1/iot', iotRoutes);
app.use('/api/v1/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
