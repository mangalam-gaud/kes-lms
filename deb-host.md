# KES LMS v1.0 — Debian-Based Linux Hosting Guide

> **Target OS:** Debian 12 / Ubuntu 22.04 LTS / Ubuntu 24.04 LTS  
> **Architecture:** bare-metal (no Docker, no Kubernetes)  
> **Stack:** Node.js 20, PostgreSQL 15+, Redis 7+, Nginx, PM2

---

## Table of Contents

1. [Server Requirements](#1-server-requirements)
2. [Initial Server Setup](#2-initial-server-setup)
3. [Install Dependencies](#3-install-dependencies)
4. [Configure Database](#4-configure-database)
5. [Configure Redis](#5-configure-redis)
6. [Clone & Build Application](#6-clone--build-application)
7. [Environment Configuration](#7-environment-configuration)
8. [Generate Secrets](#8-generate-secrets)
9. [Build & Deploy](#9-build--deploy)
10. [Configure Nginx](#10-configure-nginx)
11. [Configure PM2](#11-configure-pm2)
12. [Configure SystemD](#12-configure-systemd)
13. [Cloudflare Setup (Recommended)](#13-cloudflare-setup-recommended)
14. [Post-Deployment Verification](#14-post-deployment-verification)
15. [Maintenance & Operations](#15-maintenance--operations)
16. [Troubleshooting](#16-troubleshooting)
17. [Quick Reference Card](#quick-reference-card)
18. [File Locations](#file-locations)

---

## 1. Server Requirements

| Resource | Minimum | Recommended |
|---|---|---|
| CPU | 2 cores | 4 cores |
| RAM | 2 GB | 4 GB |
| Storage | 20 GB | 50 GB (SSD) |
| OS | Debian 12 / Ubuntu 22.04 | Debian 12 |
| Network | Public IP, ports 80/443 open | Static IP |

### Required Ports

| Port | Service | Purpose |
|---|---|---|
| 22 | SSH | Administration |
| 80 | Nginx | HTTP (redirects to HTTPS) |
| 443 | Nginx | HTTPS |
| 5432 | PostgreSQL | Database (internal only) |
| 6379 | Redis | Cache/Queue (internal only) |
| 5000 | PM2/Express | Backend API (internal only) |

---

## 2. Initial Server Setup

### 2.1 Connect to Server
```bash
ssh root@your-server-ip
```

### 2.2 Update System
```bash
apt update && apt upgrade -y
apt install -y curl wget git ufw fail2ban unattended-upgrades
```

### 2.3 Create Deploy User
```bash
adduser deploy
usermod -aG sudo deploy
```

### 2.4 Configure SSH (Key-Only)
```bash
# On your local machine, generate key if needed:
ssh-keygen -t ed25519 -C "deploy@kes-lms"

# Copy to server:
ssh-copy-id deploy@your-server-ip

# On server, harden SSH:
sudo sed -i 's/#PermitRootLogin yes/PermitRootLogin prohibit-password/' /etc/ssh/sshd_config
sudo sed -i 's/#PasswordAuthentication yes/PasswordAuthentication no/' /etc/ssh/sshd_config
sudo sed -i 's/#PubkeyAuthentication yes/PubkeyAuthentication yes/' /etc/ssh/sshd_config
sudo systemctl restart sshd
```

### 2.5 Configure Firewall
```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable
```

### 2.6 Configure Automatic Security Updates
```bash
sudo dpkg-reconfigure --priority=low unattended-upgrades
# Select "Yes" when prompted
```

### 2.7 Set Hostname
```bash
sudo hostnamectl set-hostname kes-lms.yourdomain.com
```

---

## 3. Install Dependencies

### 3.1 Install Node.js 20 (via NodeSource)
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v   # Should show v20.x
npm -v    # Should show 10.x
```

### 3.2 Install PostgreSQL 15+
```bash
sudo apt install -y postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

### 3.3 Install Redis 7+
```bash
sudo apt install -y redis-server
sudo systemctl start redis-server
sudo systemctl enable redis-server

# Configure Redis for production:
sudo sed -i 's/supervised no/supervised systemd/' /etc/redis/redis.conf
sudo sed -i 's/# requirepass/requirepass/' /etc/redis/redis.conf
echo "requirepass $(openssl rand -hex 32)" | sudo tee -a /etc/redis/redis.conf
sudo systemctl restart redis-server
```

### 3.4 Install Nginx
```bash
sudo apt install -y nginx
sudo systemctl start nginx
sudo systemctl enable nginx
```

### 3.5 Install PM2 Globally
```bash
sudo npm install -g pm2
```

### 3.6 Install Build Tools
```bash
sudo apt install -y build-essential python3 ffmpeg
```

---

## 4. Configure Database

### 4.1 Create Database User
```bash
sudo -u postgres psql
```

Then in PostgreSQL shell:
```sql
CREATE USER kes_lms WITH PASSWORD 'your-strong-password';
CREATE DATABASE kes_lms OWNER kes_lms;
GRANT ALL PRIVILEGES ON DATABASE kes_lms TO kes_lms;
\q
```

### 4.2 Configure PostgreSQL for Production
Edit `/etc/postgresql/15/main/postgresql.conf`:

```ini
listen_addresses = 'localhost'
max_connections = 100
shared_buffers = 512MB           # 25% of RAM
effective_cache_size = 1.5GB     # 75% of RAM
maintenance_work_mem = 128MB
random_page_cost = 1.1           # SSD
work_mem = 32MB
wal_buffers = 16MB
```

```bash
sudo systemctl restart postgresql
```

---

## 5. Configure Redis

Edit `/etc/redis/redis.conf`:

```ini
bind 127.0.0.1
port 6379
maxmemory 256mb
maxmemory-policy allkeys-lru
loglevel notice
```

```bash
sudo systemctl restart redis-server
```

---

## 6. Clone & Build Application

### 6.1 Create Application Directory
```bash
sudo mkdir -p /opt/kes-lms
sudo chown deploy:deploy /opt/kes-lms
sudo mkdir -p /opt/kes-lms/{uploads,backups,logs,resources,recordings}
```

### 6.2 Clone Repository
```bash
cd /opt/kes-lms
git clone https://github.com/mangalam-gaud/kes-lms.git .
```

### 6.3 Install Backend Dependencies
```bash
cd /opt/kes-lms/backend
npm install
npx prisma generate
```

### 6.4 Install Frontend Dependencies
```bash
cd /opt/kes-lms/frontend
npm install
```

---

## 7. Environment Configuration

### 7.1 Backend Environment Variables

Create `/opt/kes-lms/backend/.env`:

```env
# Node
NODE_ENV=production
PORT=5000
API_PREFIX=/api/v1

# Database
DATABASE_URL="postgresql://kes_lms:your-strong-password@localhost:5432/kes_lms?schema=public"

# Redis
REDIS_URL="redis://:your-redis-password@localhost:6379"

# JWT
JWT_ACCESS_SECRET="<run: openssl rand -hex 64>"
JWT_REFRESH_SECRET="<run: openssl rand -hex 64>"
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# Auth
MAX_FAILED_LOGIN_ATTEMPTS=5
ACCOUNT_LOCK_DURATION_MINUTES=30
MAX_ACTIVE_SESSIONS=3
MAX_REMEMBERED_DEVICES=3

# SMTP (Email)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
EMAIL_FROM=noreply@your-domain.com

# CORS
CORS_ORIGIN=https://your-domain.com

# AI
AI_ENCRYPTION_KEY="<run: openssl rand -hex 32>"
MAX_SAVED_AI_PROVIDERS=5
MAX_ACTIVE_AI_PROVIDERS=1

# Uploads
UPLOAD_PATH=/opt/kes-lms/uploads
MAX_FILE_SIZE=104857600

# Recordings
RECORDING_PATH=/opt/kes-lms/recordings
RECORDING_RESOLUTION=360p

# Backups
BACKUP_PATH=/opt/kes-lms/backups
BACKUP_ENCRYPTION_KEY="<run: openssl rand -hex 32>"

# Cookies
COOKIE_SECRET="<run: openssl rand -hex 64>"
COOKIE_DOMAIN=.your-domain.com

# Cloudflare Turnstile (get from dashboard: Turnstile → Add Widget)
CLOUDFLARE_TURNSTILE_SITE_KEY="<from Cloudflare Turnstile widget>"
CLOUDFLARE_TURNSTILE_SECRET_KEY="<from Cloudflare Turnstile widget>"

# PWA / Web Push (generate via: npx web-push generate-vapid-keys)
VAPID_PUBLIC_KEY="<paste VAPID public key>"
VAPID_PRIVATE_KEY="<paste VAPID private key>"
VAPID_SUBJECT=mailto:admin@your-domain.com
```

### 7.2 Frontend Environment Variables

Create `/opt/kes-lms/frontend/.env`:
```env
VITE_API_BASE_URL=/api/v1
```

---

## 8. Generate Secrets

```bash
echo "JWT_ACCESS_SECRET=$(openssl rand -hex 64)"
echo "JWT_REFRESH_SECRET=$(openssl rand -hex 64)"
echo "AI_ENCRYPTION_KEY=$(openssl rand -hex 32)"
echo "BACKUP_ENCRYPTION_KEY=$(openssl rand -hex 32)"
echo "COOKIE_SECRET=$(openssl rand -hex 64)"
npx web-push generate-vapid-keys
```

Copy the output values into `backend/.env`.

---

## 9. Build & Deploy

### 9.1 Run Database Migrations
```bash
cd /opt/kes-lms/backend
npx prisma migrate dev --name init   # First time only
# OR
npx prisma migrate deploy            # Subsequent deployments
```

### 9.2 Build Backend
```bash
cd /opt/kes-lms/backend
npm run build
```

### 9.3 Build Frontend
```bash
cd /opt/kes-lms/frontend
npm run build
```

### 9.4 Start with PM2
```bash
cd /opt/kes-lms/backend
pm2 start dist/server.js --name kes-lms-backend \
  --max-memory-restart 1G \
  --log /opt/kes-lms/logs/app.log \
  --error /opt/kes-lms/logs/error.log \
  --merge-logs
pm2 save
pm2 startup systemd
```

---

## 10. Configure Nginx

### 10.1 Copy Nginx Config
```bash
sudo cp /opt/kes-lms/deploy/nginx/kes-lms.conf /etc/nginx/sites-available/kes-lms
```

### 10.2 Cloudflare-Specific Nginx Configuration

The `deploy/nginx/kes-lms.conf` is pre-configured for Cloudflare. Edit it:
```bash
sudo nano /opt/kes-lms/deploy/nginx/kes-lms.conf
```

Update these values:
- `your-domain.com` → your actual domain
- `/path/to/ssl/certificate.pem` → `/etc/ssl/cloudflare/origin.pem`
- `/path/to/ssl/private.key` → `/etc/ssl/cloudflare/origin.key`
- Uncomment the `include /etc/nginx/cloudflare-origin.conf;` line

The config already includes:
- `ssl_client_certificate` and `ssl_verify_client on` (Cloudflare-only connections)
- `real_ip_header CF-Connecting-IP` (real visitor IPs)
- CSP headers compatible with Cloudflare

### 10.3 Copy Configs and Enable
```bash
sudo cp /opt/kes-lms/deploy/nginx/kes-lms.conf /etc/nginx/sites-available/kes-lms
sudo cp /opt/kes-lms/deploy/nginx/cloudflare-origin.conf /etc/nginx/cloudflare-origin.conf
sudo ln -sf /etc/nginx/sites-available/kes-lms /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

### 10.4 Configure Log Rotation
```bash
sudo cp /opt/kes-lms/deploy/logrotate/kes-lms /etc/logrotate.d/kes-lms
sudo logrotate -f /etc/logrotate.d/kes-lms
```

---

## 11. Configure PM2

```bash
cd /opt/kes-lms/backend
pm2 start deploy/pm2/ecosystem.config.js --env production
pm2 save
```

### PM2 Commands

```bash
pm2 status                    # List all processes
pm2 logs kes-lms-backend      # View logs
pm2 monit                     # Resource monitor
pm2 restart kes-lms-backend   # Restart
pm2 stop kes-lms-backend      # Stop
pm2 delete kes-lms-backend    # Remove from PM2
```

---

## 12. Configure SystemD

### 12.1 Install SystemD Service (Fallback if PM2 crashes)
```bash
sudo cp /opt/kes-lms/deploy/systemd/kes-lms-backend.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable kes-lms-backend
sudo systemctl start kes-lms-backend
```

### 12.2 Verify Service
```bash
sudo systemctl status kes-lms-backend
journalctl -u kes-lms-backend -n 50 --no-pager
```

### 12.3 Configure Fail2ban
```bash
sudo cp /etc/fail2ban/jail.conf /etc/fail2ban/jail.local
```

Add to `/etc/fail2ban/jail.local`:
```ini
[nginx-http-auth]
enabled = true
port = http,https
filter = nginx-http-auth
logpath = /var/log/nginx/error.log
maxretry = 5
findtime = 600
bantime = 3600

[nginx-botsearch]
enabled = true
port = http,https
filter = nginx-botsearch
logpath = /var/log/nginx/access.log
maxretry = 10
findtime = 300
bantime = 86400
```

```bash
sudo systemctl restart fail2ban
sudo fail2ban-client status
```

---

## 13. Cloudflare Setup (Recommended)

> ⚠️ **This project is designed to run behind Cloudflare.**  
> All instructions below assume Cloudflare is your DNS, SSL, CDN, and security provider.

### 13.1 Prerequisites

- A domain managed in [Cloudflare dashboard](https://dash.cloudflare.com/)
- Server public IP address

### 13.2 DNS Configuration

1. In Cloudflare dashboard → **DNS → Records**
2. Add **A record** pointing `your-domain.com` → your server IP
3. Add **A record** pointing `www.your-domain.com` → your server IP
4. Ensure the **proxy toggle (orange cloud ☁️)** is enabled for both

### 13.3 SSL/TLS: Full (Strict)

1. Cloudflare dashboard → **SSL/TLS**
2. Set encryption mode to **Full (Strict)** — this ensures:
   - Client → Cloudflare: encrypted with Cloudflare edge cert
   - Cloudflare → your server: encrypted with Origin CA certificate
   - Cloudflare validates your origin certificate

### 13.4 Origin Certificate (Server-Side SSL)

Generate a free certificate that Nginx will use:

1. Cloudflare dashboard → **SSL/TLS → Origin Server**
2. Click **Create Certificate**
3. Keep defaults (RSA 2048, 15 years, your-domain.com + *.your-domain.com)
4. Copy the **Origin Certificate** and **Private Key**

On your server:
```bash
sudo mkdir -p /etc/ssl/cloudflare
sudo nano /etc/ssl/cloudflare/origin.pem      # Paste Origin Certificate
sudo nano /etc/ssl/cloudflare/origin.key      # Paste Private Key
sudo chmod 600 /etc/ssl/cloudflare/origin.key
```

Update Nginx config to use them:
```nginx
ssl_certificate /etc/ssl/cloudflare/origin.pem;
ssl_certificate_key /etc/ssl/cloudflare/origin.key;
ssl_client_certificate /etc/ssl/cloudflare/origin.pem;
ssl_verify_client on;
```

Reload Nginx:
```bash
sudo nginx -t
sudo systemctl reload nginx
```

### 13.5 Real Visitor IP (Important!)

Cloudflare proxies requests, so `$remote_addr` will show Cloudflare IPs instead of real visitors.  
The included `cloudflare-origin.conf` handles this automatically.

```bash
sudo cp /opt/kes-lms/deploy/nginx/cloudflare-origin.conf /etc/nginx/cloudflare-origin.conf
```

This config:
- Sets `real_ip_header CF-Connecting-IP`
- Trusts all [Cloudflare IP ranges](https://www.cloudflare.com/ips/)
- Ensures access logs and rate limiting use real visitor IPs

### 13.6 Cloudflare Turnstile CAPTCHA

Turnstile is Cloudflare's privacy-first CAPTCHA alternative (no checkbox, no data tracking).

**Step 1 — Create a widget:**
1. Cloudflare dashboard → **Turnstile**
2. Click **Add Widget**
3. **Widget name:** `KES LMS Login`
4. **Domain:** `your-domain.com`
5. **Widget mode:** Invisible (recommended) or Managed
6. Click **Create**

**Step 2 — Add keys to your `.env`:**
```env
CLOUDFLARE_TURNSTILE_SITE_KEY="0x4AA... (Site Key from Cloudflare)"
CLOUDFLARE_TURNSTILE_SECRET_KEY="0x4AA... (Secret Key from Cloudflare)"
```

**Step 3 — How it works:**
- Login page includes the Turnstile widget (invisible)
- On form submit, Cloudflare issues a token
- Backend validates the token at `https://challenges.cloudflare.com/turnstile/v0/siteverify`
- If invalid, login is rejected (no extra load on your server)

### 13.7 Web Application Firewall (WAF)

1. Cloudflare dashboard → **Security → WAF**
2. Enable the following rules:
   - **Bot Fight Mode** (blocks known bots)
   - **Browser Integrity Check** (blocks fake user-agents)
   - **Rate Limiting Rules** (e.g. 100 requests/10s per IP on login endpoint)
   - **Security Level**: Medium or High

### 13.8 Optional: Let's Encrypt (without Cloudflare)

Only use this if you are **not** using Cloudflare:

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
sudo certbot renew --dry-run
```

### 13.9 Self-Signed (Development Only)

```bash
sudo openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout /etc/ssl/private/kes-lms.key \
  -out /etc/ssl/certs/kes-lms.crt \
  -subj "/CN=your-domain.com"
```

---

## 14. Post-Deployment Verification

### 14.1 Health Checks
```bash
curl https://your-domain.com/health
curl https://your-domain.com/health/application
curl https://your-domain.com/health/database
curl https://your-domain.com/api/v1/system/health \
  -H "Authorization: Bearer <admin-jwt-token>"
```

### 14.2 Run Scripts
```bash
bash /opt/kes-lms/scripts/health-check.sh
bash /opt/kes-lms/scripts/monitor.sh
```

### 14.3 Verify PWA
```bash
curl https://your-domain.com/manifest.json
curl https://your-domain.com/sw.js
curl https://your-domain.com/api/v1/pwa/vapid-key
```

### 14.4 Test Critical Endpoints
```bash
curl -X POST https://your-domain.com/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

curl -X POST https://your-domain.com/api/v1/system/backups \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -H "X-CSRF-Token: <csrf>" \
  -d '{"type":"manual"}'
```

### 14.5 Verify Frontend Build

Open `https://your-domain.com` in a browser and verify:
- Login page renders correctly
- DevTools → Application → Service Workers: SW is **active**
- DevTools → Application → Manifest: manifest loads
- DevTools → Lighthouse → PWA audit: passes

### 14.6 Set Up Cron Jobs
```bash
crontab /opt/kes-lms/scripts/crontab
crontab -l
```

---

## 15. Maintenance & Operations

### 15.1 Backup

**Automatic:** Daily 2 AM, Weekly Sun 3 AM, Monthly 1st 4 AM (via cron).

**Manual:**
```bash
bash /opt/kes-lms/scripts/backup.sh
pg_dump -h localhost -U kes_lms -d kes_lms -F c \
  -f /opt/kes-lms/backups/manual-$(date +%Y%m%d).dump
```

### 15.2 Restore
```bash
bash /opt/kes-lms/scripts/restore.sh
bash /opt/kes-lms/scripts/restore.sh --database
bash /opt/kes-lms/scripts/restore.sh --all --backup daily-2026-07-07
```

### 15.3 Deploy Updates
```bash
bash /opt/kes-lms/scripts/deploy.sh

# Manual:
cd /opt/kes-lms
git pull origin main
cd backend && npm install && npx prisma generate && npx prisma migrate deploy && npm run build
cd ../frontend && npm install && npm run build
pm2 restart kes-lms-backend
```

### 15.4 Rollback
```bash
bash /opt/kes-lms/scripts/rollback.sh
```

### 15.5 Monitoring
```bash
bash /opt/kes-lms/scripts/monitor.sh
bash /opt/kes-lms/scripts/check-ssl.sh
bash /opt/kes-lms/scripts/health-check.sh
```

### 15.6 Security Hardening
```bash
sudo bash /opt/kes-lms/scripts/security-hardening.sh
```

### 15.7 Logs

```bash
# Application logs
pm2 logs kes-lms-backend
tail -f /opt/kes-lms/logs/app.log

# Nginx logs
tail -f /var/log/nginx/kes-lms-access.log
tail -f /var/log/nginx/kes-lms-error.log

# Systemd logs
journalctl -u kes-lms-backend -n 100 --no-pager

# PostgreSQL logs
tail -f /var/log/postgresql/postgresql-15-main.log
```

| Log | Path |
|---|---|
| Application | `/opt/kes-lms/logs/app.log` |
| Application errors | `/opt/kes-lms/logs/error.log` |
| Nginx access | `/var/log/nginx/kes-lms-access.log` |
| Nginx error | `/var/log/nginx/kes-lms-error.log` |
| PostgreSQL | `/var/log/postgresql/postgresql-15-main.log` |
| PM2 | `pm2 logs kes-lms-backend` |
| SystemD | `journalctl -u kes-lms-backend -n 100` |

### 15.8 Regular Maintenance Tasks

| Frequency | Task | Command |
|---|---|---|
| Daily | Verify backups | `ls -la /opt/kes-lms/backups/daily/` |
| Daily | Check disk space | `df -h /opt/kes-lms` |
| Daily | Check PM2 status | `pm2 status` |
| Weekly | Review error logs | `journalctl -u kes-lms-backend --since "7 days ago" -p err` |
| Weekly | Update packages | `sudo apt update && sudo apt upgrade -y` |
| Monthly | SSL renewal | `sudo certbot renew` (if using Let's Encrypt) |
| Monthly | Database reindex | `sudo -u postgres reindexdb -d kes_lms` |
| Monthly | Full backup test | Restore to staging environment |

---

## 16. Troubleshooting

### Server Won't Start
```
Error: Missing required environment variable: JWT_ACCESS_SECRET
```
→ Set the missing variable in `backend/.env`

### Database Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```
```bash
sudo systemctl status postgresql
sudo systemctl restart postgresql
sudo journalctl -u postgresql -n 30
```

### Redis Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:6379
```
```bash
sudo systemctl status redis-server
redis-cli ping   # Should reply PONG
```

### PM2 Process Not Starting
```bash
pm2 logs kes-lms-backend --lines 50
```

### Nginx 502 Bad Gateway
```bash
pm2 status
curl http://localhost:5000/health
tail -f /var/log/nginx/kes-lms-error.log
sudo nginx -t
```

### Nginx 413 Request Entity Too Large
→ Increase `client_max_body_size` in Nginx config

### PWA Not Installing
- HTTPS required for PWA
- Check DevTools → Application → Manifest
- Service Worker must register

### Push Notifications Not Working
- VAPID keys must match in `.env`
- HTTPS required for Push API
- Check browser notification permissions

### File Uploads Failing
```bash
df -h
ls -la /opt/kes-lms/uploads/
sudo chown -R deploy:deploy /opt/kes-lms/uploads
```

### Email Not Sending
```bash
nc -zv smtp.gmail.com 587
pm2 logs kes-lms-backend | grep worker
```

### API Returns 403 Forbidden
- JWT expired → re-login
- Insufficient role permissions
- CSRF token missing or expired

### High Memory Usage
```bash
pm2 monit
pm2 restart kes-lms-backend --max-memory-restart 2G
```

---

## Quick Reference Card

```bash
# Restart API    │ pm2 restart kes-lms-backend
# View logs      │ pm2 logs kes-lms-backend
# Monitor        │ pm2 monit
# Backup         │ bash scripts/backup.sh
# Restore        │ bash scripts/restore.sh
# Deploy         │ bash scripts/deploy.sh
# Health check   │ bash scripts/health-check.sh
# Nginx test     │ sudo nginx -t
# Reload Nginx   │ sudo systemctl reload nginx
```

---

## File Locations

| Item | Path |
|---|---|
| Application root | `/opt/kes-lms/` |
| Backend | `/opt/kes-lms/backend/` |
| Frontend build | `/opt/kes-lms/frontend/dist/` |
| Uploads | `/opt/kes-lms/uploads/` |
| Backups | `/opt/kes-lms/backups/` |
| Logs | `/opt/kes-lms/logs/` |
| Nginx config | `/etc/nginx/sites-available/kes-lms` |
| PM2 config | `/opt/kes-lms/deploy/pm2/ecosystem.config.js` |
| SystemD service | `/etc/systemd/system/kes-lms-backend.service` |
| Log rotation | `/etc/logrotate.d/kes-lms` |
| Scripts | `/opt/kes-lms/scripts/` |
| Deployment configs | `/opt/kes-lms/deploy/` |

---

> **KES LMS v1.0** — K.E.S. Shroff College  
> Last updated: July 7, 2026
