> **⚠️ DEPRECATED** — This guide has been superseded by [`deb-host.md`](deb-host.md).  
> Please refer to `deb-host.md` for the most up-to-date Debian hosting instructions.

---

# KES LMS v1.0 — Complete Hosting Guide (Debian-Based Linux) (Deprecated)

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
13. [SSL / Cloudflare Setup](#13-ssl--cloudflare-setup)
14. [Post-Deployment Verification](#14-post-deployment-verification)
15. [Maintenance & Operations](#15-maintenance--operations)
16. [Troubleshooting](#16-troubleshooting)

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
# Add: requirepass your-redis-password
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
```bash
sudo nano /etc/postgresql/15/main/postgresql.conf
```

Update these settings:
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

```bash
sudo nano /etc/redis/redis.conf
```

Update these settings:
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
git clone https://github.com/your-org/kes-lms.git .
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
EMAIL_FROM=noreply@kesshroffcollege.edu

# CORS
CORS_ORIGIN=https://your-domain.com

# AI
MAX_SAVED_AI_PROVIDERS=5
MAX_ACTIVE_AI_PROVIDERS=1
AI_ENCRYPTION_KEY="<run: openssl rand -hex 32>"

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

# Cloudflare Turnstile (optional CAPTCHA)
CLOUDFLARE_TURNSTILE_SITE_KEY=
CLOUDFLARE_TURNSTILE_SECRET_KEY=

# PWA / Web Push (generate via: npx web-push generate-vapid-keys)
VAPID_PUBLIC_KEY="<paste VAPID public key>"
VAPID_PRIVATE_KEY="<paste VAPID private key>"
VAPID_SUBJECT=mailto:admin@kesshroffcollege.edu
```

### 7.2 Frontend Environment Variables

Create `/opt/kes-lms/frontend/.env`:
```env
VITE_API_BASE_URL=/api/v1
```

---

## 8. Generate Secrets

Run these commands on the server to generate all required secrets:

```bash
# JWT Secrets
echo "JWT_ACCESS_SECRET=$(openssl rand -hex 64)"
echo "JWT_REFRESH_SECRET=$(openssl rand -hex 64)"

# Encryption Keys
echo "AI_ENCRYPTION_KEY=$(openssl rand -hex 32)"
echo "BACKUP_ENCRYPTION_KEY=$(openssl rand -hex 32)"
echo "COOKIE_SECRET=$(openssl rand -hex 64)"

# VAPID Keys for Push Notifications
npx web-push generate-vapid-keys
# Copy the public and private keys into .env
```

Copy the output values into `backend/.env`.

---

## 9. Build & Deploy

### 9.1 Run Database Migrations
```bash
cd /opt/kes-lms/backend
npx prisma migrate dev --name init   # First time only
# OR if schema already deployed:
npx prisma migrate deploy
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
# Follow the on-screen instructions to enable PM2 on boot
```

---

## 10. Configure Nginx

### 10.1 Copy Nginx Config
```bash
sudo cp /opt/kes-lms/deploy/nginx/kes-lms.conf /etc/nginx/sites-available/kes-lms
```

### 10.2 Edit Domain & SSL Settings
```bash
sudo nano /etc/nginx/sites-available/kes-lms
```

Replace:
- `your-domain.com` with your actual domain
- `/path/to/ssl/certificate.pem` with your SSL certificate path
- `/path/to/ssl/private.key` with your SSL private key path

> **For Cloudflare Full (Strict) SSL:** Use Origin Server certificates generated from Cloudflare dashboard (SSL/TLS → Origin Server).

### 10.3 Enable Site
```bash
sudo ln -sf /etc/nginx/sites-available/kes-lms /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t   # Test configuration
sudo systemctl reload nginx
```

### 10.4 Copy Cloudflare Origin Config (if using Cloudflare)
```bash
sudo cp /opt/kes-lms/deploy/nginx/cloudflare-origin.conf /etc/nginx/cloudflare-origin.conf
# Include this file in your server block if using Cloudflare
```

### 10.5 Configure Log Rotation
```bash
sudo cp /opt/kes-lms/deploy/logrotate/kes-lms /etc/logrotate.d/kes-lms
sudo logrotate -f /etc/logrotate.d/kes-lms   # Test rotation
```

---

## 11. Configure PM2

The PM2 ecosystem file is at `/opt/kes-lms/deploy/pm2/ecosystem.config.js`.

To use it:
```bash
cd /opt/kes-lms/backend
pm2 start deploy/pm2/ecosystem.config.js --env production
pm2 save
```

### PM2 Commands for Operations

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

### 12.1 Install SystemD Service (Optional — fallback if PM2 crashes)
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

### 12.3 Configure Fail2ban for Nginx
```bash
sudo cp /etc/fail2ban/jail.conf /etc/fail2ban/jail.local
sudo nano /etc/fail2ban/jail.local
```

Add:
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

## 13. SSL / Cloudflare Setup

### Option A: Cloudflare Full (Strict) — RECOMMENDED

1. In Cloudflare dashboard, set SSL/TLS encryption mode to **Full (Strict)**
2. Go to **SSL/TLS → Origin Server** and create an Origin Certificate
3. Copy the certificate and key to the server:
   ```bash
   sudo mkdir -p /etc/ssl/cloudflare
   sudo nano /etc/ssl/cloudflare/origin.pem      # Paste certificate
   sudo nano /etc/ssl/cloudflare/origin.key      # Paste private key
   sudo chmod 600 /etc/ssl/cloudflare/origin.key
   ```
4. Update Nginx config to point to these files:
   ```
   ssl_certificate /etc/ssl/cloudflare/origin.pem;
   ssl_certificate_key /etc/ssl/cloudflare/origin.key;
   ```
5. In Cloudflare DNS, set **Proxied (orange cloud)** for your domain

### Option B: Let's Encrypt (Standalone)

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
sudo certbot renew --dry-run
```

### Option C: Self-Signed (Development Only)
```bash
sudo openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout /etc/ssl/private/kes-lms.key \
  -out /etc/ssl/certs/kes-lms.crt \
  -subj "/CN=your-domain.com"
```

---

## 14. Post-Deployment Verification

### 14.1 Run Health Checks
```bash
# Basic health endpoint
curl https://your-domain.com/health

# Application health
curl https://your-domain.com/health/application

# Database health
curl https://your-domain.com/health/database

# Full system health (authenticated)
curl https://your-domain.com/api/v1/system/health \
  -H "Authorization: Bearer <admin-jwt-token>"
```

### 14.2 Run Provided Scripts
```bash
# Health check
bash /opt/kes-lms/scripts/health-check.sh

# Monitoring (runs checks every 5 seconds, 3 iterations)
bash /opt/kes-lms/scripts/monitor.sh
```

### 14.3 Verify PWA
```bash
# Check manifest
curl https://your-domain.com/manifest.json

# Check service worker
curl https://your-domain.com/sw.js

# Check VAPID public key
curl https://your-domain.com/api/v1/pwa/vapid-key
```

### 14.4 Test Critical Endpoints
```bash
# Login
curl -X POST https://your-domain.com/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

# Create backup (admin)
curl -X POST https://your-domain.com/api/v1/system/backups \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -H "X-CSRF-Token: <csrf>" \
  -d '{"type":"manual"}'
```

### 14.5 Verify Frontend Build
```bash
# In browser, navigate to https://your-domain.com
# You should see the login page

# Open DevTools → Application → Service Workers
# Verify SW is active

# Open DevTools → Application → Manifest
# Verify manifest loads

# Open DevTools → Lighthouse → Generate report
```

### 14.6 Set Up Cron Jobs
```bash
# Install crontab
crontab /opt/kes-lms/scripts/crontab

# Verify
crontab -l
```

---

## 15. Maintenance & Operations

### 15.1 Backup

**Automatic** (via cron): Runs daily at 2 AM, weekly Sunday 3 AM, monthly 1st 4 AM.

**Manual:**
```bash
# Full backup
bash /opt/kes-lms/scripts/backup.sh

# Database only
pg_dump -h localhost -U kes_lms -d kes_lms -F c -f /opt/kes-lms/backups/manual-$(date +%Y%m%d).dump
```

### 15.2 Restore
```bash
# Review script help
bash /opt/kes-lms/scripts/restore.sh

# Restore database from latest backup
bash /opt/kes-lms/scripts/restore.sh --database

# Full restore from specific backup
bash /opt/kes-lms/scripts/restore.sh --all --backup daily-2026-07-07
```

### 15.3 Deploy Updates
```bash
# Automated deployment
bash /opt/kes-lms/scripts/deploy.sh

# Or manually:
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
# Real-time monitoring
bash /opt/kes-lms/scripts/monitor.sh

# SSL certificate check
bash /opt/kes-lms/scripts/check-ssl.sh

# Health check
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
→ Set `JWT_ACCESS_SECRET` in `backend/.env`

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
# Check for missing env vars or module import errors
```

### Nginx 502 Bad Gateway
```bash
# Check if backend is running
pm2 status
curl http://localhost:5000/health

# Check Nginx error log
tail -f /var/log/nginx/kes-lms-error.log

# Verify Nginx proxy pass target matches backend port
sudo nginx -t
```

### Nginx 413 Request Entity Too Large
→ Increase `client_max_body_size` in Nginx config (default 100MB)

### PWA Not Installing
- HTTPS is required for PWA install prompt
- Check DevTools → Application → Manifest for errors
- Service Worker must register successfully

### Push Notifications Not Working
- VAPID keys must match between backend `.env` and generated keys
- Browser requires HTTPS for Push API
- Check browser notification permissions

### File Uploads Failing
```bash
# Check disk space
df -h

# Check upload directory permissions
ls -la /opt/kes-lms/uploads/
sudo chown -R deploy:deploy /opt/kes-lms/uploads
```

### Email Not Sending
```bash
# Test SMTP connectivity
nc -zv smtp.gmail.com 587

# Check if workers are running
pm2 logs kes-lms-backend | grep worker
# Workers should log: "Event bus listeners registered for queue processing"
```

### API Returns 403 Forbidden
- JWT token may be expired (login again)
- User role may not have permission for the endpoint
- CSRF token may be missing or expired

### High Memory Usage
```bash
pm2 monit
pm2 restart kes-lms-backend --max-memory-restart 2G   # Increase limit if needed
```

---

## Quick Reference Card

```bash
# ┌─────────────────────────────────────────────┐
# │              QUICK COMMANDS                 │
# ├─────────────────────────────────────────────┤
# │ Restart API    │ pm2 restart kes-lms-backend│
# │ View logs      │ pm2 logs kes-lms-backend   │
# │ Monitor        │ pm2 monit                  │
# │ Backup         │ bash scripts/backup.sh     │
# │ Restore        │ bash scripts/restore.sh    │
# │ Deploy         │ bash scripts/deploy.sh     │
# │ Health check   │ bash scripts/health-check  │
# │ Nginx test     │ sudo nginx -t              │
# │ Reload Nginx   │ sudo systemctl reload nginx│
# └─────────────────────────────────────────────┘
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
