#!/bin/bash
# KES LMS - Server Setup Script
# Debian/Ubuntu Server Initial Configuration
# Run as root: sudo bash scripts/setup-server.sh

set -euo pipefail

echo "=== KES LMS Server Setup ==="
echo "Started: $(date)"

# Configuration
APP_USER="kes-lms"
APP_DIR="/opt/kes-lms"
DOMAIN="${DOMAIN:-lms.kesshroffcollege.edu}"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log() { echo -e "${GREEN}[OK]${NC} $1"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
err() { echo -e "${RED}[ERR]${NC} $1"; }

# Check root
if [ "$(id -u)" -ne 0 ]; then
    err "This script must be run as root"
    exit 1
fi

# 1. Update system
echo "Updating system packages..."
apt update && apt upgrade -y
log "System updated"

# 2. Install dependencies
echo "Installing dependencies..."
apt install -y \
    curl wget gnupg \
    nginx \
    certbot python3-certbot-nginx \
    postgresql postgresql-contrib \
    redis-server \
    build-essential \
    git \
    htop \
    net-tools \
    ufw \
    fail2ban \
    logrotate \
    p7zip-full \
    unzip

log "Dependencies installed"

# 3. Install Node.js
echo "Installing Node.js 20.x..."
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs
npm install -g pm2
log "Node.js $(node -v) installed"
log "PM2 $(pm2 -v) installed"

# 4. Create application user
echo "Creating application user..."
if ! id -u "$APP_USER" &>/dev/null; then
    useradd -r -m -d "$APP_DIR" -s /bin/bash "$APP_USER"
    log "User $APP_USER created"
else
    log "User $APP_USER already exists"
fi

# 5. Create directory structure
echo "Creating directory structure..."
mkdir -p "$APP_DIR"/{frontend,backend,uploads,resources,recordings,backups,logs/{nginx,pm2,backups,applications},scripts,monitoring}
mkdir -p "$APP_DIR"/backend/src
mkdir -p /etc/nginx/sites-available
log "Directory structure created"

# 6. Set permissions
chown -R "$APP_USER:$APP_USER" "$APP_DIR"
chmod 750 "$APP_DIR"/{uploads,resources,recordings,backups}
chmod 700 "$APP_DIR"/backend/src
log "Permissions set"

# 7. Configure firewall
echo "Configuring firewall..."
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp comment 'SSH'
ufw allow 80/tcp comment 'HTTP'
ufw allow 443/tcp comment 'HTTPS'
ufw --force enable
log "Firewall configured"

# 8. Configure fail2ban
echo "Configuring fail2ban..."
cat > /etc/fail2ban/jail.local <<'EOF'
[DEFAULT]
bantime = 3600
findtime = 600
maxretry = 5

[sshd]
enabled = true
port = 22
maxretry = 3

[nginx-http-auth]
enabled = true

[kes-lms-login]
enabled = true
port = http,https
filter = kes-lms-login
logpath = /opt/kes-lms/logs/nginx/access.log
maxretry = 5
findtime = 600
bantime = 1800
EOF

cat > /etc/fail2ban/filter.d/kes-lms-login.conf <<'EOF'
[Definition]
failregex = ^<HOST>.*POST /api/v1/auth/login.* 401
ignoreregex =
EOF

systemctl restart fail2ban
log "Fail2ban configured"

# 9. Optimize system
echo "Optimizing system..."
cat >> /etc/sysctl.conf <<'EOF'

# KES LMS Optimizations
net.core.somaxconn = 65535
net.ipv4.tcp_max_syn_backlog = 65535
net.ipv4.tcp_fin_timeout = 30
net.ipv4.tcp_tw_reuse = 1
net.ipv4.tcp_keepalive_time = 300
vm.swappiness = 10
fs.file-max = 100000
EOF

sysctl -p
log "System optimized"

# 10. Configure PostgreSQL
echo "Configuring PostgreSQL..."
if [ -f /etc/postgresql/*/main/postgresql.conf ]; then
    PG_CONF=$(ls /etc/postgresql/*/main/postgresql.conf | head -1)
    sed -i "s/#listen_addresses = 'localhost'/listen_addresses = 'localhost'/" "$PG_CONF"
    sed -i "s/#wal_level = replica/wal_level = minimal/" "$PG_CONF"
    sed -i "s/#max_wal_size = 1GB/max_wal_size = 512MB/" "$PG_CONF"
    sed -i "s/#min_wal_size = 80MB/min_wal_size = 256MB/" "$PG_CONF"

    PG_HBA=$(ls /etc/postgresql/*/main/pg_hba.conf | head -1)
    systemctl restart postgresql
    log "PostgreSQL configured"
else
    warn "PostgreSQL config not found - configure manually"
fi

# 11. Configure Redis
echo "Configuring Redis..."
sed -i 's/# maxmemory-policy noeviction/maxmemory-policy allkeys-lru/' /etc/redis/redis.conf
sed -i 's/# maxmemory <bytes>/maxmemory 512mb/' /etc/redis/redis.conf
systemctl restart redis-server
log "Redis configured"

# 12. Enable PM2 startup
pm2 startup systemd -u "$APP_USER" --hp "$APP_DIR"
log "PM2 startup enabled"

# 13. Setup Nginx
echo "Setting up Nginx..."
rm -f /etc/nginx/sites-enabled/default
log "Nginx ready for configuration"

# 14. Configure automatic security updates
echo "Configuring automatic updates..."
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Download-Upgradeable-Packages "1";
APT::Periodic::AutocleanInterval "7";
APT::Periodic::Unattended-Upgrade "1";
EOF
log "Automatic security updates configured"

echo ""
log "=== Server setup complete ==="
echo "Next steps:"
echo "  1. Deploy application code to $APP_DIR"
echo "  2. Copy deploy/nginx/kes-lms.conf to /etc/nginx/sites-available/"
echo "  3. Create systemd service from deploy/systemd/kes-lms-backend.service"
echo "  4. Set up PostgreSQL database and user"
echo "  5. Configure environment variables"
echo "  6. Run: sudo ln -s /etc/nginx/sites-available/kes-lms /etc/nginx/sites-enabled/"
echo "  7. Run: npx prisma migrate deploy"
echo "  8. Run: pm2 start deploy/pm2/ecosystem.config.js --env production"
echo "Finished: $(date)"
