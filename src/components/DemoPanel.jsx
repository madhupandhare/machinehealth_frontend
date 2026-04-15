// components/DemoPanel.jsx
// ────────────────────────────────────────────────────────────────────
// PRESENTATION DEMO PANEL — always visible, no collapse
// Large, clear trigger buttons for live demonstration.
// Shows expected outcome BEFORE you click, and result AFTER.
// ────────────────────────────────────────────────────────────────────
import { useState, useEffect } from 'react';

// ── Scenario definitions ──────────────────────────────────────────────────────
const SCENARIOS = [
  {
    id:       'multi_fault',
    label:    'Simulate Critical',
    sublabel: 'All 4 Sensors Fault',
    icon:     '🚨',
    color:    '#dc2626',
    colorBg:  '#fef2f2',
    colorBd:  '#fecaca',
    severity: 'CRITICAL',
    sevColor: '#dc2626',
    sevBg:    '#fef2f2',
    expected: { score: '0–25', state: 'CRITICAL', sns: true },
    metrics:  { vibration: '26.0 mm/s', temperature: '112 °C', current: '33.0 A', acoustic: '96 dB' },
    desc:     'Injects fault readings on ALL 4 sensors simultaneously. Health score drops to 0. Fog node detects critical state and dispatches SNS email automatically.',
  },
  {
    id:       'vibration_spike',
    label:    'Vibration Spike',
    sublabel: 'Bearing Fault',
    icon:     '〰️',
    color:    '#2563eb',
    colorBg:  '#eff6ff',
    colorBd:  '#bfdbfe',
    severity: 'CRITICAL',
    sevColor: '#dc2626',
    sevBg:    '#fef2f2',
    expected: { score: '15–30', state: 'CRITICAL', sns: true },
    metrics:  { vibration: '29.0 mm/s', temperature: '74 °C', current: '17 A', acoustic: '66 dB' },
    desc:     'Injects high vibration (29 mm/s, threshold: 16). Simulates a bearing fault. Health score drops significantly.',
  },
  {
    id:       'overtemperature',
    label:    'Overtemperature',
    sublabel: 'Cooling Failure',
    icon:     '🌡️',
    color:    '#ea580c',
    colorBg:  '#fff7ed',
    colorBd:  '#fed7aa',
    severity: 'CRITICAL',
    sevColor: '#dc2626',
    sevBg:    '#fef2f2',
    expected: { score: '15–30', state: 'CRITICAL', sns: true },
    metrics:  { vibration: '7 mm/s', temperature: '115 °C', current: '17 A', acoustic: '66 dB' },
    desc:     'Injects 115 °C temperature reading (threshold: 100). Simulates cooling system failure.',
  },
  {
    id:       'warning_only',
    label:    'Warning State',
    sublabel: 'Moderate Overload',
    icon:     '⚠️',
    color:    '#d97706',
    colorBg:  '#fffbeb',
    colorBd:  '#fde68a',
    severity: 'WARNING',
    sevColor: '#d97706',
    sevBg:    '#fffbeb',
    expected: { score: '55–70', state: 'WARNING', sns: false },
    metrics:  { vibration: '11.5 mm/s', temperature: '90 °C', current: '24 A', acoustic: '80 dB' },
    desc:     'Injects readings above warning thresholds but below critical. No SNS email — only a dashboard warning.',
  },
  {
    id:       'restore_normal',
    label:    'Restore Normal',
    sublabel: 'Reset to Healthy',
    icon:     '✅',
    color:    '#16a34a',
    colorBg:  '#f0fdf4',
    colorBd:  '#bbf7d0',
    severity: 'HEALTHY',
    sevColor: '#16a34a',
    sevBg:    '#f0fdf4',
    expected: { score: '95–100', state: 'HEALTHY', sns: false },
    metrics:  { vibration: '6.5 mm/s', temperature: '72 °C', current: '16.5 A', acoustic: '63 dB' },
    desc:     'Sends normal sensor readings. Fog node computes healthy score. Dashboard returns to green.',
  },
];

// ── Injector ──────────────────────────────────────────────────────────────────
async function runInject(scenarioId) {
  const res  = await fetch('/api/demo/inject', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ scenario: scenarioId }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || data.detail || `HTTP ${res.status}`);
  return data;
}

// ── Subcomponents ─────────────────────────────────────────────────────────────
function MetricRow({ label, value, highlight }) {
  return (
    <div style={{ display:'flex', justifyContent:'space-between', padding:'4px 0',
      borderBottom:'1px solid #f1f5f9' }}>
      <span style={{ fontFamily:'var(--font-mono)', fontSize:11, color:'var(--txt-muted)' }}>{label}</span>
      <span style={{ fontFamily:'var(--font-mono)', fontSize:11, fontWeight:600,
        color: highlight ? '#dc2626' : 'var(--txt-primary)' }}>{value}</span>
    </div>
  );
}

