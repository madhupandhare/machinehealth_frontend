// components/CriticalBanner.jsx
// Red alert banner shown at top of dashboard when machine is critical.
// Tells user SNS email has been sent.

import { STATE } from '../utils/helpers';

export default function CriticalBanner({ latest }) {
  if (!latest || latest.machine_state !== 'critical') return null;

  const active = Object.entries(latest.anomalies || {})
    .filter(([, v]) => v)
    .map(([k]) => k.replace('_alert', '').replace('_', ' ').toUpperCase());

  return (
    <div style={styles.banner}>
      <div style={styles.iconWrap}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
          stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
          <line x1="12" y1="9" x2="12" y2="13"/>
          <line x1="12" y1="17" x2="12.01" y2="17"/>
        </svg>
      </div>

      <div style={{ flex: 1 }}>
        <div style={styles.title}>🚨 Critical Machine State Detected</div>
        <div style={styles.sub}>
          <strong>Health Score: {latest.health_score}/100</strong>
          {' · '}
          An SNS email alert has been dispatched to all subscribers.
          {' · '}
          Active alerts:{' '}
          <span style={{ color: '#dc2626', fontWeight: 600 }}>
            {active.length > 0 ? active.join(', ') : 'Multiple sensors'}
          </span>
        </div>
      </div>

      <div style={styles.time}>
        {(latest.timestamp || '').replace('T', ' ').replace('Z', '').slice(0, 19)}
      </div>
    </div>
  );
}

const styles = {
  banner: {
    display:      'flex',
    alignItems:   'center',
    gap:          16,
    background:   '#fef2f2',
    border:       '1.5px solid #fecaca',
    borderRadius: 'var(--radius)',
    padding:      '14px 20px',
    marginBottom: 20,
    animation:    'pulse-red 2s ease-in-out infinite',
  },
  iconWrap: {
    flexShrink:    0,
    width:         40,
    height:        40,
    background:    '#fff',
    borderRadius:  8,
    display:       'flex',
    alignItems:    'center',
    justifyContent:'center',
    border:        '1px solid #fecaca',
  },
  title: {
    fontFamily:  'var(--font-display)',
    fontWeight:  700,
    fontSize:    14,
    color:       '#991b1b',
    marginBottom:4,
  },
  sub: {
    fontFamily: 'var(--font-body)',
    fontSize:   13,
    color:      '#b91c1c',
    lineHeight: 1.5,
  },
  time: {
    fontFamily:  'var(--font-mono)',
    fontSize:    11,
    color:       '#ef4444',
    flexShrink:  0,
    whiteSpace:  'nowrap',
  },
};
