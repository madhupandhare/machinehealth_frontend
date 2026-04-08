# ═══════════════════════════════════════════════════════════════════
# Dockerfile — IMHM Full Stack
# Stage 1: Build React app with Node.js
# Stage 2: Python + Nginx + Supervisor runtime
#
# Build (from the PARENT folder containing imhm-v2/ and imhm-frontend/):
#   docker build -t imhm:latest -f imhm-frontend/Dockerfile .
#
# Run locally:
#   docker run --env-file imhm-v2/.env \
#     -v $(pwd)/imhm-v2/certs:/app/certs:ro \
#     -p 80:80 imhm:latest
# ═══════════════════════════════════════════════════════════════════

# ── Stage 1: React Build ────────────────────────────────────────────
FROM node:20-slim AS react-builder

WORKDIR /frontend
COPY imhm-frontend/package.json ./
RUN npm install --silent
COPY imhm-frontend/ ./
RUN npm run build

# ── Stage 2: Runtime ────────────────────────────────────────────────
FROM python:3.12-slim

LABEL maintainer="imhm-project"
LABEL description="Industrial Machine Health Monitor — React + Flask + Nginx"

# System packages: nginx for static serving + supervisor for process mgmt
RUN apt-get update && apt-get install -y --no-install-recommends \
    supervisor \
    nginx \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# ── Python dependencies ──────────────────────────────────────────────
COPY imhm-v2/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# ── Application source ───────────────────────────────────────────────
COPY imhm-v2/ .

# ── React build output (from Stage 1) ───────────────────────────────
COPY --from=react-builder /frontend/build /app/dashboard/react_build

# ── Nginx config ─────────────────────────────────────────────────────
COPY imhm-frontend/nginx.conf /etc/nginx/sites-available/default
# Remove default nginx config that may conflict
RUN rm -f /etc/nginx/sites-enabled/default && \
    ln -s /etc/nginx/sites-available/default /etc/nginx/sites-enabled/default

# ── Supervisor config ─────────────────────────────────────────────────
COPY imhm-frontend/supervisord_full.conf /etc/supervisor/conf.d/supervisord.conf

# ── Certificate directory (mounted at runtime) ───────────────────────
RUN mkdir -p /app/certs

# Port 80 for Nginx (React + API proxy)
EXPOSE 80

# Health check hits the API via Nginx
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost/api/status || exit 1

CMD ["/usr/bin/supervisord", "-n", "-c", "/etc/supervisor/conf.d/supervisord.conf"]
