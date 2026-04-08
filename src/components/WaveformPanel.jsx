// components/WaveformPanel.jsx
// 4 live sinusoidal waveform charts — one per sensor.
// Uses Recharts AreaChart for smooth animated display.

import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer,
} from 'recharts';
import { SENSOR_CFG } from '../utils/helpers';
import { useWaveform } from '../hooks/useWaveform';

const SENSOR_ICONS = {
  vibration:   '〰',
  temperature: '🌡',
  current:     '⚡',
  acoustic:    '🔊',
};

function CustomTooltip({ active, payload, unit }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="custom-tooltip">
      <div className="value">{Number(payload[0].value).toFixed(2)} {unit}</div>
    </div>
  );
}

function WaveChart({ sensor, cfg, data, isAlert, isWarn }) {
  const color     = isAlert ? '#dc2626' : isWarn ? '#d97706' : cfg.color;
  const fillColor = isAlert ? 'rgba(220,38,38,0.08)' : isWarn ? 'rgba(217,119,6,0.08)' : `${cfg.color}12`;

  const chartData = data.map((v, i) => ({ i, v }));

  return (
    <div style={{ ...styles.oscCard, borderColor: isAlert ? '#fecaca' : isWarn ? '#fde68a' : 'var(--border)' }}>
      {/* Header */}
      <div style={styles.oscHeader}>
        <div style={styles.oscLeft}>
          <span style={styles.chLabel}>
            {SENSOR_ICONS[sensor]} {cfg.label}
          </span>
        </div>
        <div style={{ ...styles.liveVal, color }}>
          {data.length > 0 ? Number(data[data.length - 1]).toFixed(2) : '—'}
          <span style={styles.liveUnit}> {cfg.unit}</span>
        </div>
      </div>

      {/* Thresholds */}
      <div style={styles.threshRow}>
        <span style={styles.warnLine}>— Warn: {cfg.warn} {cfg.unit}</span>
        <span style={styles.critLine}>— Crit: {cfg.crit} {cfg.unit}</span>
      </div>

      {/* Chart — ResponsiveContainer handles width, explicit height needed */}
      <div style={{ width: '100%', height: 140 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
            <defs>
              <linearGradient id={`grad-${sensor}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   stopColor={color} stopOpacity={0.2}/>
                <stop offset="100%" stopColor={color} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false}/>
            <XAxis dataKey="i" hide />
            <YAxis
              domain={[0, cfg.max]}
              tick={{ fontSize: 9, fontFamily: 'var(--font-mono)', fill: 'var(--txt-muted)' }}
              tickCount={4}
            />
            {/* Warning reference line */}
            <ReferenceLine
              y={cfg.warn}
              stroke="#d97706"
              strokeDasharray="4 4"
              strokeWidth={1}
              strokeOpacity={0.6}
            />
            {/* Critical reference line */}
            <ReferenceLine
              y={cfg.crit}
              stroke="#dc2626"
              strokeDasharray="4 4"
              strokeWidth={1}
              strokeOpacity={0.7}
            />
            <Tooltip content={<CustomTooltip unit={cfg.unit}/>}/>
            <Area
              type="monotone"
              dataKey="v"
              stroke={color}
              strokeWidth={2}
              fill={`url(#grad-${sensor})`}
              dot={false}
              activeDot={{ r: 4, fill: color }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function WaveformPanel({ metrics, anomalies }) {
  const waves = useWaveform(metrics, anomalies);

  return (
    <div>
      <div style={styles.sectionHead}>
        <span style={styles.sectionTitle}>Live Sensor Waveforms</span>
        <span style={styles.sectionSub}>Real-time sinusoidal signal display · 280ms refresh</span>
      </div>
      <div style={styles.grid}>
        {Object.entries(SENSOR_CFG).map(([sensor, cfg]) => {
          const val     = metrics?.[cfg.metricKey];
          const isAlert = !!anomalies?.[cfg.anomalyKey];
          const isWarn  = val != null && Number(val) >= cfg.warn && !isAlert;
          return (
            <WaveChart
              key={sensor}
              sensor={sensor}
              cfg={cfg}
              data={waves[sensor] || []}
              isAlert={isAlert}
              isWarn={isWarn}
            />
          );
        })}
      </div>
    </div>
  );
}

const styles = {
  sectionHead: {
    display:       'flex',
    alignItems:    'baseline',
    gap:           12,
    marginBottom:  14,
  },
  sectionTitle: {
    fontFamily:  'var(--font-display)',
    fontWeight:  700,
    fontSize:    15,
    color:       'var(--txt-primary)',
  },
  sectionSub: {
    fontFamily: 'var(--font-mono)',
    fontSize:   11,
    color:      'var(--txt-muted)',
  },
  grid: {
    display:             'grid',
    gridTemplateColumns: '1fr 1fr',
    gap:                 16,
    marginBottom:        20,
  },
  oscCard: {
    background:   'var(--card)',
    border:       '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding:      '16px 16px 12px',
    boxShadow:    'var(--shadow-sm)',
    transition:   'border-color .3s',
  },
  oscHeader: {
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'space-between',
    marginBottom:   6,
  },
  oscLeft: {
    display:    'flex',
    alignItems: 'center',
    gap:        8,
  },
  chLabel: {
    fontFamily:   'var(--font-mono)',
    fontSize:     11,
    color:        'var(--txt-secondary)',
    fontWeight:   500,
    letterSpacing:'0.06em',
    textTransform:'uppercase',
  },
  liveVal: {
    fontFamily:  'var(--font-display)',
    fontWeight:  700,
    fontSize:    18,
    lineHeight:  1,
  },
  liveUnit: {
    fontSize:   11,
    fontWeight: 400,
    fontFamily: 'var(--font-mono)',
  },
  threshRow: {
    display:       'flex',
    gap:           16,
    marginBottom:  6,
  },
  warnLine: {
    fontFamily: 'var(--font-mono)',
    fontSize:   10,
    color:      '#d97706',
  },
  critLine: {
    fontFamily: 'var(--font-mono)',
    fontSize:   10,
    color:      '#dc2626',
  },
};
