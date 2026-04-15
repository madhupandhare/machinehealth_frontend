// components/Header.jsx
// Clean header with one "Simulate Critical" button that forces all sensors critical
// and triggers SNS email automatically via the fog node.

import { useState, useEffect } from 'react';

async function injectCritical() {
  const res = await fetch('/api/demo/inject', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ scenario: 'multi_fault' }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

async function restoreNormal() {
  const res = await fetch('/api/demo/inject', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ scenario: 'restore_normal' }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export default function Header({ state, countdown, onRefresh, lastRefreshed }) {
  const [time,        setTime]        = useState(new Date());
  const [simStatus,   setSimStatus]   = useState('idle');  // idle | loading | done | error | restoring
  const [simMsg,      setSimMsg]      = useState('');

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Auto-clear success/error message after 8 seconds
  useEffect(() => {
    if (simStatus === 'done' || simStatus === 'error') {
      const t = setTimeout(() => { setSimStatus('idle'); setSimMsg(''); }, 8000);
      return () => clearTimeout(t);
    }
  }, [simStatus]);

  const dotColor = state === 'critical' ? '#dc2626'
                 : state === 'warning'  ? '#d97706'
                 : '#16a34a';

  const lastTs = lastRefreshed
    ? lastRefreshed.toLocaleTimeString('en-GB', { hour12: false })
    : '—';

  const handleSimulateCritical = async () => {
    setSimStatus('loading');
    setSimMsg('');
    try {
      const data = await injectCritical();
      setSimStatus('done');
      setSimMsg(`${data.published} fault readings sent — fog node processing. SNS email dispatched to subscribers.`);
      // Auto-refresh after 12 seconds so the updated state is visible
      setTimeout(onRefresh, 12000);
    } catch (e) {
      setSimStatus('error');
      setSimMsg(e.message);
    }
  };

  const handleRestoreNormal = async () => {
    setSimStatus('restoring');
    setSimMsg('');
    try {
      await restoreNormal();
      setSimStatus('idle');
      setSimMsg('');
      setTimeout(onRefresh, 12000);
    } catch (e) {
      setSimStatus('error');
      setSimMsg(e.message);
    }
  };

  const isBusy = simStatus === 'loading' || simStatus === 'restoring';

  return (
    <>
      {/* ── Main header bar ─────────────────────────────── */}
      <header style={S.header}>

        {/* Left — logo */}
        <div style={S.left}>
          <div style={S.iconBox}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
              stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
            </svg>
          </div>
          <div>
            <div style={S.title}>Machine Health Monitor</div>
            <div style={S.sub}>Fog-Based Industrial IoT — AWS IoT Core</div>
          </div>
        </div>

        {/* Right — controls */}
        <div style={S.right}>

          {/* Refresh info */}
          <div style={S.refreshInfo}>
            <div style={S.lastFetch}>Updated: {lastTs}</div>
            <div style={S.nextFetch}>Next in {countdown}s</div>
          </div>

          {/* Refresh button */}
          <button style={S.refreshBtn} onClick={onRefresh} disabled={isBusy}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <polyline points="23 4 23 10 17 10"/>
              <path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/>
            </svg>
            Refresh
          </button>

          {/* ── SIMULATE CRITICAL BUTTON ── */}
          {state !== 'critical' ? (
            <button
              style={{
                ...S.critBtn,
                opacity:  isBusy ? 0.7 : 1,
                cursor:   isBusy ? 'not-allowed' : 'pointer',
              }}
              onClick={handleSimulateCritical}
              disabled={isBusy}
              title="Inject critical fault readings into all 4 sensors and send SNS email alert"
            >
              {simStatus === 'loading' ? (
                <><div style={S.spinner}/> Injecting...</>
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                    <line x1="12" y1="9" x2="12" y2="13"/>
                    <line x1="12" y1="17" x2="12.01" y2="17"/>
                  </svg>
                  Simulate Critical
                </>
              )}
            </button>
          ) : (
            /* When already critical — show restore button */
            <button
              style={{
                ...S.restoreBtn,
                opacity: simStatus === 'restoring' ? 0.7 : 1,
                cursor:  simStatus === 'restoring' ? 'not-allowed' : 'pointer',
              }}
              onClick={handleRestoreNormal}
              disabled={isBusy}
              title="Restore normal sensor readings"
            >
              {simStatus === 'restoring' ? (
                <><div style={{ ...S.spinner, borderTopColor: '#16a34a' }}/> Restoring...</>
              ) : (
                <>✓ Restore Normal</>
              )}
            </button>
          )}

          {/* Live badge */}
          <div style={S.liveBadge}>
            <div style={{ ...S.liveDot, background: dotColor }}/>
            <span style={{ color: dotColor, fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 500 }}>
              LIVE
            </span>
          </div>

          {/* Clock */}
          <div style={S.clock}>
            {time.toLocaleTimeString('en-GB', { hour12: false })}
          </div>
        </div>
      </header>

      {/* ── Status bar below header ────────────────────── */}
      {(simStatus === 'done' || simStatus === 'error') && (
        <div style={{
          ...S.statusBar,
          background: simStatus === 'done' ? '#f0fdf4' : '#fef2f2',
          borderColor: simStatus === 'done' ? '#bbf7d0' : '#fecaca',
        }}>
          <span style={{ fontSize: 14 }}>{simStatus === 'done' ? '✅' : '❌'}</span>
          <span style={{
            fontFamily: 'var(--font-body)',
            fontSize: 13,
            color: simStatus === 'done' ? '#166534' : '#991b1b',
            flex: 1,
          }}>
            {simStatus === 'done'
              ? <><strong>Critical scenario triggered.</strong> {simMsg}</>
              : <><strong>Error:</strong> {simMsg} — Make sure Flask (python cloud/api/app.py) is running.</>
            }
          </span>
          {simStatus === 'done' && (
            <span style={{ fontFamily:'var(--font-mono)', fontSize:11, color:'#16a34a' }}>
              Dashboard auto-refreshes in ~12s
            </span>
          )}
        </div>
      )}
    </>
  );
}

const S = {
  header: {
    position:       'sticky',
    top:            0,
    zIndex:         100,
    background:     'rgba(255,255,255,0.97)',
    backdropFilter: 'blur(12px)',
    borderBottom:   '1px solid var(--border)',
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'space-between',
    padding:        '0 28px',
    height:         64,
    boxShadow:      'var(--shadow-sm)',
  },
  left: { display:'flex', alignItems:'center', gap:14 },
  iconBox: {
    width:42, height:42, background:'var(--blue-light)',
    borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0,
  },
  title: { fontFamily:'var(--font-display)', fontWeight:700, fontSize:16, letterSpacing:'0.02em', color:'var(--txt-primary)' },
  sub:   { fontFamily:'var(--font-mono)', fontSize:11, color:'var(--txt-muted)', marginTop:1 },
  right: { display:'flex', alignItems:'center', gap:12, flexShrink:0 },
  refreshInfo: { textAlign:'right', display:'flex', flexDirection:'column', gap:1 },
  lastFetch:   { fontFamily:'var(--font-mono)', fontSize:10, color:'var(--txt-muted)' },
  nextFetch:   { fontFamily:'var(--font-mono)', fontSize:10, color:'#2563eb', fontWeight:500 },

  refreshBtn: {
    display:'flex', alignItems:'center', gap:5,
    padding:'7px 13px',
    background:'var(--blue-light)', border:'1px solid var(--blue-mid)',
    borderRadius:8, color:'#2563eb',
    fontFamily:'var(--font-display)', fontWeight:700, fontSize:12,
    cursor:'pointer',
  },

  // The main "Simulate Critical" button — red, prominent
  critBtn: {
    display:'flex', alignItems:'center', gap:7,
    padding:'9px 18px',
    background:'#dc2626', border:'none',
    borderRadius:9, color:'#fff',
    fontFamily:'var(--font-display)', fontWeight:800, fontSize:13,
    boxShadow:'0 3px 12px rgba(220,38,38,0.35)',
    transition:'opacity .2s, box-shadow .2s',
    letterSpacing:'0.01em',
  },

  // Restore to normal button
  restoreBtn: {
    display:'flex', alignItems:'center', gap:7,
    padding:'9px 18px',
    background:'#16a34a', border:'none',
    borderRadius:9, color:'#fff',
    fontFamily:'var(--font-display)', fontWeight:800, fontSize:13,
    boxShadow:'0 3px 12px rgba(22,163,74,0.35)',
    transition:'opacity .2s',
  },

  spinner: {
    width:13, height:13, display:'inline-block',
    border:'2px solid rgba(255,255,255,.35)',
    borderTop:'2px solid #fff',
    borderRadius:'50%',
    animation:'spin 0.7s linear infinite',
  },

  liveBadge: {
    display:'flex', alignItems:'center', gap:6,
    background:'var(--off-white)', border:'1px solid var(--border)',
    borderRadius:20, padding:'5px 12px',
  },
  liveDot: { width:8, height:8, borderRadius:'50%', animation:'blink 1.8s ease-in-out infinite' },
  clock:   { fontFamily:'var(--font-mono)', fontSize:13, color:'var(--txt-secondary)', fontWeight:500 },

  statusBar: {
    position:   'sticky',
    top:        64,
    zIndex:     99,
    display:    'flex',
    alignItems: 'center',
    gap:        12,
    padding:    '10px 28px',
    border:     '1px solid',
    borderLeft: 'none',
    borderRight:'none',
  },
};
