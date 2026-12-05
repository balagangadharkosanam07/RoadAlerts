import http from 'node:http';
import app from './app.js';
import { env } from './config/env.js';
import { startBackgroundSchedulers } from './jobs/expiryScheduler.js';
import { startEmqxBridge } from './services/iotProcessor.js';
import { initWebSocketHub } from './services/wsHub.js';

const server = http.createServer(app);
const closeWsHub = initWebSocketHub(server);
const stopSchedulers = startBackgroundSchedulers();
const mqttBridge = startEmqxBridge();

server.listen(env.port, () => {
  console.log(`[Road Alerts API] Listening on port ${env.port} (${env.nodeEnv})`);
});

function shutdown() {
  stopSchedulers();
  closeWsHub();
  if (mqttBridge) mqttBridge.end(true);
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
