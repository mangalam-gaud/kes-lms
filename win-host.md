# KES LMS v1.0 — Windows Hosting Guide

> **Target OS:** Windows Server 2022 / Windows 11 Pro  
> **Architecture:** bare-metal (no Docker, no Kubernetes)  
> **Stack:** Node.js 20, PostgreSQL 15+, Redis 7+, Nginx for Windows / IIS, PM2

---

## Table of Contents

1. [Server Requirements](#1-server-requirements)
2. [Install Dependencies](#2-install-dependencies)
3. [Configure Database](#3-configure-database)
4. [Configure Redis](#4-configure-redis)
5. [Clone & Build Application](#5-clone--build-application)
6. [Environment Configuration](#6-environment-configuration)
7. [Generate Secrets](#7-generate-secrets)
8. [Build & Deploy](#8-build--deploy)
9. [Configure Reverse Proxy](#9-configure-reverse-proxy)
10. [Configure PM2 as Windows Service](#10-configure-pm2-as-windows-service)
11. [Cloudflare Setup (Recommended)](#11-cloudflare-setup-recommended)
12. [Post-Deployment Verification](#12-post-deployment-verification)
13. [Maintenance & Operations](#13-maintenance--operations)
14. [Troubleshooting](#14-troubleshooting)
15. [Quick Reference Card](#quick-reference-card)
16. [File Locations](#file-locations)

---

## 1. Server Requirements

| Resource | Minimum | Recommended |
|---|---|---|
| CPU | 2 cores | 4 cores |
| RAM | 2 GB | 4 GB |
| Storage | 20 GB | 50 GB (SSD) |
| OS | Windows Server 2022 / Win 11 Pro | Windows Server 2022 |
| Network | Public IP | Static IP |

### Required Ports

| Port | Service | Purpose |
|---|---|---|
| 80 | Nginx / IIS | HTTP (redirect to HTTPS) |
| 443 | Nginx / IIS | HTTPS |
| 5432 | PostgreSQL | Database (internal only) |
| 6379 | Redis | Cache/Queue (internal only) |
| 5000 | Express | Backend API (internal only) |

### Windows Firewall Rules

```powershell
# Open HTTP/HTTPS ports
New-NetFirewallRule -DisplayName "HTTP-80" -Direction Inbound -Protocol TCP -LocalPort 80 -Action Allow
New-NetFirewallRule -DisplayName "HTTPS-443" -Direction Inbound -Protocol TCP -LocalPort 443 -Action Allow
```

---

## 2. Install Dependencies

### 2.1 Install Node.js 20

**Option A — winget (Windows 11 / Server 2025+):**
```powershell
winget install OpenJS.NodeJS.LTS
```

**Option B — Interactive Installer:**
1. Download the Windows installer (`.msi`) from [nodejs.org](https://nodejs.org/dist/latest-v20.x/)
2. Run the installer — ensure **"Add to PATH"** is checked

**Verify:**
```powershell
node -v   # Should show v20.x
npm -v    # Should show 10.x
```

### 2.2 Install PostgreSQL 15+

**Option A — winget (Windows 11 / Server 2025+):**
```powershell
winget install PostgreSQL.PostgreSQL.15
```

**Option B — Interactive Installer:**
1. Download from [enterprisedb.com/downloads/postgres-postgresql-downloads](https://www.enterprisedb.com/downloads/postgres-postgresql-downloads)
2. Run the installer
3. Set a password for the `postgres` user
4. Port: `5432`

**Option C — Chocolatey (if installed):**
```powershell
choco install postgresql15 --params '/Password:your-strong-password'
```

**Add PostgreSQL to PATH:**
```powershell
$env:Path += ";C:\Program Files\PostgreSQL\15\bin"
[Environment]::SetEnvironmentVariable("Path", $env:Path, [EnvironmentVariableTarget]::Machine)
```

### 2.3 Install Redis 7+

**Option A — winget (Windows 11 / Server 2025+):**
```powershell
winget install Redis.Redis
```

**Option B — Microsoft Archive (recommended):**
1. Download Redis MSI from [github.com/microsoftarchive/redis/releases](https://github.com/microsoftarchive/redis/releases)
2. Run the installer
3. Port: `6379`

**Option C — Chocolatey:**
```powershell
choco install redis-64
```

**Configure Redis password:**
1. Open `C:\Program Files\Redis\redis.windows-service.conf`
2. Uncomment and set: `requirepass your-redis-password`
3. Restart Redis: `Restart-Service Redis`

### 2.4 Install Nginx for Windows

**Option A — winget (Windows 11 / Server 2025+):**
```powershell
winget install Nginx.Nginx
```

**Option B — Manual download:**
1. Download from [nginx.org/en/download.html](https://nginx.org/en/download.html) (stable Windows version)
2. Extract to `C:\nginx`
3. Run:
   ```powershell
   C:\nginx\nginx.exe
   ```

**Install as Windows Service (optional):**
```powershell
# Using NSSM (Non-Sucking Service Manager)
choco install nssm
nssm install Nginx "C:\nginx\nginx.exe"
nssm start Nginx
```

### 2.5 Install Build Tools

**Option A — winget:**
```powershell
winget install "Visual Studio Build Tools"
winget install ffmpeg
```

**Option B — Manual:**
```powershell
# Visual Studio Build Tools (required for native modules like argon2)
# Download from: https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022
# During install, select "Desktop development with C++"

# ffmpeg
choco install ffmpeg

# Or download manually from gyan.dev/ffmpeg/builds/ and add to PATH
```

### 2.6 Install PM2 & Windows Service Wrapper

```powershell
npm install -g pm2
npm install -g pm2-windows-service
pm2-service-install
# Follow prompts — accept defaults (PM2 will run as a Windows service)
```

---

## 3. Configure Database

### 3.1 Create Database and User

```powershell
# Open SQL Shell (psql)
psql -U postgres
```

In PostgreSQL shell:
```sql
CREATE USER kes_lms WITH PASSWORD 'your-strong-password';
CREATE DATABASE kes_lms OWNER kes_lms;
GRANT ALL PRIVILEGES ON DATABASE kes_lms TO kes_lms;
\q
```

### 3.2 Configure PostgreSQL for Production

Edit `C:\Program Files\PostgreSQL\15\data\postgresql.conf`:

```ini
listen_addresses = 'localhost'
max_connections = 100
shared_buffers = 512MB
effective_cache_size = 1.5GB
maintenance_work_mem = 128MB
random_page_cost = 1.1
work_mem = 32MB
wal_buffers = 16MB
```

Restart:
```powershell
Restart-Service postgresql-15
```

---

## 4. Configure Redis

Edit `C:\Program Files\Redis\redis.windows-service.conf`:

```ini
bind 127.0.0.1
port 6379
maxmemory 256mb
maxmemory-policy allkeys-lru
loglevel notice
requirepass your-redis-password
```

Restart:
```powershell
Restart-Service Redis
```

---

## 5. Clone & Build Application

### 5.1 Create Application Directory

```powershell
New-Item -ItemType Directory -Path "C:\kes-lms" -Force
New-Item -ItemType Directory -Path "C:\kes-lms\uploads" -Force
New-Item -ItemType Directory -Path "C:\kes-lms\backups" -Force
New-Item -ItemType Directory -Path "C:\kes-lms\logs" -Force
New-Item -ItemType Directory -Path "C:\kes-lms\resources" -Force
New-Item -ItemType Directory -Path "C:\kes-lms\recordings" -Force
```

### 5.2 Clone Repository

```powershell
cd C:\kes-lms
git clone https://github.com/mangalam-gaud/kes-lms.git .
```

### 5.3 Install Backend Dependencies

```powershell
cd C:\kes-lms\backend
npm install
npx prisma generate
```

> **Note:** If `argon2` fails to compile, install Visual Studio Build Tools (section 2.5) or use:
> ```powershell
> npm install --build-from-source argon2
> ```

### 5.4 Install Frontend Dependencies

```powershell
cd C:\kes-lms\frontend
npm install
```

---

## 6. Environment Configuration

### 6.1 Backend Environment Variables

Create `C:\kes-lms\backend\.env`:

```env
NODE_ENV=production
PORT=5000
API_PREFIX=/api/v1
DATABASE_URL="postgresql://kes_lms:your-strong-password@localhost:5432/kes_lms?schema=public"
REDIS_URL="redis://:your-redis-password@localhost:6379"
JWT_ACCESS_SECRET="<generate below>"
JWT_REFRESH_SECRET="<generate below>"
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d
MAX_FAILED_LOGIN_ATTEMPTS=5
ACCOUNT_LOCK_DURATION_MINUTES=30
MAX_ACTIVE_SESSIONS=3
MAX_REMEMBERED_DEVICES=3
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
EMAIL_FROM=noreply@your-domain.com
CORS_ORIGIN=https://your-domain.com
AI_ENCRYPTION_KEY="<generate below>"
MAX_SAVED_AI_PROVIDERS=5
MAX_ACTIVE_AI_PROVIDERS=1
UPLOAD_PATH=C:\kes-lms\uploads
MAX_FILE_SIZE=104857600
RECORDING_PATH=C:\kes-lms\recordings
RECORDING_RESOLUTION=360p
BACKUP_PATH=C:\kes-lms\backups
BACKUP_ENCRYPTION_KEY="<generate below>"
COOKIE_SECRET="<generate below>"
COOKIE_DOMAIN=.your-domain.com
# Cloudflare Turnstile CAPTCHA (get from dashboard: Turnstile → Add Widget)
CLOUDFLARE_TURNSTILE_SITE_KEY="<from Cloudflare Turnstile widget>"
CLOUDFLARE_TURNSTILE_SECRET_KEY="<from Cloudflare Turnstile widget>"
VAPID_PUBLIC_KEY="<paste VAPID public key>"
VAPID_PRIVATE_KEY="<paste VAPID private key>"
VAPID_SUBJECT=mailto:admin@your-domain.com
```

### 6.2 Frontend Environment Variables

Create `C:\kes-lms\frontend\.env`:
```env
VITE_API_BASE_URL=/api/v1
```

---

## 7. Generate Secrets

Run in PowerShell:

```powershell
# Generate random hex strings using Node.js
node -e "console.log('JWT_ACCESS_SECRET=' + require('crypto').randomBytes(64).toString('hex'))"
node -e "console.log('JWT_REFRESH_SECRET=' + require('crypto').randomBytes(64).toString('hex'))"
node -e "console.log('AI_ENCRYPTION_KEY=' + require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log('BACKUP_ENCRYPTION_KEY=' + require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log('COOKIE_SECRET=' + require('crypto').randomBytes(64).toString('hex'))"

# VAPID Keys
npx web-push generate-vapid-keys
```

Copy each output value into the corresponding field in `backend\.env`.

---

## 8. Build & Deploy

### 8.1 Run Database Migrations

```powershell
cd C:\kes-lms\backend
npx prisma migrate dev --name init   # First time only
# OR
npx prisma migrate deploy            # Subsequent deployments
```

### 8.2 Build Backend

```powershell
cd C:\kes-lms\backend
npm run build
```

### 8.3 Build Frontend

```powershell
cd C:\kes-lms\frontend
npm run build
```

### 8.4 Start with PM2

```powershell
cd C:\kes-lms\backend
pm2 start dist/server.js --name kes-lms-backend `
  --max-memory-restart 1G `
  --log C:\kes-lms\logs\app.log `
  --error C:\kes-lms\logs\error.log `
  --merge-logs
pm2 save
```

> PM2 is already installed as a Windows service (step 2.6), so it will auto-start on boot.

---

## 9. Configure Reverse Proxy

### Option A: Nginx for Windows

Create `C:\nginx\conf\sites-available\kes-lms.conf` (or edit `C:\nginx\conf\nginx.conf` directly):

```nginx
worker_processes auto;
events {
    worker_connections 1024;
}

http {
    include mime.types;
    default_type application/octet-stream;
    sendfile on;
    keepalive_timeout 65;
    client_max_body_size 100M;

    # Redirect HTTP to HTTPS
    server {
        listen 80;
        server_name your-domain.com;
        return 301 https://$host$request_uri;
    }

    # HTTPS server
    server {
        listen 443 ssl;
        server_name your-domain.com;

ssl_certificate C:/ssl/certificate.pem;
ssl_certificate_key C:/ssl/private.key;
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers HIGH:!aNULL:!MD5;

        # Static files (frontend)
        location / {
            root C:/kes-lms/frontend/dist;
            try_files $uri $uri/ /index.html;
            add_header Service-Worker-Allowed /;
        }

        # API proxy
        location /api/ {
            proxy_pass http://localhost:5000;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_cache_bypass $http_upgrade;
        }

        # Health endpoint
        location /health {
            proxy_pass http://localhost:5000;
            proxy_http_version 1.1;
            proxy_set_header Host $host;
        }

        # PWA assets
        location /manifest.json {
            root C:/kes-lms/frontend/dist;
        }
        location /sw.js {
            root C:/kes-lms/frontend/dist;
        }
    }
}
```

Test and reload:
```powershell
C:\nginx\nginx.exe -t
C:\nginx\nginx.exe -s reload
```

### Option B: IIS with URL Rewrite

1. Open **IIS Manager**
2. Add a new site:
   - **Site name:** `KES-LMS`
   - **Physical path:** `C:\kes-lms\frontend\dist`
   - **Binding:** HTTP on port 80, hostname your-domain.com

3. Install **URL Rewrite** module (download from [iis.net](https://www.iis.net/downloads/microsoft/url-rewrite))

4. Add a `web.config` in `C:\kes-lms\frontend\dist`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <!-- SPA fallback: serve index.html for all non-file routes -->
        <rule name="SPA Fallback" stopProcessing="true">
          <match url=".*" />
          <conditions>
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
          </conditions>
          <action type="Rewrite" url="/index.html" />
        </rule>
        <!-- API proxy -->
        <rule name="API Proxy" stopProcessing="true">
          <match url="^api/(.*)" />
          <action type="Rewrite" url="http://localhost:5000/api/{R:1}" />
        </rule>
      </rules>
    </rewrite>
    <staticContent>
      <mimeMap fileExtension=".json" mimeType="application/json" />
    </staticContent>
  </system.webServer>
</configuration>
```

5. Install **Application Request Routing (ARR)** from [iis.net](https://www.iis.net/downloads/microsoft/application-request-routing)
6. Enable proxy in ARR: ARR Cache → Server Proxy Settings → **Enable proxy**
7. Add HTTPS binding with certificate in IIS Manager

---

## 10. Configure PM2 as Windows Service

If you did not install `pm2-windows-service` in step 2.6, configure now:

```powershell
# Install the service wrapper
npm install -g pm2-windows-service
pm2-service-install

# Follow the prompts:
# - Set PM2_HOME: C:\kes-lms\.pm2
# - Start on boot: Yes

# Verify PM2 service is running
Get-Service pm2
```

### PM2 Commands for Operations

```powershell
pm2 status                    # List all processes
pm2 logs kes-lms-backend      # View logs
pm2 monit                     # Resource monitor
pm2 restart kes-lms-backend   # Restart
pm2 stop kes-lms-backend      # Stop
pm2 delete kes-lms-backend    # Remove from PM2
```

---

## 11. Cloudflare Setup (Recommended)

> ⚠️ **This project is designed to run behind Cloudflare.**  
> All instructions below assume Cloudflare is your DNS, SSL, CDN, and security provider.

### 11.1 DNS Configuration

1. Cloudflare dashboard → **DNS → Records**
2. Add **A record**: `your-domain.com` → your server IP (proxy enabled ☁️)
3. Add **A record**: `www.your-domain.com` → your server IP (proxy enabled ☁️)

### 11.2 SSL/TLS: Full (Strict)

1. Cloudflare dashboard → **SSL/TLS**
2. Set encryption mode to **Full (Strict)**

### 11.3 Origin Certificate (Server-Side SSL)

1. Cloudflare dashboard → **SSL/TLS → Origin Server**
2. Click **Create Certificate** (RSA 2048, 15 years, your-domain.com + *.your-domain.com)
3. Save the **Origin Certificate** and **Private Key** to:
   - `C:\ssl\origin.pem`
   - `C:\ssl\origin.key`

**Nginx config reference:**
```nginx
ssl_certificate C:/ssl/origin.pem;
ssl_certificate_key C:/ssl/origin.key;
ssl_client_certificate C:/ssl/origin.pem;
ssl_verify_client on;
```

**IIS config reference:**
1. Open IIS Manager
2. Select server node → **Server Certificates**
3. **Import** → select `C:\ssl\origin.pfx` (convert .pem to .pfx via OpenSSL if needed)
4. Bind the certificate to your site's HTTPS binding

### 11.4 Real Visitor IP (Important!)

Cloudflare proxies requests — your server will see Cloudflare IPs, not real users.

**Nginx for Windows:** Add to `nginx.conf`:
```nginx
set_real_ip_from 173.245.48.0/20;
set_real_ip_from 103.21.244.0/22;
# ... all Cloudflare IPs from https://www.cloudflare.com/ips/
real_ip_header CF-Connecting-IP;
```

**IIS:** Install the **Cloudflare IP Rewrite** extension or configure `ARR` to read `CF-Connecting-IP` header.

### 11.5 Cloudflare Turnstile CAPTCHA

Turnstile is Cloudflare's privacy-first CAPTCHA (no checkbox, no tracking).

**Step 1 — Create a widget:**
1. Cloudflare dashboard → **Turnstile**
2. **Add Widget** → Name: `KES LMS Login`, Domain: `your-domain.com`
3. Mode: **Invisible** (recommended) or Managed
4. Copy the **Site Key** and **Secret Key**

**Step 2 — Add to `.env`:**
```env
CLOUDFLARE_TURNSTILE_SITE_KEY="0x4AA... (Site Key from Cloudflare)"
CLOUDFLARE_TURNSTILE_SECRET_KEY="0x4AA... (Secret Key from Cloudflare)"
```

**How it works:**
- Login page loads Turnstile (invisible mode)
- On submit, Cloudflare issues a token
- Backend validates at `https://challenges.cloudflare.com/turnstile/v0/siteverify`
- Invalid tokens are rejected

### 11.6 Web Application Firewall (WAF)

1. Cloudflare dashboard → **Security → WAF**
2. Enable:
   - **Bot Fight Mode** — blocks known bots
   - **Browser Integrity Check** — blocks fake user-agents
   - **Rate Limiting** — e.g. 100 requests/10s on `/api/v1/auth/login`
   - **Security Level**: Medium or High

### 11.7 Let's Encrypt (without Cloudflare)

Only if you are **not** using Cloudflare:

```powershell
choco install win-acme
wacs.exe --manual
```

### 11.8 Self-Signed (Development Only)

```powershell
New-SelfSignedCertificate -DnsName "your-domain.com" -CertStoreLocation "cert:\LocalMachine\My"
```

---

## 12. Post-Deployment Verification

### 12.1 Health Checks

```powershell
# Basic health endpoint
curl https://your-domain.com/health

# Application health
curl https://your-domain.com/health/application

# Database health
curl https://your-domain.com/health/database

# Full system health (JWT required)
curl https://your-domain.com/api/v1/system/health `
  -Headers @{ Authorization = "Bearer <admin-jwt-token>" }
```

### 12.2 Verify PWA

```powershell
curl https://your-domain.com/manifest.json
curl https://your-domain.com/sw.js
curl https://your-domain.com/api/v1/pwa/vapid-key
```

### 12.3 Test Critical Endpoints

```powershell
# Login
$body = @{ username = "admin"; password = "admin123" } | ConvertTo-Json
curl -X POST https://your-domain.com/api/v1/auth/login `
  -Headers @{ "Content-Type" = "application/json" } `
  -Body $body

# Create backup
curl -X POST https://your-domain.com/api/v1/system/backups `
  -Headers @{ Authorization = "Bearer <token>"; "Content-Type" = "application/json"; "X-CSRF-Token" = "<csrf>" } `
  -Body '{"type":"manual"}'
```

### 12.4 Verify Frontend

Open `https://your-domain.com` in a browser. Verify:
- Login page loads
- DevTools → Application → Service Workers: SW is active
- DevTools → Application → Manifest: manifest loads
- Lighthouse PWA audit passes

### 12.5 Set Up Scheduled Tasks

Create scheduled tasks via Task Scheduler:

```powershell
# Daily backup at 2 AM
$action = New-ScheduledTaskAction -Execute "powershell.exe" `
  -Argument "-NoProfile -ExecutionPolicy Bypass -File C:\kes-lms\scripts\backup.ps1"
$trigger = New-ScheduledTaskTrigger -Daily -At 02:00
Register-ScheduledTask -TaskName "KES-LMS-Backup-Daily" -Action $action -Trigger $trigger

# Weekly backup Sunday 3 AM
$trigger = New-ScheduledTaskTrigger -Weekly -WeeksInterval 1 -DaysOfWeek Sunday -At 03:00
Register-ScheduledTask -TaskName "KES-LMS-Backup-Weekly" -Action $action -Trigger $trigger
```

---

## 13. Maintenance & Operations

### 13.1 Backup

**Automatic:** Via Windows Task Scheduler (daily 2 AM, weekly Sun 3 AM).

**Manual:**
```powershell
# Database backup
pg_dump -h localhost -U kes_lms -d kes_lms -F c `
  -f "C:\kes-lms\backups\manual-$(Get-Date -Format yyyyMMdd).dump"

# Full backup (if backup.ps1 script exists)
powershell -File C:\kes-lms\scripts\backup.ps1
```

### 13.2 Restore

```powershell
# Database restore
pg_restore -h localhost -U kes_lms -d kes_lms -F c `
  "C:\kes-lms\backups\daily-2026-07-07.dump"
```

### 13.3 Deploy Updates

```powershell
cd C:\kes-lms
git pull origin main
cd backend && npm install && npx prisma generate && npx prisma migrate deploy && npm run build
cd ../frontend && npm install && npm run build
pm2 restart kes-lms-backend
```

### 13.4 Monitoring

```powershell
pm2 monit                     # Real-time CPU/memory
pm2 logs kes-lms-backend      # Streaming logs
Get-Service postgresql-15     # Check PostgreSQL service
Get-Service Redis             # Check Redis service
Get-Service pm2               # Check PM2 service
```

### 13.5 Logs

| Log | Path |
|---|---|
| Application | `C:\kes-lms\logs\app.log` |
| Application errors | `C:\kes-lms\logs\error.log` |
| Nginx | `C:\nginx\logs\` |
| PostgreSQL | `C:\Program Files\PostgreSQL\15\data\log\` |

### 13.6 Maintenance Schedule

| Frequency | Task |
|---|---|
| Daily | Verify backups in `C:\kes-lms\backups\`, check disk space |
| Weekly | Review error logs, run Windows Update |
| Monthly | SSL renewal, database reindex, test restore |

---

## 14. Troubleshooting

### Server Won't Start
```
Error: Missing required environment variable: JWT_ACCESS_SECRET
```
→ Set the missing variable in `backend\.env`

### Database Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```
```powershell
Get-Service postgresql-15
Start-Service postgresql-15
Get-EventLog -LogName Application -Source "postgres" -Newest 10
```

### Redis Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:6379
```
```powershell
Get-Service Redis
Start-Service Redis
redis-cli ping   # Should reply PONG
```

### PM2 Process Not Starting
```powershell
pm2 logs kes-lms-backend --lines 50
```

### Nginx 502 Bad Gateway
```powershell
curl http://localhost:5000/health
C:\nginx\nginx.exe -t
# Check C:\nginx\logs\error.log
```

### Nginx 413 Request Entity Too Large
→ Increase `client_max_body_size` in `nginx.conf`

### PWA Not Installing
- HTTPS is required for PWA install prompt
- Check DevTools → Application → Manifest for errors
- Service Worker must register successfully

### Push Notifications Not Working
- VAPID keys must match between backend `.env` and generated keys
- Browser requires HTTPS for Push API
- Check browser notification permissions

### File Uploads Failing
```powershell
Get-PSDrive C | Select-Object Used, Free
Get-ChildItem C:\kes-lms\uploads
```

### Email Not Sending
```powershell
# Test SMTP connectivity
Test-NetConnection smtp.gmail.com -Port 587

# Check worker logs
pm2 logs kes-lms-backend | Select-String "worker"
```

### API Returns 403 Forbidden
- JWT token may be expired (login again)
- User role may not have permission for the endpoint
- CSRF token may be missing or expired

### High Memory Usage
```powershell
pm2 monit
pm2 restart kes-lms-backend --max-memory-restart 2G
```

### Argon2 Native Module Fails
```
Error: The specified module could not be found.
```
→ Install Visual Studio Build Tools with C++ workload, then:
```powershell
cd C:\kes-lms\backend
npm rebuild argon2 --build-from-source
```

---

## Quick Reference Card

```powershell
# Restart API          │ pm2 restart kes-lms-backend
# View logs            │ pm2 logs kes-lms-backend
# Monitor              │ pm2 monit
# Backup (manual)      │ pg_dump -U kes_lms -d kes_lms -F c ...
# Deploy update        │ git pull + npm install + npm run build + pm2 restart
# Nginx test           │ C:\nginx\nginx.exe -t
# Reload Nginx         │ C:\nginx\nginx.exe -s reload
# Check PostgreSQL     │ Get-Service postgresql-15
# Check Redis          │ Get-Service Redis
```

---

## File Locations

| Item | Path |
|---|---|
| Application root | `C:\kes-lms\` |
| Backend | `C:\kes-lms\backend\` |
| Frontend build | `C:\kes-lms\frontend\dist\` |
| Uploads | `C:\kes-lms\uploads\` |
| Backups | `C:\kes-lms\backups\` |
| Logs | `C:\kes-lms\logs\` |
| Nginx config | `C:\nginx\conf\nginx.conf` |
| Nginx install | `C:\nginx\` |
| PostgreSQL data | `C:\Program Files\PostgreSQL\15\data\` |
| Redis config | `C:\Program Files\Redis\redis.windows-service.conf` |

---

> **KES LMS v1.0** — K.E.S. Shroff College  
> Last updated: July 7, 2026
