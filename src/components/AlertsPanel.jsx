// components/AlertsPanel.jsx
// Shows recent anomaly alert events. When state is critical,
// the fog node has already dispatched an SNS email to subscribers.

import { STATE, fmtTime } from '../utils/helpers';

function StatePill({ state }) {
  const cfg = STATE[state] || STATE.unknown;
  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 10px',
      borderRadius: 12,
      background: cfg.bg,
      color: cfg.color,
      border: `1px solid ${cfg.ring}`,
      fontFamily: 'var(--font-mono)',
      fontSize: 11,
      fontWeight: 600,
    }}>
      {cfg.label}
    </span>
  );
}

export default function AlertsPanel({ alerts, history }) {
  // Combine alert events + critical history rows
  const rows = [...(history || [])]
    .filter(r => r.machine_state === 'critical' || r.machine_state === 'warning')
    .reverse()
    .slice(0, 20);

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <div>
          <div style={styles.title}>Alert History</div>
          <div style={styles.sub}>
            Critical events trigger SNS email to all subscribers
          </div>
        </div>
        {rows.filter(r => r.machine_state === 'critical').length > 0 && (
          <div style={styles.snsBadge}>
            📧 SNS Alerts Sent
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        <div style={styles.empty}>
          <div style={styles.emptyIcon}>✅</div>
          <div style={styles.emptyText}>No warning or critical events recorded</div>
          <div style={styles.emptySub}>Machine is operating normally</div>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={styles.table}>
            <thead>
              <tr>
                {['Timestamp', 'State', 'Score', 'Vibration', 'Temperature', 'Current', 'Acoustic', 'Alerts', 'SNS'].map(h => (
                  <th key={h} style={styles.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((rec, i) => {
                const m  = rec.metrics || {};
                const an = rec.anomalies || {};
                const activeAlerts = Object.entries(an).filter(([,v])=>v).map(([k])=>k.replace('_alert','').toUpperCase());
                const isCrit = rec.machine_state === 'critical';
                return (
                  <tr key={i} style={{ background: isCrit ? '#fff5f5' : i%2===0 ? 'var(--off-white)' : 'var(--card)' }}>
                    <td style={styles.tdMono}>{fmtTime(rec.timestamp)}</td>
                    <td style={styles.td}><StatePill state={rec.machine_state}/></td>
                    <td style={{ ...styles.tdMono, color: (STATE[rec.machine_state]||STATE.unknown).color, fontWeight:700 }}>
                      {rec.health_score ?? '—'}
                    </td>
                    <td style={styles.tdMono}>{m.vibration_rms   != null ? `${Number(m.vibration_rms).toFixed(2)} mm/s`   : '—'}</td>
                    <td style={styles.tdMono}>{m.avg_temperature  != null ? `${Number(m.avg_temperature).toFixed(1)} °C`   : '—'}</td>
                    <td style={styles.tdMono}>{m.avg_current      != null ? `${Number(m.avg_current).toFixed(2)} A`        : '—'}</td>
                    <td style={styles.tdMono}>{m.avg_acoustic     != null ? `${Number(m.avg_acoustic).toFixed(1)} dB`      : '—'}</td>
                    <td style={styles.td}>
                      {activeAlerts.length > 0 ? (
                        <div style={{ display:'flex', flexWrap:'wrap', gap:4 }}>
                          {activeAlerts.map(a => (
                            <span key={a} style={styles.alertChip}>{a}</span>
                          ))}
                        </div>
                      ) : <span style={{ color:'var(--txt-muted)', fontSize:12 }}>—</span>}
                    </td>
                    <td style={styles.td}>
                      {isCrit
                        ? <span style={styles.snsYes}>📧 Sent</span>
                        : <span style={styles.snsNo}>—</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const styles = {
  card: {
    background:   'var(--card)',
    border:       '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding:      '20px',
    boxShadow:    'var(--shadow-sm)',
    marginBottom: 20,
  },
  header: {
    display:        'flex',
    justifyContent: 'space-between',
    alignItems:     'flex-start',
    marginBottom:   16,
  },
  title: {
    fontFamily:  'var(--font-display)',
    fontWeight:  700,
    fontSize:    15,
    color:       'var(--txt-primary)',
  },
  sub: {
    fontFamily: 'var(--font-mono)',
    fontSize:   11,
    color:      'var(--txt-muted)',
    marginTop:  3,
  },
  snsBadge: {
    padding:      '6px 14px',
    borderRadius: 20,
    background:   '#eff6ff',
    color:        '#2563eb',
    border:       '1px solid #bfdbfe',
    fontFamily:   'var(--font-mono)',
    fontSize:     12,
    fontWeight:   600,
    flexShrink:   0,
  },
  table: {
    width:           '100%',
    borderCollapse:  'collapse',
    fontFamily:      'var(--font-body)',
    fontSize:        13,
  },
  th: {
    padding:        '8px 12px',
    borderBottom:   '1px solid var(--border)',
    fontFamily:     'var(--font-mono)',
    fontSize:       10,
    fontWeight:     600,
    color:          'var(--txt-muted)',
    textAlign:      'left',
    textTransform:  'uppercase',
    letterSpacing:  '0.1em',
    whiteSpace:     'nowrap',
  },
  td: {
    padding:      '10px 12px',
    borderBottom: '1px solid var(--border)',
    verticalAlign:'middle',
  },
  tdMono: {
    padding:      '10px 12px',
    borderBottom: '1px solid var(--border)',
    fontFamily:   'var(--font-mono)',
    fontSize:     12,
    color:        'var(--txt-secondary)',
    whiteSpace:   'nowrap',
    verticalAlign:'middle',
  },
  alertChip: {
    padding:      '2px 8px',
    borderRadius: 4,
    background:   '#fef2f2',
    color:        '#dc2626',
    border:       '1px solid #fecaca',
    fontFamily:   'var(--font-mono)',
    fontSize:     10,
    fontWeight:   600,
    whiteSpace:   'nowrap',
  },
  snsYes: {
    fontFamily: 'var(--font-mono)',
    fontSize:   11,
    color:      '#2563eb',
    fontWeight: 600,
  },
  snsNo: {
    fontFamily: 'var(--font-mono)',
    fontSize:   12,
    color:      'var(--txt-muted)',
  },
  empty: {
    textAlign:  'center',
    padding:    '40px 0',
  },
  emptyIcon: { fontSize: 36, marginBottom: 10 },
  emptyText: {
    fontFamily:  'var(--font-display)',
    fontWeight:  600,
    fontSize:    14,
    color:       'var(--txt-secondary)',
    marginBottom:4,
  },
  emptySub: {
    fontFamily: 'var(--font-mono)',
    fontSize:   12,
    color:      'var(--txt-muted)',
  },
};
