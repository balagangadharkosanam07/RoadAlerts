import { useEffect, useRef } from 'react';
import { API_BASE_URL, getAccessToken } from '../services/api';

function buildWsUrl(token) {
  const url = new URL(API_BASE_URL, window.location.origin);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.pathname = '/ws/alerts';
  url.search = `?token=${encodeURIComponent(token)}`;
  return url.toString();
}

/**
 * Subscribes to live authenticated backend IoT/alert WebSocket events.
 * Automatically reconnects while mounted when the access token is present.
 */
export function useAlertsWebSocket(onEvent, eventTypes = null) {
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;
  const typesKey = Array.isArray(eventTypes) ? eventTypes.join(',') : '';

  useEffect(() => {
    let active = true;
    let socket = null;
    let retryTimer = null;

    const connect = () => {
      if (!active) return;
      const token = getAccessToken();
      if (!token) {
        retryTimer = setTimeout(connect, 2000);
        return;
      }

      try {
        socket = new WebSocket(buildWsUrl(token));
      } catch {
        retryTimer = setTimeout(connect, 3000);
        return;
      }

      socket.onmessage = (evt) => {
        try {
          const data = JSON.parse(evt.data);
          if (!data?.type || data.type === 'ws_connected') return;
          if (!typesKey || typesKey.split(',').includes(data.type)) {
            onEventRef.current?.(data);
          }
        } catch {
          // Ignore non-JSON frames
        }
      };

      socket.onclose = () => {
        if (active) {
          retryTimer = setTimeout(connect, 3000);
        }
      };

      socket.onerror = () => {
        socket?.close();
      };
    };

    connect();

    return () => {
      active = false;
      if (retryTimer) clearTimeout(retryTimer);
      if (socket) socket.close();
    };
  }, [typesKey]);
}
