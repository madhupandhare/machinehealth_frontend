// hooks/useWaveform.js
// Generates continuously animating sinusoidal waveform data
// anchored to real metric values from the API.

import { useState, useEffect, useRef } from 'react';
import { SENSOR_CFG, buildWave } from '../utils/helpers';

const TICK_MS   = 280;   // animation frame rate
const BUF_SIZE  = 80;    // number of waveform points

export function useWaveform(metrics, anomalies) {
  const phaseRef = useRef({ vibration: 0, temperature: 0.8, current: 2.1, acoustic: 4.3 });
  const [waves, setWaves] = useState(() => {
    const init = {};
    for (const s of Object.keys(SENSOR_CFG)) init[s] = Array(BUF_SIZE).fill(0);
    return init;
  });

  useEffect(() => {
    const id = setInterval(() => {
      setWaves(prev => {
        const next = { ...prev };
        for (const [sensor, cfg] of Object.entries(SENSOR_CFG)) {
          const base   = metrics?.[cfg.metricKey] ?? 0;
          const isAnom = anomalies?.[cfg.anomalyKey] || false;
          const speed  = isAnom ? 0.28 : 0.13;
          phaseRef.current[sensor] = (phaseRef.current[sensor] + speed) % (Math.PI * 2);

          const wave = buildWave(base, cfg.warn, cfg.crit, BUF_SIZE, phaseRef.current[sensor]);
          // Shift buffer: drop first, append new last value
          const shifted = [...prev[sensor].slice(1), wave[wave.length - 1]];
          next[sensor] = shifted;
        }
        return next;
      });
    }, TICK_MS);
    return () => clearInterval(id);
  }, [metrics, anomalies]);

  return waves;
}
