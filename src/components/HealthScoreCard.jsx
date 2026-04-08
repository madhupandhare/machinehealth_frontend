// components/HealthScoreCard.jsx
// Large health score display with SVG ring + machine info

import { STATE, fmtTime } from '../utils/helpers';

function ScoreRing({ score, state }) {
  const cfg    = STATE[state] || STATE.unknown;
  const radius = 52;
  const circ   = 2 * Math.PI * radius;
  const dash   = (score / 100) * circ;

  return (
    <div style={styles.ringWrap}>
      <svg width="140" height="140" viewBox="0 0 140 140">
        {/* track */}
        <circle cx="70" cy="70" r={radius}
          fill="none" stroke={cfg.ring} strokeWidth="10"/>
        {/* progress */}
        <circle cx="70" cy="70" r={radius}
          fill="none" stroke={cfg.color} strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ - dash}`}
          strokeDashoffset={circ / 4}
          style={{ transition: 'stroke-dasharray 0.8s ease' }}
        />
      </svg>
      <div style={styles.ringCenter}>
        <div style={{ ...styles.scoreNum, color: cfg.color }}>{score ?? '--'}</div>
        <div style={styles.scoreLabel}>/ 100</div>
      </div>
    </div>
  );
}

export default function HealthScoreCard({ latest }) {
  if (!latest) return null;

  const score  = latest.health_score ?? 0;
  const state  = latest.machine_state ?? 'unknown';
  const cfg    = STATE[state] || STATE.unknown;
  const ts     = fmtTime(latest.timestamp || latest.latest_timestamp);
  const win    = latest.window_seconds ?? 10;

  const anomalies = latest.anomalies || {};
  const activeFlags = Object.entries(anomalies).filter(([, v]) => v).map(([k]) => k);

  return (
    <div style={styles.card}>
      {/* Ring */}
      <ScoreRing score={score} state={state} />

      {/* Info */}
      <div style={styles.info}>
        <div style={styles.machineName}>MACHINE_01</div>
        <div style={styles.location}>Plant A — Industrial Unit</div>

        {/* State badge */}
        <div style={{ ...styles.badge, background: cfg.bg, color: cfg.color, border: `1.5px solid ${cfg.ring}` }}>
          <div style={{ ...styles.dot, background: cfg.dot }}/>
          {cfg.label}
        </div>

        {/* Meta */}
        <div style={styles.metaRow}>
          <div style={styles.metaItem}>
            <div style={styles.metaLabel}>Last Updated</div>
            <div style={styles.metaVal}>{ts}</div>
          </div>
          <div style={styles.metaItem}>
            <div style={styles.metaLabel}>Window</div>
            <div style={styles.metaVal}>{win}s aggregate</div>
          </div>
          <div style={styles.metaItem}>
            <div style={styles.metaLabel}>Active Alerts</div>
            <div style={{ ...styles.metaVal, color: activeFlags.length > 0 ? '#dc2626' : '#16a34a', fontWeight: 600 }}>
              {activeFlags.length > 0 ? `${activeFlags.length} alert${activeFlags.length > 1 ? 's' : ''}` : 'None'}
            </div>
          </div>
        </div>

        {/* Alert chips */}
        {activeFlags.length > 0 && (
          <div style={styles.chipsRow}>
            {activeFlags.map(k => (
              <span key={k} style={styles.chipOn}>
                ⚠ {k.replace('_alert', '').replace('_', ' ').toUpperCase()}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  card: {
    background:   'var(--card)',
    border:       '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
    padding:      '28px 28px',
    display:      'flex',
    alignItems:   'center',
    gap:          32,
    boxShadow:    'var(--shadow)',
    marginBottom: 20,
  },
  ringWrap: {
    position:       'relative',
    width:          140,
    height:         140,
    flexShrink:     0,
  },
  ringCenter: {
    position:       'absolute',
    inset:          0,
    display:        'flex',
    flexDirection:  'column',
    alignItems:     'center',
    justifyContent: 'center',
  },
  scoreNum: {
    fontFamily:    'var(--font-display)',
    fontSize:      40,
    fontWeight:    800,
    lineHeight:    1,
  },
  scoreLabel: {
    fontFamily: 'var(--font-mono)',
    fontSize:   12,
    color:      'var(--txt-muted)',
    marginTop:  3,
  },
  info: {
    flex:          1,
    display:       'flex',
    flexDirection: 'column',
    gap:           10,
  },
  machineName: {
    fontFamily:    'var(--font-display)',
    fontSize:      20,
    fontWeight:    700,
    letterSpacing: '0.05em',
  },
  location: {
    fontFamily: 'var(--font-mono)',
    fontSize:   12,
    color:      'var(--txt-muted)',
  },
  badge: {
    display:        'inline-flex',
    alignItems:     'center',
    gap:            7,
    padding:        '6px 16px',
    borderRadius:   20,
    fontFamily:     'var(--font-display)',
    fontWeight:     700,
    fontSize:       13,
    letterSpacing:  '0.06em',
    width:          'fit-content',
  },
  dot: {
    width:        8,
    height:       8,
    borderRadius: '50%',
  },
  metaRow: {
    display:   'flex',
    gap:       28,
    marginTop: 4,
  },
  metaItem: {
    display:       'flex',
    flexDirection: 'column',
    gap:           2,
  },
  metaLabel: {
    fontFamily: 'var(--font-mono)',
    fontSize:   10,
    color:      'var(--txt-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.1em',
  },
  metaVal: {
    fontFamily: 'var(--font-mono)',
    fontSize:   13,
    color:      'var(--txt-primary)',
    fontWeight: 500,
  },
  chipsRow: {
    display:  'flex',
    flexWrap: 'wrap',
    gap:      8,
    marginTop:4,
  },
  chipOn: {
    padding:      '3px 12px',
    borderRadius: 4,
    background:   '#fef2f2',
    color:        '#dc2626',
    border:       '1px solid #fecaca',
    fontFamily:   'var(--font-mono)',
    fontSize:     11,
    fontWeight:   600,
  },
};
