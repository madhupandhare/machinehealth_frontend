// components/ScoreTrend.jsx
// Health score over time line chart with colour-coded dots.

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer, Dot,
} from 'recharts';
import { STATE } from '../utils/helpers';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const d   = payload[0].payload;
  const cfg = STATE[d.state] || STATE.unknown;
  return (
    <div className="custom-tooltip">
      <div className="label">{d.ts}</div>
      <div className="value" style={{ color: cfg.color }}>
        Score: {d.score} — {cfg.label}
      </div>
    </div>
  );
}

function ColorDot(props) {
  const { cx, cy, payload } = props;
  const cfg = STATE[payload?.state] || STATE.unknown;
  return <Dot cx={cx} cy={cy} r={4} fill={cfg.color} stroke="white" strokeWidth={1.5}/>;
}

export default function ScoreTrend({ history }) {
  if (!history?.length) return null;

  const data = history.map(r => ({
    ts:    (r.timestamp || '').slice(11, 19),
    score: r.health_score ?? 0,
    state: r.machine_state ?? 'unknown',
  }));

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <span style={styles.title}>Health Score Trend</span>
        <span style={styles.sub}>{data.length} readings</span>
      </div>

      <div style={{ width: '100%', height: 160 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, left: -20, bottom: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false}/>
            <XAxis
              dataKey="ts"
              tick={{ fontSize: 10, fontFamily: 'var(--font-mono)', fill: 'var(--txt-muted)' }}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fontSize: 10, fontFamily: 'var(--font-mono)', fill: 'var(--txt-muted)' }}
              tickLine={false}
              tickCount={6}
            />
            {/* State zone lines */}
            <ReferenceLine y={75} stroke="#16a34a" strokeDasharray="4 4" strokeOpacity={.5} label={{ value: 'Healthy', fill: '#16a34a', fontSize: 9, fontFamily: 'var(--font-mono)', position: 'right' }}/>
            <ReferenceLine y={40} stroke="#d97706" strokeDasharray="4 4" strokeOpacity={.5} label={{ value: 'Critical', fill: '#d97706', fontSize: 9, fontFamily: 'var(--font-mono)', position: 'right' }}/>
            <Tooltip content={<CustomTooltip/>}/>
            <Line
              type="monotone"
              dataKey="score"
              stroke="#2563eb"
              strokeWidth={2}
              dot={<ColorDot/>}
              activeDot={{ r: 6 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

const styles = {
  card: {
    background:   'var(--card)',
    border:       '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding:      '20px 20px 14px',
    boxShadow:    'var(--shadow-sm)',
    marginBottom: 20,
  },
  header: {
    display:     'flex',
    alignItems:  'baseline',
    gap:         12,
    marginBottom:12,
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
};
