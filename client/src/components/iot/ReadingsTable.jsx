import { formatTimestamp, formatWaterLevel } from '../../utils/formatters';
import { evaluateRoadSeverity, SEVERITY_LEVELS } from '../../utils/severity';

function getSeverityBadgeClass(level) {
  switch (level) {
    case SEVERITY_LEVELS.CRITICAL:
      return 'badge badge--red';
    case SEVERITY_LEVELS.WARNING:
      return 'badge badge--amber';
    case SEVERITY_LEVELS.NORMAL:
      return 'badge badge--green';
    default:
      return 'badge badge--neutral';
  }
}

export default function ReadingsTable({ recentReadings, thresholds }) {
  return (
    <section className="card" aria-labelledby="recent-readings-heading">
      <div className="panel-header">
        <div>
          <h2 id="recent-readings-heading" className="panel-title">
            Recent Sensor Updates
          </h2>
          <p className="panel-subtitle">
            Rolling in-memory telemetry stream for device01 (most recent first)
          </p>
        </div>
        <span className="badge badge--blue">{recentReadings.length} buffered</span>
      </div>

      {recentReadings.length === 0 ? (
        <div className="empty-state">
          <strong>No packets received yet</strong>
          <span>Once connected to EMQX Cloud, incoming 2-second packets appear here.</span>
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="recent-readings-heading"
          className="table-wrapper"
        >
          <table className="data-table">
            <caption>Recent ESP32 telemetry on roadalerts/device01/waterlevel</caption>
            <thead>
              <tr>
                <th scope="col">Received Time</th>
                <th scope="col">Water Presence</th>
                <th scope="col">Water Level</th>
                <th scope="col">Evaluated Severity</th>
                <th scope="col">Source Packet</th>
              </tr>
            </thead>
            <tbody>
              {recentReadings.map((reading, index) => {
                const evaluated = evaluateRoadSeverity(reading, thresholds, true);
                return (
                  <tr key={`${reading.receivedAt}-${index}`}>
                    <th scope="row" className="mono">
                      {formatTimestamp(reading.receivedAt)}
                    </th>
                    <td data-label="Water Presence">
                      <span
                        className={`badge ${
                          reading.water_detected ? 'badge--amber' : 'badge--green'
                        }`}
                      >
                        {reading.water_detected ? 'Detected' : 'Not Detected'}
                      </span>
                    </td>
                    <td data-label="Water Level" className="mono">
                      {formatWaterLevel(reading)}
                    </td>
                    <td data-label="Evaluated Severity">
                      <span className={getSeverityBadgeClass(evaluated.level)}>
                        {evaluated.label}
                      </span>
                    </td>
                    <td data-label="Source Packet">
                      <span
                        className={`badge ${
                          reading.retained ? 'badge--neutral' : 'badge--blue'
                        }`}
                      >
                        {reading.retained ? 'Retained (Initial)' : 'Live 2s Push'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
