// utils/api.js
// All API calls to the Flask backend.
//
// IMPORTANT: React dev server (port 3000) proxies /api/* → Flask (port 5000)
// This only works when Flask is running BEFORE you run npm start.
//
// If you see ECONNREFUSED errors:
//   1. Start Flask first:  python cloud/api/app.py
//   2. Then start React:   npm start
//
// You can also set REACT_APP_API_URL=http://localhost:5000 in a .env file
// to bypass the proxy entirely.

const BASE = process.env.REACT_APP_API_URL || '';

async function get(path) {
  const url = `${BASE}${path}`;
  const res = await fetch(url);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} on ${path}${text ? ': ' + text.slice(0, 80) : ''}`);
  }
  return res.json();
}

export const api = {
  getLatest:   (machineId)        => get(`/api/machines/${machineId}/latest`),
  getHistory:  (machineId, limit) => get(`/api/machines/${machineId}/history?limit=${limit ?? 60}`),
  getMachines: ()                 => get(`/api/machines`),
  getAlerts:   (limit)            => get(`/api/alerts?limit=${limit ?? 30}`),
};
