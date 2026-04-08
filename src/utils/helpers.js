// utils/helpers.js

export const MACHINE_ID = 'machine_01';

export const SENSOR_CFG = {
  vibration:   { label: 'Vibration',   unit: 'mm/s', color: '#2563eb', warn: 10,  crit: 16,  max: 40,  metricKey: 'vibration_rms',   anomalyKey: 'vibration_alert'   },
  temperature: { label: 'Temperature', unit: '°C',   color: '#ea580c', warn: 88,  crit: 100, max: 140, metricKey: 'avg_temperature', anomalyKey: 'temperature_alert' },
  current:     { label: 'Current',     unit: 'A',    color: '#16a34a', warn: 22,  crit: 28,  max: 45,  metricKey: 'avg_current',     anomalyKey: 'overload_alert'    },
  acoustic:    { label: 'Acoustic',    unit: 'dB',   color: '#7c3aed', warn: 78,  crit: 90,  max: 120, metricKey: 'avg_acoustic',    anomalyKey: 'acoustic_alert'    },
};

export const STATE = {
  healthy:  { label: 'Healthy',  color: '#16a34a', bg: '#f0fdf4', ring: '#bbf7d0', dot: '#22c55e' },
  warning:  { label: 'Warning',  color: '#d97706', bg: '#fffbeb', ring: '#fde68a', dot: '#f59e0b' },
  critical: { label: 'Critical', color: '#dc2626', bg: '#fef2f2', ring: '#fecaca', dot: '#ef4444' },
  unknown:  { label: 'Unknown',  color: '#64748b', bg: '#f8fafc', ring: '#e2e8f0', dot: '#94a3b8' },
};

export function fmtTime(iso) {
  if (!iso) return '—';
  return iso.replace('T', ' ').replace('Z', '').slice(0, 19);
}

export function fmtVal(v, decimals = 2) {
  if (v == null) return '—';
  return Number(v).toFixed(decimals);
}

export function pct(value, max) {
  if (value == null) return 0;
  return Math.min(100, Math.max(0, (value / max) * 100));
}

/** Generate a smooth sinusoidal waveform array of `n` points
 *  centred on `base`, with amplitude proportional to warn proximity */
export function buildWave(base, warn, crit, n = 80, phaseOffset = 0) {
  if (!base || base === 0) return Array(n).fill(0);
  const ratio = Math.min(1.3, base / crit);
  const amp1  = base * (0.09 + ratio * 0.13);
  const amp2  = amp1 * 0.3;
  const amp3  = amp1 * 0.1;
  return Array.from({ length: n }, (_, i) => {
    const ph = (i / n) * Math.PI * 6 + phaseOffset;
    const noise = (Math.random() - 0.5) * base * 0.025;
    return Math.max(0, parseFloat(
      (base + Math.sin(ph) * amp1 + Math.sin(ph * 2.1 + 1.1) * amp2 + Math.sin(ph * 0.6) * amp3 + noise).toFixed(3)
    ));
  });
}
