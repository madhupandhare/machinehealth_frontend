// hooks/useMachineData.js
// Polls DynamoDB via Flask API.
// POLL_MS = 30000 (30 seconds) as requested.
// First fetch is immediate on mount.

import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../utils/api';
import { MACHINE_ID } from '../utils/helpers';

const POLL_MS = 150000; // 150 seconds (2.5 minutes)

export function useMachineData() {
  const [latest,        setLatest]        = useState(null);
  const [history,       setHistory]       = useState([]);
  const [alerts,        setAlerts]        = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState(null);
  const [lastRefreshed, setLastRefreshed] = useState(null);
  const [countdown,     setCountdown]     = useState(POLL_MS / 1000);
  const timerRef     = useRef(null);
  const countdownRef = useRef(null);

  const fetchData = useCallback(async () => {
    try {
      const [lat, hist, alts] = await Promise.all([
        api.getLatest(MACHINE_ID),
        api.getHistory(MACHINE_ID, 60),
        api.getAlerts(30),
      ]);

      if (lat && !lat.error) {
        setLatest(lat);
        setHistory(hist || []);
        setAlerts(alts  || []);
        setError(null);
        setLastRefreshed(new Date());
        setCountdown(POLL_MS / 1000);
      } else if (lat?.error) {
        setError(`No data: ${lat.error}`);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Manual refresh trigger (for the "Refresh Now" button)
  const refresh = useCallback(() => {
    setCountdown(POLL_MS / 1000);
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    // Immediate first fetch
    fetchData();

    // Poll every 150s
    timerRef.current = setInterval(fetchData, POLL_MS);

    // Countdown display every 1s
    countdownRef.current = setInterval(() => {
      setCountdown(c => (c <= 1 ? POLL_MS / 1000 : c - 1));
    }, 1000);

    return () => {
      clearInterval(timerRef.current);
      clearInterval(countdownRef.current);
    };
  }, [fetchData]);

  return { latest, history, alerts, loading, error, lastRefreshed, countdown, refresh };
}
