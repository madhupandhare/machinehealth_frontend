// components/HistoryTable.jsx
import { STATE, fmtTime } from '../utils/helpers';

export default function HistoryTable({ history }) {
  const rows = [...(history || [])].reverse().slice(0, 25);

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <span style={styles.title}>Reading History</span>
        <span style={styles.sub}>{rows.length} most recent records · auto-refreshes every 5s</span>
      </div>

      {rows.length === 0 ? (
        <div style={styles.empty}>No history data yet.</div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={styles.table}>
            <thead>
              <tr>
                {['Time','State','Score','Vibration RMS','Avg Temp','Avg Current','Avg Acoustic'].map(h => (
                  <th key={h} style={styles.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((rec, i) => {
                const m   = rec.metrics || {};
                const st  = rec.machine_state || 'unknown';
                const cfg = STATE[st] || STATE.unknown;
                return (
                  <tr key={i} style={{ background: i % 2 === 0 ? 'var(--off-white)' : 'var(--card)' }}>
                    <td style={styles.tdMono}>{fmtTime(rec.timestamp)}</td>
                    <td style={styles.td}>
                      <span style={{
                        padding:'2px 10px',borderRadius:12,
                        background:cfg.bg,color:cfg.color,
                        border:`1px solid ${cfg.ring}`,
                        fontFamily:'var(--font-mono)',fontSize:11,fontWeight:600
                      }}>{cfg.label}</span>
                    </td>
                    <td style={{ ...styles.tdMono, color: cfg.color, fontWeight: 700 }}>{rec.health_score ?? '—'}</td>
                    <td style={styles.tdMono}>{m.vibration_rms   != null ? `${Number(m.vibration_rms).toFixed(2)} mm/s`  : '—'}</td>
                    <td style={styles.tdMono}>{m.avg_temperature  != null ? `${Number(m.avg_temperature).toFixed(1)} °C`  : '—'}</td>
                    <td style={styles.tdMono}>{m.avg_current      != null ? `${Number(m.avg_current).toFixed(2)} A`       : '—'}</td>
                    <td style={styles.tdMono}>{m.avg_acoustic     != null ? `${Number(m.avg_acoustic).toFixed(1)} dB`     : '—'}</td>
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
    display:     'flex',
    alignItems:  'baseline',
    gap:         12,
    marginBottom:14,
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
  },
  table: {
    width:          '100%',
    borderCollapse: 'collapse',
    fontSize:       13,
  },
  th: {
    padding:       '8px 12px',
    borderBottom:  '1px solid var(--border)',
    fontFamily:    'var(--font-mono)',
    fontSize:      10,
    color:         'var(--txt-muted)',
    textAlign:     'left',
    textTransform: 'uppercase',
    letterSpacing: '0.1em',
    whiteSpace:    'nowrap',
  },
  td: {
    padding:      '9px 12px',
    borderBottom: '1px solid var(--border)',
    verticalAlign:'middle',
  },
  tdMono: {
    padding:      '9px 12px',
    borderBottom: '1px solid var(--border)',
    fontFamily:   'var(--font-mono)',
    fontSize:     12,
    color:        'var(--txt-secondary)',
    whiteSpace:   'nowrap',
  },
  empty: {
    textAlign:  'center',
    padding:    '28px',
    fontFamily: 'var(--font-mono)',
    fontSize:   12,
    color:      'var(--txt-muted)',
  },
};
