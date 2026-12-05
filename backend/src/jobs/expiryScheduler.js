import { processExpiredAlerts } from '../services/alertService.js';
import { checkOfflineDevices } from '../services/iotProcessor.js';

export function startBackgroundSchedulers() {
  // Run immediately on boot so Render cold-starts catch up on missed expiries
  processExpiredAlerts();
  checkOfflineDevices();

  const expiryTimer = setInterval(processExpiredAlerts, 60_000);
  const deviceTimer = setInterval(checkOfflineDevices, 15_000);

  return () => {
    clearInterval(expiryTimer);
    clearInterval(deviceTimer);
  };
}
