// components/DemoPanel.jsx
// ════════════════════════════════════════════════════════
// PRESENTATION DEMO PANEL
// ════════════════════════════════════════════════════════
// Allows you to trigger a CRITICAL scenario during a live
// demo by publishing fault readings directly to AWS IoT Core
// via the Flask backend /api/demo/* endpoints.
//
// How it works:
//   1. You click "Simulate Critical Fault"
//   2. Frontend calls POST /api/demo/inject-fault
//   3. Flask publishes high-value fault readings to IoT Core
//   4. Fog node receives them, computes critical health score
//   5. SNS email is sent automatically
//   6. Dashboard updates within 30s (or click Refresh Now)
// ════════════════════════════════════════════════════════

import { useState } from 'react';

const SCENARIOS = [
  {
    id:    'vibration_spike',
    label: 'Vibration Spike',
    icon:  '〰',
    color: '#2563eb',
    desc:  'Injects high vibration (28 mm/s) — simulates bearing fault',
    severity: 'critical',
  },
  {
    id:    'overtemperature',
    label: 'Overtemperature',
    icon:  '🌡',
    color: '#ea580c',
    desc:  'Injects 118°C temperature — simulates cooling failure',
    severity: 'critical',
  },
  {
    id:    'multi_fault',
    label: 'Multi-Sensor Fault',
    icon:  '⚠',
    color: '#dc2626',
    desc:  'Injects faults on ALL 4 sensors — triggers maximum severity alert + SNS email',
    severity: 'critical',
  },
  {
    id:    'warning_only',
    label: 'Warning State',
    icon:  '⚡',
    color: '#d97706',
    desc:  'Injects moderate overload (25A) — triggers warning, no SNS',
    severity: 'warning',
  },
  {
    id:    'restore_normal',
    label: 'Restore to Normal',
    icon:  '✅',
    color: '#16a34a',
    desc:  'Sends normal readings — restores healthy machine state',
    severity: 'healthy',
  },
];

const SEV_STYLE = {
  critical: { bg: '#fef2f2', border: '#fecaca', badge: '#dc2626', badgeBg: '#fee2e2' },
  warning:  { bg: '#fffbeb', border: '#fde68a', badge: '#d97706', badgeBg: '#fef3c7' },
  healthy:  { bg: '#f0fdf4', border: '#bbf7d0', badge: '#16a34a', badgeBg: '#dcfce7' },
};

async function triggerScenario(scenarioId, setStatus) {
  setStatus({ loading: scenarioId, message: null, error: null });
  try {
    const res = await fetch('/api/demo/inject', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ scenario: scenarioId }),
    });
    const data = await res.json();
    if (res.ok) {
      setStatus({
        loading: null,
        message: data.message || 'Fault injected. Dashboard will update within 30s.',
        error:   null,
        scenario: scenarioId,
      });
    } else {
      setStatus({ loading: null, message: null, error: data.error || 'Injection failed' });
    }
  } catch (e) {
    setStatus({ loading: null, message: null, error: `Cannot reach Flask API: ${e.message}` });
  }
}