function ScenarioCard({ sc, onTrigger, busy, result }) {
  const isBusy = busy === sc.id;
  const isDone = result?.scenario === sc.id && result?.ok;
  const isErr  = result?.scenario === sc.id && result?.error;

  return (
    <div style={{ background: sc.colorBg, border: `1.5px solid ${sc.colorBd}`,
      borderRadius: 14, padding: '18px', display:'flex', flexDirection:'column', gap:12,
      transition: 'box-shadow .2s',
      boxShadow: isBusy ? `0 0 0 3px ${sc.color}44` : 'var(--shadow-sm)',
    }}>

      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
        <div style={{ fontSize:28, lineHeight:1 }}>{sc.icon}</div>
        <div style={{ flex:1 }}>
          <div style={{ fontFamily:'var(--font-display)', fontWeight:800,
            fontSize:14, color:'var(--txt-primary)' }}>{sc.label}</div>
          <div style={{ fontFamily:'var(--font-mono)', fontSize:10,
            color:'var(--txt-muted)', marginTop:2 }}>{sc.sublabel}</div>
        </div>
        <span style={{ padding:'3px 10px', borderRadius:10, fontFamily:'var(--font-mono)',
          fontSize:10, fontWeight:700, color: sc.sevColor, background: sc.sevBg,
          border:`1px solid ${sc.colorBd}` }}>
          {sc.severity}
        </span>
      </div>

      {/* Description */}
      <div style={{ fontFamily:'var(--font-body)', fontSize:12, color:'var(--txt-secondary)',
        lineHeight:1.6 }}>
        {sc.desc}
      </div>

      {/* Expected metrics preview */}
      <div style={{ background:'rgba(255,255,255,0.7)', borderRadius:8,
        padding:'10px 12px', border:'1px solid rgba(0,0,0,0.06)' }}>
        <div style={{ fontFamily:'var(--font-mono)', fontSize:9, letterSpacing:'.12em',
          textTransform:'uppercase', color:'var(--txt-muted)', marginBottom:6 }}>
          Expected Injected Values
        </div>
        <MetricRow label="Vibration"   value={sc.metrics.vibration}   highlight={sc.metrics.vibration.includes('26')||sc.metrics.vibration.includes('29')}/>
        <MetricRow label="Temperature" value={sc.metrics.temperature}  highlight={parseInt(sc.metrics.temperature)>100}/>
        <MetricRow label="Current"     value={sc.metrics.current}      highlight={parseInt(sc.metrics.current)>28}/>
        <MetricRow label="Acoustic"    value={sc.metrics.acoustic}     highlight={parseInt(sc.metrics.acoustic)>90}/>
      </div>

      {/* Expected outcome */}
      <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
        <div style={{ flex:1, background:'rgba(255,255,255,0.8)', borderRadius:8,
          padding:'8px 10px', border:'1px solid rgba(0,0,0,0.06)', textAlign:'center' }}>
          <div style={{ fontFamily:'var(--font-mono)', fontSize:9, color:'var(--txt-muted)',
            textTransform:'uppercase', letterSpacing:'.1em', marginBottom:3 }}>Score</div>
          <div style={{ fontFamily:'var(--font-display)', fontWeight:800, fontSize:16,
            color: sc.sevColor }}>{sc.expected.score}</div>
        </div>
        <div style={{ flex:1, background:'rgba(255,255,255,0.8)', borderRadius:8,
          padding:'8px 10px', border:'1px solid rgba(0,0,0,0.06)', textAlign:'center' }}>
          <div style={{ fontFamily:'var(--font-mono)', fontSize:9, color:'var(--txt-muted)',
            textTransform:'uppercase', letterSpacing:'.1em', marginBottom:3 }}>State</div>
          <div style={{ fontFamily:'var(--font-display)', fontWeight:800, fontSize:13,
            color: sc.sevColor }}>{sc.expected.state}</div>
        </div>
        <div style={{ flex:1, background:'rgba(255,255,255,0.8)', borderRadius:8,
          padding:'8px 10px', border:'1px solid rgba(0,0,0,0.06)', textAlign:'center' }}>
          <div style={{ fontFamily:'var(--font-mono)', fontSize:9, color:'var(--txt-muted)',
            textTransform:'uppercase', letterSpacing:'.1em', marginBottom:3 }}>SNS Email</div>
          <div style={{ fontFamily:'var(--font-display)', fontWeight:800, fontSize:13,
            color: sc.expected.sns ? '#dc2626' : '#16a34a' }}>
            {sc.expected.sns ? '📧 YES' : 'No'}
          </div>
        </div>
      </div>

      {/* Trigger button */}
      <button
        onClick={() => !busy && onTrigger(sc.id)}
        disabled={!!busy}
        style={{ width:'100%', padding:'12px', borderRadius:9, border:'none',
          background: busy ? '#94a3b8' : sc.color,
          color:'#fff', cursor: busy ? 'not-allowed' : 'pointer',
          fontFamily:'var(--font-display)', fontWeight:800, fontSize:14,
          display:'flex', alignItems:'center', justifyContent:'center', gap:8,
          transition:'background .2s, transform .1s',
          transform: isBusy ? 'scale(0.98)' : 'scale(1)',
          boxShadow: busy ? 'none' : `0 4px 14px ${sc.color}55`,
        }}>
        {isBusy ? (
          <>
            <div style={{ width:16, height:16, border:'2.5px solid rgba(255,255,255,.4)',
              borderTop:'2.5px solid #fff', borderRadius:'50%',
              animation:'spin 0.8s linear infinite' }}/>
            Injecting...
          </>
        ) : (
          <>{sc.icon} Inject {sc.label}</>
        )}
      </button>

      {/* Result feedback */}
      {isDone && (
        <div style={{ background:'#f0fdf4', border:'1px solid #bbf7d0',
          borderRadius:8, padding:'10px 12px',
          fontFamily:'var(--font-body)', fontSize:12, color:'#166534' }}>
          <strong>✅ {result.published} messages sent to IoT Core.</strong>
          <div style={{ marginTop:4, color:'#15803d' }}>{result.message}</div>
          {result.sns_expected && (
            <div style={{ marginTop:6, fontWeight:700, color:'#dc2626' }}>
              🚨 SNS email alert dispatched — check your inbox!
            </div>
          )}
          <div style={{ marginTop:6, color:'#4ade80', fontSize:11 }}>
            Fog node will process in ~10s. Click "Refresh Now" in the header.
          </div>
        </div>
      )}

      {isErr && (
        <div style={{ background:'#fef2f2', border:'1px solid #fecaca',
          borderRadius:8, padding:'10px 12px',
          fontFamily:'var(--font-mono)', fontSize:12, color:'#991b1b' }}>
          <strong>❌ {result.error}</strong>
          {result.detail && <div style={{ marginTop:4, fontSize:11 }}>{result.detail}</div>}
          <div style={{ marginTop:6, fontSize:11 }}>
            Make sure Flask is running on port 5000.
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function DemoPanel({ onRefresh }) {
  const [busy,   setBusy]   = useState(null);   // scenarioId being processed
  const [result, setResult] = useState(null);   // last result
  const [iotOk,  setIotOk]  = useState(null);   // IoT connection status

  // Check IoT connection on mount
  useEffect(() => {
    fetch('/api/demo/status')
      .then(r => r.json())
      .then(d => setIotOk(d.iot_connected))
      .catch(() => setIotOk(null));
  }, []);

  const handleTrigger = async (scenarioId) => {
    setBusy(scenarioId);
    setResult(null);
    try {
      const data = await runInject(scenarioId);
      setResult({ ...data, scenario: scenarioId, ok: true });
      setIotOk(true);
    } catch (e) {
      setResult({ scenario: scenarioId, error: e.message, ok: false });
      setIotOk(false);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div style={styles.wrap}>

      {/* Panel header */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={styles.headerIcon}>🎬</div>
          <div>
            <div style={styles.headerTitle}>Demo Controls — Simulate Fault Scenarios</div>
            <div style={styles.headerSub}>
              Click any scenario to inject fault readings into AWS IoT Core.
              The fog node detects the anomaly within ~10 seconds and updates the dashboard.
              Critical scenarios send SNS email automatically.
            </div>
          </div>
        </div>

        <div style={styles.headerRight}>
          {/* IoT connection badge */}
          <div style={{ ...styles.iotBadge,
            background: iotOk === true ? '#f0fdf4' : iotOk === false ? '#fef2f2' : '#f8fafc',
            borderColor: iotOk === true ? '#bbf7d0' : iotOk === false ? '#fecaca' : '#e2e8f0',
            color: iotOk === true ? '#16a34a' : iotOk === false ? '#dc2626' : '#64748b',
          }}>
            <div style={{ width:8, height:8, borderRadius:'50%',
              background: iotOk === true ? '#16a34a' : iotOk === false ? '#dc2626' : '#94a3b8',
              animation: iotOk === true ? 'blink 2s ease-in-out infinite' : 'none',
            }}/>
            {iotOk === true ? 'IoT Core Connected' : iotOk === false ? 'IoT Core Disconnected' : 'Checking IoT...'}
          </div>

          {/* Refresh button */}
          <button style={styles.refreshBtn} onClick={onRefresh}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <polyline points="23 4 23 10 17 10"/>
              <path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/>
            </svg>
            Refresh Dashboard
          </button>
        </div>
      </div>

      {/* How it works */}
      <div style={styles.howItWorks}>
        <div style={styles.step}><div style={styles.stepNum}>1</div><div style={styles.stepTxt}>Click a scenario button below</div></div>
        <div style={styles.arrow}>→</div>
        <div style={styles.step}><div style={styles.stepNum}>2</div><div style={styles.stepTxt}>Fault readings sent to IoT Core</div></div>
        <div style={styles.arrow}>→</div>
        <div style={styles.step}><div style={styles.stepNum}>3</div><div style={styles.stepTxt}>Fog node detects anomaly (~10s)</div></div>
        <div style={styles.arrow}>→</div>
        <div style={styles.step}><div style={styles.stepNum}>4</div><div style={styles.stepTxt}>Click "Refresh Dashboard"</div></div>
        <div style={styles.arrow}>→</div>
        <div style={styles.step}><div style={styles.stepNum}>5</div>
          <div style={styles.stepTxt}>
            <span style={{ color:'#dc2626', fontWeight:700 }}>🚨 Critical: check email inbox for SNS alert</span>
          </div>
        </div>
      </div>

      {/* Scenario cards grid */}
      <div style={styles.grid}>
        {SCENARIOS.map(sc => (
          <ScenarioCard
            key={sc.id}
            sc={sc}
            busy={busy}
            result={result}
            onTrigger={handleTrigger}
          />
        ))}
      </div>

    </div>
  );
}

const styles = {
  wrap: {
    background:   '#fff',
    border:       '1.5px solid #e0e7ff',
    borderRadius: 16,
    padding:      '22px 24px',
    marginBottom: 24,
    boxShadow:    '0 4px 20px rgba(37,99,235,0.08)',
  },
  header: {
    display:        'flex',
    alignItems:     'flex-start',
    justifyContent: 'space-between',
    gap:            16,
    marginBottom:   18,
    flexWrap:       'wrap',
  },
  headerLeft: { display:'flex', gap:14, flex:1 },
  headerIcon: { fontSize:32, lineHeight:1, flexShrink:0 },
  headerTitle: {
    fontFamily:  'var(--font-display)',
    fontWeight:  800,
    fontSize:    16,
    color:       'var(--txt-primary)',
    marginBottom:4,
  },
  headerSub: {
    fontFamily: 'var(--font-body)',
    fontSize:   13,
    color:      'var(--txt-secondary)',
    lineHeight: 1.5,
    maxWidth:   640,
  },
  headerRight: { display:'flex', alignItems:'center', gap:12, flexShrink:0 },
  iotBadge: {
    display:      'flex',
    alignItems:   'center',
    gap:          7,
    padding:      '6px 14px',
    borderRadius: 20,
    border:       '1px solid',
    fontFamily:   'var(--font-mono)',
    fontSize:     12,
    fontWeight:   600,
    whiteSpace:   'nowrap',
  },
  refreshBtn: {
    display:      'flex',
    alignItems:   'center',
    gap:          6,
    padding:      '8px 16px',
    background:   '#2563eb',
    color:        '#fff',
    border:       'none',
    borderRadius: 8,
    fontFamily:   'var(--font-display)',
    fontWeight:   700,
    fontSize:     13,
    cursor:       'pointer',
    whiteSpace:   'nowrap',
    boxShadow:    '0 2px 8px rgba(37,99,235,.3)',
  },
  howItWorks: {
    display:      'flex',
    alignItems:   'center',
    gap:          10,
    background:   '#f8fafc',
    borderRadius: 10,
    padding:      '12px 16px',
    marginBottom: 20,
    flexWrap:     'wrap',
  },
  step: { display:'flex', alignItems:'center', gap:8 },
  stepNum: {
    width:        22, height:22,
    background:   '#2563eb', color:'#fff',
    borderRadius: '50%', display:'flex',
    alignItems:   'center', justifyContent:'center',
    fontFamily:   'var(--font-display)', fontWeight:800, fontSize:11,
    flexShrink:   0,
  },
  stepTxt: { fontFamily:'var(--font-body)', fontSize:12, color:'var(--txt-secondary)' },
  arrow: { color:'var(--txt-muted)', fontWeight:700, fontSize:14 },
  grid: {
    display:             'grid',
    gridTemplateColumns: 'repeat(5, 1fr)',
    gap:                 14,
  },
};
