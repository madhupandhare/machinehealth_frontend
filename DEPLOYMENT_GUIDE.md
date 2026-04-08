# Deployment Guide — React Frontend + Flask Backend on AWS Elastic Beanstalk

## Architecture Overview

```
Browser
  │
  ▼
EBS Load Balancer  (port 80)
  │
  ▼
EC2 Docker Container
  ├── Nginx  (port 80)  ← serves React build + proxies /api/* to Flask
  └── Flask  (port 5000) ← API + fog node background thread
```

All sensors + fog node run INSIDE the same container.
React is served as static files by Nginx.
Nginx forwards /api/* to Flask on localhost:5000.

---

## PHASE 1 — Build the React App Locally

### Step 1: Install Node.js
Download from https://nodejs.org (LTS version, e.g. 20.x)
Verify: `node --version` and `npm --version`

### Step 2: Install dependencies and build

```powershell
cd imhm-frontend
npm install
npm run build
```

This creates `imhm-frontend/build/` — a folder of static HTML/CSS/JS files.

### Step 3: Copy the build into the Flask project

```powershell
# Copy the React build output into the Flask project's static serving folder
xcopy /E /I imhm-frontend\build imhm-v2\dashboard\react_build
```

On Linux/Mac:
```bash
cp -r imhm-frontend/build imhm-v2/dashboard/react_build
```

---

## PHASE 2 — Update Flask to Serve the React App

Add this route to `cloud/api/app.py` so Flask serves the React app
for any non-API URL:

```python
import os
from flask import send_from_directory

REACT_BUILD = os.path.join(os.path.dirname(__file__), '../../dashboard/react_build')

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_react(path):
    if path.startswith('api/'):
        return {'error': 'not found'}, 404
    full = os.path.join(REACT_BUILD, path)
    if path and os.path.exists(full):
        return send_from_directory(REACT_BUILD, path)
    return send_from_directory(REACT_BUILD, 'index.html')
```

Test locally:
```powershell
cd imhm-v2
python cloud/api/app.py
# Open http://localhost:5000 — should show the React dashboard
```

---

## PHASE 3 — Docker Build

### Step 1: Update Dockerfile to use Nginx

Replace the existing `Dockerfile` with this multi-stage version:

```dockerfile
# ── Stage 1: Build React app ──────────────────────────────
FROM node:20-slim AS react-builder
WORKDIR /frontend
COPY imhm-frontend/package.json ./
RUN npm install
COPY imhm-frontend/ ./
RUN npm run build

# ── Stage 2: Python + Nginx runtime ──────────────────────
FROM python:3.12-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    supervisor nginx curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Python deps
COPY imhm-v2/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# App source
COPY imhm-v2/ .

# React build
COPY --from=react-builder /frontend/build /app/dashboard/react_build

# Nginx config
COPY nginx.conf /etc/nginx/sites-available/default

# Supervisor config
COPY imhm-v2/docker/supervisord.conf /etc/supervisor/conf.d/supervisord.conf

RUN mkdir -p /app/certs

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD curl -f http://localhost/api/status || exit 1

CMD ["/usr/bin/supervisord", "-c", "/etc/supervisor/conf.d/supervisord.conf"]
```

### Step 2: Create nginx.conf in project root

```nginx
server {
    listen 80;
    server_name _;
    root /app/dashboard/react_build;
    index index.html;

    # Proxy /api/* to Flask
    location /api/ {
        proxy_pass         http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
    }

    # Serve React static files
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### Step 3: Build and test Docker locally

```powershell
# From the parent folder containing both imhm-v2/ and imhm-frontend/
docker build -t imhm:latest .
docker run --env-file imhm-v2/.env -v ${PWD}/imhm-v2/certs:/app/certs:ro -p 80:80 imhm:latest
# Open http://localhost
```

---

## PHASE 4 — Push to Amazon ECR

```powershell
# Set your account details
$ACCOUNT = "123456789012"
$REGION  = "us-east-1"
$REPO    = "imhm"

# Create ECR repo (one-time)
aws ecr create-repository --repository-name $REPO --region $REGION

# Authenticate Docker to ECR
aws ecr get-login-password --region $REGION | `
  docker login --username AWS --password-stdin "$ACCOUNT.dkr.ecr.$REGION.amazonaws.com"

# Tag and push
docker tag imhm:latest "$ACCOUNT.dkr.ecr.$REGION.amazonaws.com/$REPO:latest"
docker push "$ACCOUNT.dkr.ecr.$REGION.amazonaws.com/$REPO:latest"
```

---

## PHASE 5 — Update Dockerrun.aws.json

Open `imhm-v2/Dockerrun.aws.json` and update:

```json
{
  "AWSEBDockerrunVersion": "1",
  "Image": {
    "Name": "123456789012.dkr.ecr.us-east-1.amazonaws.com/imhm:latest",
    "Update": "true"
  },
  "Ports": [
    {
      "ContainerPort": "80",
      "HostPort": "80"
    }
  ]
}
```

---

## PHASE 6 — Deploy to Elastic Beanstalk

```powershell
cd imhm-v2

# Initialise EB (one-time)
eb init imhm-app `
  --platform "Docker running on 64bit Amazon Linux 2023" `
  --region us-east-1

# Create environment
eb create imhm-production `
  --instance-type t3.small `
  --single

# Set all environment variables
eb setenv `
  IOT_ENDPOINT=your-endpoint-ats.iot.us-east-1.amazonaws.com `
  AWS_REGION=us-east-1 `
  AWS_ACCESS_KEY_ID=YOUR_KEY `
  AWS_SECRET_ACCESS_KEY=YOUR_SECRET `
  DYNAMO_LATEST_TABLE=MachineLatestStatus `
  DYNAMO_HISTORY_TABLE=MachineHistory `
  S3_BUCKET_NAME=your-archive-bucket `
  SNS_TOPIC_ARN=arn:aws:sns:us-east-1:123456789012:MachineCriticalAlerts `
  ENABLE_S3_ARCHIVE=true

# Deploy
eb deploy

# Open in browser
eb open
```

---

## PHASE 7 — Handle Certificates on EBS (Important!)

Certificates must NOT be in the Docker image. Two options:

### Option A — AWS Secrets Manager (recommended)

1. Store each cert file content as a secret:
```powershell
aws secretsmanager create-secret --name "imhm/cert/device_crt"    --secret-string file://imhm-v2/certs/device.pem.crt    --region us-east-1
aws secretsmanager create-secret --name "imhm/cert/private_key"   --secret-string file://imhm-v2/certs/private.pem.key   --region us-east-1
aws secretsmanager create-secret --name "imhm/cert/root_ca"       --secret-string file://imhm-v2/certs/AmazonRootCA1.pem --region us-east-1
```

2. Add a startup script in supervisord.conf to fetch them before fog_node starts:
```ini
[program:fetch-certs]
command=bash -c "
  aws secretsmanager get-secret-value --secret-id imhm/cert/device_crt  --query SecretString --output text --region us-east-1 > /app/certs/device.pem.crt &&
  aws secretsmanager get-secret-value --secret-id imhm/cert/private_key --query SecretString --output text --region us-east-1 > /app/certs/private.pem.key &&
  aws secretsmanager get-secret-value --secret-id imhm/cert/root_ca     --query SecretString --output text --region us-east-1 > /app/certs/AmazonRootCA1.pem
"
priority=5
autostart=true
autorestart=false
startsecs=0
```

### Option B — S3 Private Bucket (simpler)
```powershell
aws s3 cp imhm-v2/certs/device.pem.crt    s3://your-certs-bucket/certs/
aws s3 cp imhm-v2/certs/private.pem.key   s3://your-certs-bucket/certs/
aws s3 cp imhm-v2/certs/AmazonRootCA1.pem s3://your-certs-bucket/certs/
```
Then fetch them in the container startup script using `aws s3 cp`.

---

## PHASE 8 — EBS Instance Role Permissions

The EC2 instance needs IAM permissions. Attach these to `aws-elasticbeanstalk-ec2-role`:

```
AmazonDynamoDBFullAccess
AmazonS3FullAccess
AmazonSNSFullAccess
AmazonEC2ContainerRegistryReadOnly
SecretsManagerReadWrite   (if using Option A)
```

---

## PHASE 9 — React CORS / API URL for Production

When React runs on the same server as Flask (via Nginx proxy), no CORS is needed.
The `proxy` field in `package.json` handles development:
```json
"proxy": "http://localhost:5000"
```

For production, the React build uses relative URLs like `/api/machines/...`
which Nginx forwards to Flask. No changes needed.

If you ever deploy React and Flask on separate domains, add to `.env`:
```
REACT_APP_API_URL=https://your-flask-api.com
```

---

## Useful Commands

```powershell
eb status           # Check environment health
eb logs             # Stream logs
eb ssh              # SSH into instance
eb deploy           # Redeploy after code changes
eb open             # Open dashboard URL
eb terminate        # Destroy environment (stops billing)
```

---

## Local Development Workflow

```
Terminal 1:  python fog/fog_node.py              (fog processing)
Terminal 2:  python sensors/vibration_sensor.py  (+ other 3 sensors)
Terminal 3:  python cloud/api/app.py             (Flask API on :5000)
Terminal 4:  cd imhm-frontend && npm start       (React dev on :3000)
```

React dev server automatically proxies `/api/*` to Flask on port 5000.
Open http://localhost:3000 for the React dashboard.

---

## Cost Estimate (us-east-1, single instance)

| Service         | Monthly Cost |
|-----------------|-------------|
| EBS t3.small    | ~$15        |
| DynamoDB        | ~$1–3       |
| IoT Core        | ~$1–5       |
| S3 + ECR        | ~$1         |
| SNS emails      | Free tier   |
| SQS + Lambda    | Free tier   |
| **Total**       | **~$18–25** |
