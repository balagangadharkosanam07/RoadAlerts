import app from './app.js';
import { env } from './config/env.js';
import { startBackgroundSchedulers } from './jobs/expiryScheduler.js';
import { startEmqxBridge } from './services/iotProcessor.js';

const stopSchedulers = startBackgroundSchedulers();
const mqttBridge = startEmqxBridge();

const server = app.listen(env.port, () => {
  console.log(`[Road Alerts API] Listening on port ${env.port} (${env.nodeEnv})`);
});

function shutdown() {
  stopSchedulers();
  if (mqttBridge) mqttBridge.end(true);
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