export default function DemoPanel({ onRefresh }) {
  const [status,   setStatus]   = useState({ loading: null, message: null, error: null });
  const [expanded, setExpanded] = useState(false);

  return (
    <div style={styles.wrap}>

      {/* Collapsed toggle */}
      <button style={styles.toggle} onClick={() => setExpanded(e => !e)}>
        <span style={styles.toggleIcon}>🎬</span>
        <span style={styles.toggleText}>Demo Controls — Simulate Critical Scenario</span>
        <span style={styles.toggleArr}>{expanded ? '▲' : '▼'}</span>
      </button>

      {expanded && (
        <div style={styles.panel}>

          {/* Intro */}
          <div style={styles.intro}>
            <div style={styles.introTitle}>Presentation Mode</div>
            <div style={styles.introText}>
              Click a scenario to inject sensor fault values directly into AWS IoT Core.
              The fog node will detect the anomaly, compute a new health score, and — if
              critical — send an SNS email alert automatically within 10 seconds.
              Click <strong>Refresh Now</strong> after injecting to see the updated dashboard.
            </div>
          </div>

          {/* Scenario buttons */}
          <div style={styles.grid}>
            {SCENARIOS.map(sc => {
              const sev   = SEV_STYLE[sc.severity];
              const isBusy= status.loading === sc.id;
              return (
                <div
                  key={sc.id}
                  style={{ ...styles.card, background: sev.bg, borderColor: sev.border }}
                >
                  <div style={styles.cardTop}>
                    <span style={styles.scIcon}>{sc.icon}</span>
                    <div style={styles.scInfo}>
                      <div style={styles.scLabel}>{sc.label}</div>
                      <span style={{ ...styles.scBadge, color: sev.badge, background: sev.badgeBg }}>
                        {sc.severity.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <div style={styles.scDesc}>{sc.desc}</div>
                  <button
                    style={{ ...styles.btn, background: sc.color, opacity: isBusy ? 0.7 : 1 }}
                    onClick={() => triggerScenario(sc.id, setStatus)}
                    disabled={!!status.loading}
                  >
                    {isBusy ? (
                      <span style={styles.spinner}/>
                    ) : (
                      <>Inject →</>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Status messages */}
          {status.message && (
            <div style={styles.successMsg}>
              <span>✅</span>
              <div>
                <strong>Injected successfully.</strong>
                <div style={{ marginTop: 4, fontSize: 13 }}>{status.message}</div>
                {status.scenario === 'multi_fault' && (
                  <div style={{ marginTop: 6, color: '#dc2626', fontWeight: 600, fontSize: 13 }}>
                    🚨 SNS email alert will be dispatched within ~10 seconds.
                    Check your subscribed email inbox.
                  </div>
                )}
                <button style={styles.refreshBtn} onClick={onRefresh}>
                  Refresh Dashboard Now
                </button>
              </div>
            </div>
          )}

          {status.error && (
            <div style={styles.errorMsg}>
              <span>❌</span>
              <div>
                <strong>Injection failed.</strong>
                <div style={{ marginTop: 4, fontSize: 13 }}>{status.error}</div>
                <div style={{ marginTop: 6, fontSize: 12, color: '#991b1b' }}>
                  Make sure Flask is running: <code style={styles.code}>python cloud/api/app.py</code>
                </div>
              </div>
            </div>
          )}

          {/* Step-by-step presentation guide */}
          <div style={styles.guide}>
            <div style={styles.guideTitle}>📋 Presentation Script</div>
            <ol style={styles.guideList}>
              <li>Start all terminals (sensors, fog node, Flask, React) — show live healthy dashboard</li>
              <li>Explain the 4 sensor waveforms and what each metric means</li>
              <li>Point out the Health Score ring (should be ~100, state: Healthy)</li>
              <li>Click <strong>"Multi-Sensor Fault"</strong> above → fog node detects critical</li>
              <li>Click <strong>"Refresh Dashboard Now"</strong> → show red Critical banner + score drop</li>
              <li>Open your email inbox — show the SNS alert email that arrived automatically</li>
              <li>Click <strong>"Restore to Normal"</strong> → health returns to 100</li>
            </ol>
          </div>

        </div>
      )}
    </div>
  );
}

const styles = {
  wrap:  { marginBottom: 20 },
  toggle: {
    width:         '100%',
    display:       'flex',
    alignItems:    'center',
    gap:           12,
    padding:       '14px 20px',
    background:    '#fff',
    border:        '1px solid #e0e7ff',
    borderRadius:  12,
    cursor:        'pointer',
    fontFamily:    'var(--font-display)',
    fontWeight:    700,
    fontSize:      14,
    color:         '#3730a3',
    textAlign:     'left',
    boxShadow:     'var(--shadow-sm)',
    transition:    'box-shadow .2s',
  },
  toggleIcon: { fontSize: 20 },
  toggleText: { flex: 1 },
  toggleArr:  { fontSize: 12, color: '#94a3b8' },

  panel: {
    background:   '#fff',
    border:       '1px solid #e0e7ff',
    borderTop:    'none',
    borderRadius: '0 0 12px 12px',
    padding:      '20px 20px 16px',
    boxShadow:    'var(--shadow-sm)',
  },
  intro: { marginBottom: 16 },
  introTitle: {
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    fontSize:   14,
    color:      'var(--txt-primary)',
    marginBottom: 6,
  },
  introText: {
    fontFamily: 'var(--font-body)',
    fontSize:   13,
    color:      'var(--txt-secondary)',
    lineHeight: 1.6,
  },
  grid: {
    display:             'grid',
    gridTemplateColumns: 'repeat(5, 1fr)',
    gap:                 12,
    marginBottom:        16,
  },
  card: {
    border:       '1px solid',
    borderRadius: 10,
    padding:      '14px 14px 12px',
    display:      'flex',
    flexDirection:'column',
    gap:          8,
  },
  cardTop:  { display: 'flex', alignItems: 'flex-start', gap: 8 },
  scIcon:   { fontSize: 20, flexShrink: 0 },
  scInfo:   { flex: 1 },
  scLabel:  { fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 12, color: 'var(--txt-primary)', marginBottom: 3 },
  scBadge:  { fontFamily: 'var(--font-mono)', fontSize: 9, fontWeight: 700, padding: '1px 7px', borderRadius: 10 },
  scDesc:   { fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--txt-secondary)', lineHeight: 1.5, flex: 1 },
  btn: {
    width:        '100%',
    padding:      '8px',
    borderRadius: 7,
    border:       'none',
    color:        '#fff',
    fontFamily:   'var(--font-display)',
    fontWeight:   700,
    fontSize:     12,
    cursor:       'pointer',
    display:      'flex',
    alignItems:   'center',
    justifyContent:'center',
    gap:          6,
    transition:   'opacity .2s',
  },
  spinner: {
    width:        14,
    height:       14,
    border:       '2px solid rgba(255,255,255,.4)',
    borderTop:    '2px solid #fff',
    borderRadius: '50%',
    animation:    'spin 1s linear infinite',
    display:      'inline-block',
  },
  successMsg: {
    display:      'flex',
    gap:          12,
    alignItems:   'flex-start',
    padding:      '14px 16px',
    background:   '#f0fdf4',
    border:       '1px solid #bbf7d0',
    borderRadius: 10,
    marginBottom: 14,
    fontSize:     14,
    color:        '#166534',
  },
  errorMsg: {
    display:      'flex',
    gap:          12,
    alignItems:   'flex-start',
    padding:      '14px 16px',
    background:   '#fef2f2',
    border:       '1px solid #fecaca',
    borderRadius: 10,
    marginBottom: 14,
    fontSize:     14,
    color:        '#991b1b',
  },
  refreshBtn: {
    marginTop:    10,
    padding:      '6px 16px',
    background:   '#2563eb',
    color:        '#fff',
    border:       'none',
    borderRadius: 7,
    fontFamily:   'var(--font-display)',
    fontWeight:   700,
    fontSize:     12,
    cursor:       'pointer',
  },
  code: {
    background:   '#fee2e2',
    padding:      '1px 6px',
    borderRadius: 4,
    fontFamily:   'var(--font-mono)',
    fontSize:     12,
  },
  guide: {
    background:   '#f8fafc',
    border:       '1px solid var(--border)',
    borderRadius: 10,
    padding:      '14px 16px',
  },
  guideTitle: {
    fontFamily:  'var(--font-display)',
    fontWeight:  700,
    fontSize:    13,
    marginBottom:8,
    color:       'var(--txt-primary)',
  },
  guideList: {
    paddingLeft: 20,
    display:     'flex',
    flexDirection:'column',
    gap:         6,
    fontFamily:  'var(--font-body)',
    fontSize:    13,
    color:       'var(--txt-secondary)',
    lineHeight:  1.5,
  },
};
