# Deployment Documentation — KES LMS v1.0

## Architecture

```
Cloudflare (SSL) → Nginx (Reverse Proxy) → Express API (PM2) → PostgreSQL + Redis
                                               ↓
                                            React SPA (served by Nginx)
```

## Prerequisites

- Debian 12 / Ubuntu 22.04+ (bare metal)
- Node.js 20+ (via NodeSource)
- PostgreSQL 15+
- Redis 7+
- Nginx 1.24+
- PM2 5+

## Quick Start

### 1. Provision Server
```bash
sudo bash scripts/setup-server.sh
```

### 2. Configure Environment
```bash
cp backend/.env.example backend/.env
# Edit backend/.env with production values:
# - DATABASE_URL
# - JWT_ACCESS_SECRET (openssl rand -hex 64)
# - JWT_REFRESH_SECRET (openssl rand -hex 64)
# - AI_ENCRYPTION_KEY
# - COOKIE_SECRET
# - VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY
# - SMTP_* for email
# - CORS_ORIGIN (frontend URL)
```

### 3. Deploy
```bash
bash scripts/deploy.sh
```

### 4. Verify
```bash
bash scripts/health-check.sh
```

## Nginx Configuration

Location: `deploy/nginx/kes-lms.conf`

Features:
- Reverse proxy to Express API (port 5000)
- SSL termination via Cloudflare (Full Strict)
- Security headers (CSP, HSTS, X-Frame, etc.)
- Rate limiting (login: 5/min, API: 100/s, static: 1000/s)
- Gzip + Brotli compression
- SPA fallback for client-side routing
- WebSocket support for live classes

## PM2 Configuration

Location: `deploy/pm2/ecosystem.config.js`

- Auto-restart on crash
- 1 GB memory limit
- Log rotation via external script
- Health check endpoint monitoring

## SystemD Service

Location: `deploy/systemd/kes-lms-backend.service`

- Forks to PM2
- NoNewPrivileges, PrivateTmp, ProtectSystem hardening
- Restart on failure (10s delay)

## CI/CD Pipeline

Location: `.github/workflows/deploy.yml`

Triggers: Push to `main` or `develop`

Steps:
1. Checkout
2. Install dependencies
3. Run tests
4. Build frontend + backend
5. Lint
6. Deploy via rsync + SSH
7. Health check verification
8. Slack notification

## Environment Variables

See `backend/.env.example` for complete list.

Required in production:
- `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`
- `AI_ENCRYPTION_KEY`, `COOKIE_SECRET`
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`
- `REDIS_URL`, `CORS_ORIGIN`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`
