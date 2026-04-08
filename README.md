# IMHM React Dashboard

A clean, white React dashboard for the Industrial Machine Health Monitor.
Connects to the Flask backend API to display live DynamoDB data.

## Project Structure

```
imhm-frontend/
├── public/index.html            HTML shell
├── src/
│   ├── index.js                 App entry point
│   ├── index.css                Global styles (white minimal theme)
│   ├── App.jsx                  Root component — assembles all panels
│   ├── hooks/
│   │   ├── useMachineData.js    Polls Flask API every 5s
│   │   └── useWaveform.js       Animated waveform generator (280ms)
│   ├── utils/
│   │   ├── api.js               All fetch() calls to /api/*
│   │   └── helpers.js           Constants, formatters, wave builder
│   └── components/
│       ├── Header.jsx           Sticky nav with live clock
│       ├── CriticalBanner.jsx   Red alert when machine_state=critical
│       ├── HealthScoreCard.jsx  SVG ring + machine info + anomaly chips
│       ├── MetricCards.jsx      4 sensor cards with progress bars
│       ├── WaveformPanel.jsx    4 live sinusoidal charts (Recharts)
│       ├── ScoreTrend.jsx       Health score over time line chart
│       ├── AlertsPanel.jsx      Warning/critical history + SNS status
│       └── HistoryTable.jsx     Last 25 readings table
├── package.json
├── nginx.conf                   Nginx config for production
├── Dockerfile                   Multi-stage: Node build + Python runtime
├── supervisord_full.conf        Process manager: nginx+flask+fog+sensors
├── docker-compose.yml           Local full-stack testing
├── app_updated.py               Updated app.py (copy to cloud/api/app.py)
└── DEPLOYMENT_GUIDE.md          Step-by-step EBS deploy instructions
```

## Quick Start — Development

### Prerequisites
- Node.js 20+ installed
- Python virtual environment with requirements.txt installed
- AWS IoT Core certs in imhm-v2/certs/
- imhm-v2/.env filled in

### Run everything locally

```powershell
# Terminal 1 — Flask API (backend)
cd imhm-v2
python cloud/api/app.py

# Terminal 2 — Fog node
cd imhm-v2
python fog/fog_node.py

# Terminal 3 — Sensors
cd imhm-v2
python sensors/vibration_sensor.py
python sensors/temperature_sensor.py
python sensors/current_sensor.py
python sensors/acoustic_sensor.py

# Terminal 4 — React dev server
cd imhm-frontend
npm install
npm start
# Opens http://localhost:3000 automatically
```

The React dev server proxies `/api/*` to Flask on port 5000
(configured in package.json `"proxy"` field).

## Quick Start — Docker (local production test)

```powershell
# From the PARENT folder containing both imhm-v2/ and imhm-frontend/
docker compose -f imhm-frontend/docker-compose.yml up --build
# Open http://localhost
```

## Deploy to AWS EBS

See `DEPLOYMENT_GUIDE.md` for the complete step-by-step guide.

Summary:
1. `npm run build` — build React
2. `docker build` — build Docker image
3. `docker push` — push to ECR
4. `eb deploy` — deploy to Elastic Beanstalk

## Dashboard Features

| Feature | Description |
|---------|-------------|
| Health Score Ring | Animated SVG ring — green/yellow/red |
| 4 Metric Cards | Vibration, Temperature, Current, Acoustic with bars |
| 4 Waveforms | Live sinusoidal charts, warn/crit reference lines |
| Score Trend | Time-series chart, coloured dots per state |
| Critical Banner | Pulsing red banner when machine_state=critical |
| SNS Status | Alert table shows "📧 Sent" for critical records |
| History Table | Last 25 readings with state and all metrics |
| Auto-refresh | Every 5 seconds from DynamoDB (no page reload) |

## How SNS Email Alerts Work

When `machine_state == "critical"`:
1. The fog node detects the critical score
2. Calls `boto3 sns.publish()` directly — email arrives in ~3 seconds
3. Lambda also sends via SQS pipeline (backup path)
4. Dashboard shows the red critical banner
5. Alert table shows "📧 SNS Sent" for that record
