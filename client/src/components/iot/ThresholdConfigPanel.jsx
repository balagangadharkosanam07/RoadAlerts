import { useEffect, useState } from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';

export default function ThresholdConfigPanel({
  thresholds,
  onUpdateThresholds,
  onResetThresholds
}) {
  const [warningCm, setWarningCm] = useState(String(thresholds.warningCm));
  const [criticalCm, setCriticalCm] = useState(String(thresholds.criticalCm));
  const [offlineTimeoutSec, setOfflineTimeoutSec] = useState(
    String(thresholds.offlineTimeoutSec)
  );
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setWarningCm(String(thresholds.warningCm));
    setCriticalCm(String(thresholds.criticalCm));
    setOfflineTimeoutSec(String(thresholds.offlineTimeoutSec));
  }, [thresholds]);

  const handleApply = (event) => {
    event.preventDefault();
    onUpdateThresholds({
      warningCm: Number(warningCm),
      criticalCm: Number(criticalCm),
      offlineTimeoutSec: Number(offlineTimeoutSec)
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <section className="card" aria-labelledby="threshold-heading">
      <div className="panel-header">
        <div>
          <h2 id="threshold-heading" className="panel-title">
            Configurable Severity &amp; Offline Thresholds
          </h2>
          <p className="panel-subtitle">
            Defaults load from <code>.env</code>; adjust here to calibrate live display.
          </p>
        </div>
        <SlidersHorizontal size={18} className="muted" aria-hidden="true" />
      </div>

      <form onSubmit={handleApply}>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="cfg-warning-cm">Warning Threshold (cm)</label>
            <input
              id="cfg-warning-cm"
              className="input mono"
              type="number"
              step="0.5"
              min="0.5"
              value={warningCm}
              onChange={(e) => setWarningCm(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="cfg-critical-cm">Critical Threshold (cm)</label>
            <input
              id="cfg-critical-cm"
              className="input mono"
              type="number"
              step="0.5"
              min="1"
              value={criticalCm}
              onChange={(e) => setCriticalCm(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="cfg-offline-sec">Offline Timeout (seconds)</label>
            <input
              id="cfg-offline-sec"
              className="input mono"
              type="number"
              step="1"
              min="4"
              value={offlineTimeoutSec}
              onChange={(e) => setOfflineTimeoutSec(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn--primary">
            Apply Thresholds
          </button>
          <button type="button" className="btn" onClick={onResetThresholds}>
            <RotateCcw size={15} aria-hidden="true" />
            Reset Defaults
          </button>
          {savedNotice && (
            <span className="badge badge--green" role="status">
              Thresholds updated
            </span>
          )}
        </div>
      </form>
    </section>
  );
}
