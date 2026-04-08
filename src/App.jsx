// App.jsx — Main dashboard application
import { useMachineData } from './hooks/useMachineData';
import Header            from './components/Header';
import CriticalBanner    from './components/CriticalBanner';
import HealthScoreCard   from './components/HealthScoreCard';
import MetricCards       from './components/MetricCards';
import WaveformPanel     from './components/WaveformPanel';
import ScoreTrend        from './components/ScoreTrend';
import AlertsPanel       from './components/AlertsPanel';
import HistoryTable      from './components/HistoryTable';

function LoadingScreen() {
  return (
    <div style={styles.loadWrap}>
      <div style={styles.loadCard}>
        <div style={styles.spinner}/>
        <div style={styles.loadTitle}>Connecting to AWS IoT Core</div>
        <div style={styles.loadSub}>
          Fetching live sensor data from DynamoDB...<br/>
          Auto-refreshes every 5 seconds.
        </div>
      </div>
    </div>
  );
}

function ErrorScreen({ message }) {
  return (
    <div style={styles.loadWrap}>
      <div style={styles.loadCard}>
        <div style={{ fontSize: 40, marginBottom: 16 }}>⚠️</div>
        <div style={styles.loadTitle}>Cannot connect to backend</div>
        <div style={styles.loadSub}>
          Make sure <code style={styles.code}>python cloud/api/app.py</code> is running.<br/>
          Error: {message}
        </div>
      </div>
    </div>
  );
}

function NoDataScreen() {
  return (
    <div style={styles.loadWrap}>
      <div style={styles.loadCard}>
        <div style={{ fontSize: 40, marginBottom: 16 }}>⚙️</div>
        <div style={styles.loadTitle}>No Machine Data Yet</div>
        <div style={styles.loadSub}>
          Start the sensors and fog node to begin streaming data.<br/>
          <br/>
          <code style={styles.code}>python fog/fog_node.py</code><br/>
          <code style={styles.code}>python sensors/vibration_sensor.py</code>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const { latest, history, alerts, loading, error } = useMachineData();

  const state    = latest?.machine_state ?? 'unknown';
  const metrics  = latest?.metrics ?? {};
  const anomalies= latest?.anomalies ?? {};

  return (
    <div style={styles.app}>
      <Header state={state} />

      <main style={styles.main}>

        {/* Loading */}
        {loading && !latest && <LoadingScreen />}

        {/* Error */}
        {!loading && error && !latest && <ErrorScreen message={error} />}

        {/* No data */}
        {!loading && !error && !latest && <NoDataScreen />}

        {/* Dashboard */}
        {latest && (
          <div className="fade-in">

            {/* Critical alert banner */}
            <CriticalBanner latest={latest} />

            {/* Health score + machine info */}
            <HealthScoreCard latest={latest} />

            {/* 4 sensor metric cards */}
            <MetricCards metrics={metrics} anomalies={anomalies} />

            {/* Sinusoidal waveforms */}
            <WaveformPanel metrics={metrics} anomalies={anomalies} />

            {/* Health score trend over time */}
            <ScoreTrend history={history} />

            {/* Alert history with SNS status */}
            <AlertsPanel alerts={alerts} history={history} />

            {/* Full reading history table */}
            <HistoryTable history={history} />

          </div>
        )}
      </main>

      {/* Footer */}
      <footer style={styles.footer}>
        <span>Fog-Based Industrial Machine Health Monitoring System</span>
        <span style={{ color: 'var(--txt-muted)' }}>MSc Project · AWS IoT Core · Auto-refresh 5s</span>
      </footer>
    </div>
  );
}

const styles = {
  app: {
    minHeight:     '100vh',
    display:       'flex',
    flexDirection: 'column',
  },
  main: {
    flex:    1,
    padding: '24px 32px',
    maxWidth: 1440,
    margin:  '0 auto',
    width:   '100%',
  },
  footer: {
    borderTop:      '1px solid var(--border)',
    padding:        '14px 32px',
    display:        'flex',
    justifyContent: 'space-between',
    fontFamily:     'var(--font-mono)',
    fontSize:       11,
    color:          'var(--txt-secondary)',
  },
  loadWrap: {
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'center',
    minHeight:      400,
  },
  loadCard: {
    background:   'var(--card)',
    border:       '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
    padding:      '48px 56px',
    textAlign:    'center',
    boxShadow:    'var(--shadow)',
    maxWidth:     440,
  },
  spinner: {
    width:        40,
    height:       40,
    border:       '3px solid var(--border)',
    borderTop:    '3px solid var(--blue)',
    borderRadius: '50%',
    animation:    'spin 1s linear infinite',
    margin:       '0 auto 20px',
  },
  loadTitle: {
    fontFamily:  'var(--font-display)',
    fontWeight:  700,
    fontSize:    16,
    color:       'var(--txt-primary)',
    marginBottom:8,
  },
  loadSub: {
    fontFamily:  'var(--font-body)',
    fontSize:    14,
    color:       'var(--txt-secondary)',
    lineHeight:  1.7,
  },
  code: {
    background:   'var(--off-white)',
    border:       '1px solid var(--border)',
    borderRadius: 4,
    padding:      '2px 8px',
    fontFamily:   'var(--font-mono)',
    fontSize:     12,
    color:        'var(--blue)',
  },
};
