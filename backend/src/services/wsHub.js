import { WebSocket, WebSocketServer } from 'ws';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../config/db.js';

let wss = null;

async function isActiveAuthenticatedToken(token) {
  if (!token) return false;
  try {
    const payload = jwt.verify(token, env.jwtAccessSecret);
    const { rows } = await query('SELECT is_active FROM users WHERE id = $1', [payload.sub]);
    return Boolean(rows[0]?.is_active);
  } catch {
    return false;
  }
}

/**
 * Attaches an authenticated WebSocket server at /ws/alerts to the HTTP server.
 * Only logged-in users with valid active JWT access tokens can subscribe.
 */
export function initWebSocketHub(httpServer) {
  if (wss) return () => {};

  wss = new WebSocketServer({ server: httpServer, path: '/ws/alerts' });

  const heartbeat = setInterval(() => {
    if (!wss) return;
    for (const client of wss.clients) {
      if (client.isAlive === false) {
        client.terminate();
        continue;
      }
      client.isAlive = false;
      client.ping();
    }
  }, 30_000);

  wss.on('connection', async (socket, req) => {
    socket.isAlive = true;
    socket.on('pong', () => {
      socket.isAlive = true;
    });

    const origin = req.headers.origin;
    if (origin && env.clientOrigins.length > 0 && !env.clientOrigins.includes(origin)) {
      socket.close(4003, 'Origin not allowed');
      return;
    }

    const reqUrl = new URL(req.url || '/ws/alerts', 'http://localhost');
    const token = reqUrl.searchParams.get('token') || '';
    const authorized = await isActiveAuthenticatedToken(token);

    if (!authorized) {
      socket.close(4001, 'Authentication required');
      return;
    }

    socket.isAuthenticated = true;
    socket.send(
      JSON.stringify({
        type: 'ws_connected',
        timestamp: new Date().toISOString()
      })
    );
  });

  wss.on('close', () => {
    clearInterval(heartbeat);
  });

  return () => {
    clearInterval(heartbeat);
    if (wss) {
      for (const client of wss.clients) {
        client.close();
      }
      wss.close();
      wss = null;
    }
  };
}

/**
 * Broadcasts a live IoT/alert event to all authenticated dashboard WebSocket clients.
 */
export function broadcastAlertEvent(event) {
  if (!wss) return;
  const payload = JSON.stringify({
    ...event,
    timestamp: new Date().toISOString()
  });

  for (const client of wss.clients) {
    if (client.isAuthenticated && client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}
