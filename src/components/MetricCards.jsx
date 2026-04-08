// components/MetricCards.jsx
import { SENSOR_CFG, fmtVal, pct } from '../utils/helpers';

const ICONS = {
  vibration:   '〰',
  temperature: '🌡',
  current:     '⚡',
  acoustic:    '🔊',
};

function MetricCard({ sensor, cfg, value, isAlert, isWarn }) {
  const barPct = pct(value, cfg.max);
  const barColor = isAlert ? '#dc2626' : isWarn ? '#d97706' : cfg.color;
  const borderColor = isAlert ? '#fecaca' : isWarn ? '#fde68a' : 'var(--border)';
  const bgColor     = isAlert ? '#fef2f2' : isWarn ? '#fffbeb' : 'var(--card)';

  return (
    <div style={{ ...styles.card, background: bgColor, borderColor, animation: isAlert ? 'pulse-red 2s ease-in-out infinite' : 'none' }}>

      {/* Header */}
      <div style={styles.cardHeader}>
        <span style={styles.icon}>{ICONS[sensor]}</span>
        <span style={{ ...styles.cardTitle, color: isAlert ? '#dc2626' : isWarn ? '#d97706' : 'var(--txt-secondary)' }}>
          {cfg.label}
        </span>
        {isAlert && <span style={styles.alertBadge}>ALERT</span>}
        {isWarn  && !isAlert && <span style={styles.warnBadge}>WARN</span>}
      </div>

      {/* Value */}
      <div style={{ ...styles.value, color: barColor }}>
        {fmtVal(value)}
        <span style={styles.unit}> {cfg.unit}</span>
      </div>

      {/* Progress bar */}
      <div style={styles.barTrack}>
        <div style={{ ...styles.barFill, width: `${barPct}%`, background: barColor }} />
      </div>

      {/* Thresholds */}
      <div style={styles.threshRow}>
        <span style={styles.thresh}>Warn: {cfg.warn}</span>
        <span style={styles.thresh}>Crit: {cfg.crit}</span>
      </div>
    </div>
  );
}

export default function MetricCards({ metrics, anomalies }) {
  return (
    <div style={styles.grid}>
      {Object.entries(SENSOR_CFG).map(([sensor, cfg]) => {
        const value   = metrics?.[cfg.metricKey];
        const isAlert = !!anomalies?.[cfg.anomalyKey];
        const isWarn  = value != null && Number(value) >= cfg.warn && !isAlert;
        return (
          <MetricCard key={sensor}
            sensor={sensor} cfg={cfg}
            value={value} isAlert={isAlert} isWarn={isWarn}
          />
        );
      })}
    </div>
  );
}

const styles = {
  grid: {
    display:             'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap:                 16,
    marginBottom:        20,
  },
  card: {
    background:   'var(--card)',
    border:       '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding:      '18px 18px 14px',
    boxShadow:    'var(--shadow-sm)',
    transition:   'border-color .3s, background .3s',
  },
  cardHeader: {
    display:        'flex',
    alignItems:     'center',
    gap:            8,
    marginBottom:   12,
  },
  icon: { fontSize: 18 },
  cardTitle: {
    fontFamily:  'var(--font-mono)',
    fontSize:    11,
    letterSpacing:'0.1em',
    textTransform:'uppercase',
    flex:         1,
  },
  alertBadge: {
    padding:      '2px 8px',
    borderRadius: 4,
    background:   '#dc2626',
    color:        '#fff',
    fontFamily:   'var(--font-mono)',
    fontSize:     9,
    fontWeight:   700,
    letterSpacing:'0.1em',
  },
  warnBadge: {
    padding:      '2px 8px',
    borderRadius: 4,
    background:   '#d97706',
    color:        '#fff',
    fontFamily:   'var(--font-mono)',
    fontSize:     9,
    fontWeight:   700,
    letterSpacing:'0.1em',
  },
  value: {
    fontFamily:  'var(--font-display)',
    fontSize:    28,
    fontWeight:  700,
    lineHeight:  1,
    marginBottom:12,
  },
  unit: {
    fontSize:   14,
    fontWeight: 400,
    fontFamily: 'var(--font-mono)',
  },
  barTrack: {
    height:       6,
    background:   'var(--border)',
    borderRadius: 3,
    overflow:     'hidden',
    marginBottom: 8,
  },
  barFill: {
    height:       '100%',
    borderRadius: 3,
    transition:   'width .8s ease, background .5s',
  },
  threshRow: {
    display:        'flex',
    justifyContent: 'space-between',
  },
  thresh: {
    fontFamily: 'var(--font-mono)',
    fontSize:   10,
    color:      'var(--txt-muted)',
  },
};
