#!/bin/bash
# KES LMS - Security Hardening Script
# Run as root: sudo bash scripts/security-hardening.sh

set -euo pipefail

echo "=== KES LMS Security Hardening ==="
echo "Started: $(date)"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log() { echo -e "${GREEN}[OK]${NC} $1"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
err() { echo -e "${RED}[ERR]${NC} $1"; }

if [ "$(id -u)" -ne 0 ]; then
    err "This script must be run as root"
    exit 1
fi

# 1. SSH Hardening
echo "--- SSH Hardening ---"
sed -i 's/^#PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
sed -i 's/^PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
sed -i 's/^#PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
sed -i 's/^PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
sed -i 's/^#MaxAuthTries.*/MaxAuthTries 3/' /etc/ssh/sshd_config
sed -i 's/^MaxAuthTries.*/MaxAuthTries 3/' /etc/ssh/sshd_config
sed -i 's/^#ClientAliveInterval.*/ClientAliveInterval 300/' /etc/ssh/sshd_config
sed -i 's/^#ClientAliveCountMax.*/ClientAliveCountMax 2/' /etc/ssh/sshd_config
sed -i 's/^#Protocol.*/Protocol 2/' /etc/ssh/sshd_config

# Restart SSH
systemctl restart sshd || systemctl restart ssh
log "SSH hardened (root login disabled, key auth only)"

# 2. Firewall
echo "--- Firewall ---"
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp comment 'SSH'
ufw allow 80/tcp comment 'HTTP'
ufw allow 443/tcp comment 'HTTPS'
ufw --force enable
log "Firewall enabled (22, 80, 443 only)"

# 3. File Permissions
echo "--- File Permissions ---"
APP_DIR="/opt/kes-lms"

if [ -d "$APP_DIR" ]; then
    find "$APP_DIR/backend" -type d -exec chmod 755 {} \;
    find "$APP_DIR/backend" -type f -exec chmod 644 {} \;
    chmod 700 "$APP_DIR/backend/.env" 2>/dev/null || true
    chmod 750 "$APP_DIR"/{uploads,resources,recordings,backups}
    chown -R kes-lms:kes-lms "$APP_DIR" 2>/dev/null || true
    log "File permissions set"
fi

# 4. Disable unused services
echo "--- Disabling Unused Services ---"
for svc in avahi-daemon cups bluetooth whoopsie; do
    systemctl disable "$svc" 2>/dev/null && log "Disabled $svc" || true
done

# 5. Kernel hardening
echo "--- Kernel Hardening ---"
cat >> /etc/sysctl.d/99-kes-lms-security.conf <<'EOF'
# IP Spoofing protection
net.ipv4.conf.all.rp_filter = 1
net.ipv4.conf.default.rp_filter = 1

# Ignore ICMP redirects
net.ipv4.conf.all.accept_redirects = 0
net.ipv4.conf.default.accept_redirects = 0
net.ipv6.conf.all.accept_redirects = 0
net.ipv6.conf.default.accept_redirects = 0

# Ignore source routed packets
net.ipv4.conf.all.accept_source_route = 0
net.ipv6.conf.all.accept_source_route = 0

# SYN flood protection
net.ipv4.tcp_syncookies = 1
net.ipv4.tcp_syn_retries = 2
net.ipv4.tcp_synack_retries = 2
EOF

sysctl -p /etc/sysctl.d/99-kes-lms-security.conf
log "Kernel hardened"

# 6. Install and configure fail2ban
echo "--- Fail2ban ---"
if command -v fail2ban-client &>/dev/null; then
    cat > /etc/fail2ban/jail.local <<'EOF'
[DEFAULT]
bantime = 3600
findtime = 600
maxretry = 5

[sshd]
enabled = true
port = 22
maxretry = 3
bantime = 3600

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
fi

# 7. Automatic security updates
echo "--- Automatic Updates ---"
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Download-Upgradeable-Packages "1";
APT::Periodic::AutocleanInterval "7";
APT::Periodic::Unattended-Upgrade "1";
EOF
log "Automatic security updates configured"

# 8. Audit system accounts
echo "--- Audit ---"
ACCOUNTS_WITH_UID0=$(awk -F: '($3 == 0) {print $1}' /etc/passwd)
if [ "$ACCOUNTS_WITH_UID0" != "root" ]; then
    warn "Non-root accounts with UID 0: $ACCOUNTS_WITH_UID0"
fi

EMPTY_PASSWORDS=$(awk -F: '($2 == "") {print $1}' /etc/shadow 2>/dev/null || true)
if [ -n "$EMPTY_PASSWORDS" ]; then
    warn "Accounts with empty passwords: $EMPTY_PASSWORDS"
fi

log "System audit completed"

echo ""
log "=== Security Hardening Complete ==="
echo "Review the following if not yet done:"
echo "  1. Set up SSH key authentication"
echo "  2. Configure Cloudflare for DDoS protection"
echo "  3. Set up CrowdSec for additional WAF"
echo "  4. Review /var/log/auth.log for unauthorized access"
echo "Finished: $(date)"
