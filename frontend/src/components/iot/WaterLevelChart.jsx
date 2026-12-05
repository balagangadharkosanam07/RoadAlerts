import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { formatShortTime } from '../../utils/formatters';

export default function WaterLevelChart({ recentReadings, thresholds }) {
  const chartData = [...recentReadings]
    .reverse()
    .map((item) => ({
      time: formatShortTime(item.receivedAt),
      levelCm: item.water_detected ? item.water_level_cm : 0,
      rawLevelCm: item.water_level_cm,
      waterDetected: item.water_detected
    }));

  const maxDataLevel = chartData.reduce(
    (max, pt) => (typeof pt.levelCm === 'number' && pt.levelCm > max ? pt.levelCm : max),
    0
  );
  const yAxisMax = Math.ceil(Math.max(maxDataLevel + 2, thresholds.criticalCm + 3, 20));

  return (
    <section className="card" aria-labelledby="chart-heading">
      <div className="panel-header">
        <div>
          <h2 id="chart-heading" className="panel-title">
            Live Water Level Trend (In-Memory Buffer)
          </h2>
          <p className="panel-subtitle">
            Last {recentReadings.length} incoming packets · not written as 2s DB rows
          </p>
        </div>
        <span className="badge badge--neutral">
          Warn {thresholds.warningCm} cm · Crit {thresholds.criticalCm} cm
        </span>
      </div>

      {chartData.length === 0 ? (
        <div className="empty-state">
          <BarChart3 size={28} aria-hidden="true" />
          <strong>No live chart data yet</strong>
          <span>Incoming 2-second ESP32 readings from EMQX will plot automatically.</span>
        </div>
      ) : (
        <figure style={{ margin: 0 }}>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#475569' }} minTickGap={24} />
                <YAxis domain={[0, yAxisMax]} tick={{ fontSize: 11, fill: '#475569' }} unit=" cm" />
                <Tooltip
                  formatter={(value, _name, props) => {
                    const item = props?.payload;
                    if (!item?.waterDetected) return ['0.00 cm (Dry)', 'Water Level'];
                    if (item.rawLevelCm === null) return ['Unavailable', 'Water Level'];
                    return [`${Number(value).toFixed(2)} cm`, 'Water Level'];
                  }}
                />
                <ReferenceLine y={thresholds.warningCm} stroke="#b45309" strokeDasharray="4 4" />
                <ReferenceLine y={thresholds.criticalCm} stroke="#b91c1c" strokeDasharray="4 4" />
                <Area
                  type="monotone"
                  dataKey="levelCm"
                  stroke="#1d4ed8"
                  strokeWidth={2}
                  fill="#dbeafe"
                  fillOpacity={0.75}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <figcaption className="visually-hidden">
            Live water level chart for device01 with warning and critical threshold lines.
          </figcaption>
        </figure>
      )}
    </section>
  );
}
