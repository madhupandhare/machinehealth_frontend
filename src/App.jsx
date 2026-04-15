// App.jsx — Clean main dashboard, no demo panel embedded
import { useMachineData }  from './hooks/useMachineData';
import Header              from './components/Header';
import CriticalBanner      from './components/CriticalBanner';
import HealthScoreCard     from './components/HealthScoreCard';
import MetricCards         from './components/MetricCards';
import WaveformPanel       from './components/WaveformPanel';
import ScoreTrend          from './components/ScoreTrend';
import AlertsPanel         from './components/AlertsPanel';
import HistoryTable        from './components/HistoryTable';

function Spinner() {
  return (
    <div style={{
      width:40, height:40, border:'3px solid var(--border)',
      borderTop:'3px solid var(--blue)', borderRadius:'50%',
      animation:'spin 1s linear infinite', margin:'0 auto 20px',
    }}/>
  );
}

function Screen({ icon, title, children }) {
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:380 }}>
      <div style={{
        background:'var(--card)', border:'1px solid var(--border)',
        borderRadius:18, padding:'44px 52px', textAlign:'center',
        boxShadow:'var(--shadow)', maxWidth:460,
      }}>
        {icon && <div style={{ fontSize:40, marginBottom:14 }}>{icon}</div>}
        <div style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:16, marginBottom:8 }}>
          {title}
        </div>
        <div style={{ fontFamily:'var(--font-body)', fontSize:14, color:'var(--txt-secondary)', lineHeight:1.7 }}>
          {children}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const {
    latest, history, alerts,
    loading, error,
    lastRefreshed, countdown, refresh,
  } = useMachineData();

  const state     = latest?.machine_state ?? 'unknown';
  const metrics   = latest?.metrics       ?? {};
  const anomalies = latest?.anomalies     ?? {};

  return (
    <div style={{ minHeight:'100vh', display:'flex', flexDirection:'column' }}>

      {/* Sticky header — contains the "Simulate Critical" button */}
      <Header
        state={state}
        countdown={countdown}
        onRefresh={refresh}
        lastRefreshed={lastRefreshed}
      />

      <main style={{ flex:1, padding:'24px 32px', maxWidth:1440, margin:'0 auto', width:'100%' }}>

        {/* Loading state */}
        {loading && !latest && (
          <Screen title="Connecting to AWS IoT Core">
            <Spinner/>
            Fetching live sensor data from DynamoDB.<br/>
            Auto-refreshes every 30 seconds.
          </Screen>
        )}

        {/* ECONNREFUSED / Flask not running */}
        {!loading && error && !latest && (
          <Screen icon="⚠️" title="Cannot reach Flask API">
            <div style={{ marginBottom:12, color:'#dc2626', fontFamily:'var(--font-mono)', fontSize:13 }}>
              {error}
            </div>
            <div style={{ textAlign:'left', background:'#f8fafc', border:'1px solid var(--border)', borderRadius:8, padding:'14px 16px', fontSize:13 }}>
              <strong>Fix — start Flask first, then React:</strong>
              <ol style={{ paddingLeft:18, marginTop:8, lineHeight:2.2 }}>
                <li>Open a terminal → <code style={{ background:'#e2e8f0', padding:'1px 6px', borderRadius:4, fontFamily:'var(--font-mono)', fontSize:12 }}>cd imhm-v2</code></li>
                <li>Run: <code style={{ background:'#e2e8f0', padding:'1px 6px', borderRadius:4, fontFamily:'var(--font-mono)', fontSize:12 }}>python cloud/api/app.py</code></li>
                <li>Wait for "Running on http://0.0.0.0:5000"</li>
                <li>Then start React: <code style={{ background:'#e2e8f0', padding:'1px 6px', borderRadius:4, fontFamily:'var(--font-mono)', fontSize:12 }}>npm start</code></li>
              </ol>
            </div>
          </Screen>
        )}

        {/* Flask running but no machine data yet */}
        {!loading && !error && !latest && (
          <Screen icon="⚙️" title="No Machine Data Yet">
            Flask is running but no machine data found in DynamoDB.<br/><br/>
            Start sensors and fog node:<br/>
            <code style={{ fontFamily:'var(--font-mono)', fontSize:12, background:'#f1f5f9', padding:'2px 8px', borderRadius:4 }}>
              python fog/fog_node.py
            </code>
          </Screen>
        )}

        {/* ── Main dashboard ─────────────────────────────── */}
        {latest && (
          <div className="fade-in">

            {/* Critical alert banner */}
            <CriticalBanner latest={latest} />

            {/* Health score + machine info */}
            <HealthScoreCard latest={latest} />

            {/* 4 sensor metric cards */}
            <MetricCards metrics={metrics} anomalies={anomalies} />

            {/* Live waveforms */}
            <WaveformPanel metrics={metrics} anomalies={anomalies} />

            {/* Health score over time */}
            <ScoreTrend history={history} />

            {/* Alert history with SNS column */}
            <AlertsPanel alerts={alerts} history={history} />

            {/* All readings history table */}
            <HistoryTable history={history} />

          </div>
        )}
      </main>

      <footer style={{
        borderTop:'1px solid var(--border)', padding:'14px 32px',
        display:'flex', justifyContent:'space-between',
        fontFamily:'var(--font-mono)', fontSize:11, color:'var(--txt-secondary)',
      }}>
        <span>Fog-Based Industrial Machine Health Monitoring System — MSc Project</span>
        <span style={{ color:'var(--txt-muted)' }}>AWS IoT Core · DynamoDB · SNS · 30s refresh</span>
      </footer>
    </div>
  );
}
