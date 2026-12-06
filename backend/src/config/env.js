import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  databaseUrl: process.env.DATABASE_URL || '',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  supabaseStorageBucket: process.env.SUPABASE_STORAGE_BUCKET || 'alert-evidence',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret-unsafe',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-unsafe',
  jwtAccessTtl: process.env.JWT_ACCESS_TTL || '15m',
  jwtRefreshTtlDays: Number(process.env.JWT_REFRESH_TTL_DAYS || 7),
  emqxEnabled: (process.env.EMQX_ENABLED || '').trim().toLowerCase() === 'true',
  emqxBrokerUrl: (
    process.env.EMQX_BROKER_URL || 'mqtts://c3b77a27.ala.asia-southeast1.emqxsl.com:8883'
  ).trim(),
  emqxTopic: (process.env.EMQX_TOPIC || 'roadalerts/device01/waterlevel').trim(),
  emqxUsername: (process.env.EMQX_USERNAME || '').trim(),
  emqxPassword: (process.env.EMQX_PASSWORD || '').trim()
};
