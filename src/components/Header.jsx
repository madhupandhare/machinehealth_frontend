// components/Header.jsx
import { useState, useEffect } from 'react';

export default function Header({ state, countdown, onRefresh, lastRefreshed }) {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const dotColor = state === 'critical' ? '#dc2626' : state === 'warning' ? '#d97706' : '#16a34a';
  const lastTs = lastRefreshed
    ? lastRefreshed.toLocaleTimeString('en-GB', { hour12: false })
    : '—';

  return (
    <header style={styles.header}>
      <div style={styles.left}>
        <div style={styles.iconBox}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
            stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
          </svg>
        </div>
        <div>
          <div style={styles.title}>Machine Health Monitor</div>
          <div style={styles.sub}>Fog-Based Industrial IoT — AWS IoT Core</div>
        </div>
      </div>

      <div style={styles.right}>
        {/* Last refreshed + countdown */}
        <div style={styles.refreshInfo}>
          <div style={styles.lastFetch}>Updated: {lastTs}</div>
          <div style={styles.nextFetch}>Next refresh in {countdown}s</div>
        </div>

        {/* Manual refresh button */}
        <button style={styles.refreshBtn} onClick={onRefresh} title="Refresh data now">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <polyline points="23 4 23 10 17 10"/>
            <path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/>
          </svg>
          Refresh Now
        </button>

        {/* Live badge */}
        <div style={styles.liveBadge}>
          <div style={{ ...styles.liveDot, background: dotColor }} />
          <span style={{ color: dotColor, fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 500 }}>
            LIVE
          </span>
        </div>

        {/* Clock */}
        <div style={styles.clock}>
          {time.toLocaleTimeString('en-GB', { hour12: false })}
        </div>
      </div>
    </header>
  );
}

const styles = {
  header: {
    position: 'sticky', top: 0, zIndex: 100,
    background: 'rgba(255,255,255,0.97)',
    backdropFilter: 'blur(12px)',
    borderBottom: '1px solid var(--border)',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '0 32px', height: 64,
    boxShadow: 'var(--shadow-sm)',
  },
  left: { display: 'flex', alignItems: 'center', gap: 14 },
  iconBox: {
    width: 42, height: 42, background: 'var(--blue-light)',
    borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  title: { fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, letterSpacing: '0.02em' },
  sub:   { fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--txt-muted)', marginTop: 1 },
  right: { display: 'flex', alignItems: 'center', gap: 16 },
  refreshInfo: { textAlign: 'right' },
  lastFetch: { fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--txt-muted)' },
  nextFetch: { fontFamily: 'var(--font-mono)', fontSize: 10, color: '#2563eb', fontWeight: 500 },
  refreshBtn: {
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '6px 14px',
    background: 'var(--blue-light)', border: '1px solid var(--blue-mid)',
    borderRadius: 8, color: '#2563eb',
    fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 12,
    cursor: 'pointer', transition: 'background .2s',
  },
  liveBadge: {
    display: 'flex', alignItems: 'center', gap: 7,
    background: 'var(--off-white)', border: '1px solid var(--border)',
    borderRadius: 20, padding: '5px 14px',
  },
  liveDot: { width: 8, height: 8, borderRadius: '50%', animation: 'blink 1.8s ease-in-out infinite' },
  clock:  { fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--txt-secondary)', fontWeight: 500 },
};
