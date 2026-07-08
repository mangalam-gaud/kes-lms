#!/bin/bash
# KES LMS - Rollback Script
# Rollback to previous deployment
# Usage: ./scripts/rollback.sh

set -euo pipefail

APP_DIR="/opt/kes-lms"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
ROLLBACK_LOG="$APP_DIR/logs/rollback-$TIMESTAMP.log"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log() { echo -e "${GREEN}[$(date +%H:%M:%S)]${NC} $1" | tee -a "$ROLLBACK_LOG"; }
err() { echo -e "${RED}[$(date +%H:%M:%S)]${NC} $1" | tee -a "$ROLLBACK_LOG"; exit 1; }

CURRENT_VERSION_FILE="$APP_DIR/current-version.txt"
PREVIOUS_VERSION_FILE="$APP_DIR/previous-version.txt"

log "=== KES LMS Rollback Started ==="

# Check for previous version
if [ ! -f "$PREVIOUS_VERSION_FILE" ]; then
    err "No previous version found for rollback"
fi

PREVIOUS_VERSION=$(cat "$PREVIOUS_VERSION_FILE")
BACKUP_DIR="$APP_DIR/backups/deployments/$PREVIOUS_VERSION"

if [ ! -d "$BACKUP_DIR" ]; then
    err "Previous deployment backup not found: $BACKUP_DIR"
fi

log "Rolling back to version: $PREVIOUS_VERSION"

# Restore backend
log "Restoring backend..."
if [ -d "$BACKUP_DIR/backend" ]; then
    rsync -a --delete "$BACKUP_DIR/backend/" "$APP_DIR/backend/"
    log "Backend restored"
fi

# Restore frontend
log "Restoring frontend..."
if [ -d "$BACKUP_DIR/frontend" ]; then
    rsync -a --delete "$BACKUP_DIR/frontend/" "$APP_DIR/frontend/"
    log "Frontend restored"
fi

# Restart services
log "Restarting services..."
pm2 startOrReload "$APP_DIR/deploy/pm2/ecosystem.config.js" --env production 2>&1 | tee -a "$ROLLBACK_LOG"
log "Services restarted"

# Health checks
sleep 5
HEALTH_CHECK=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:5000/health 2>&1 || echo "000")
if [ "$HEALTH_CHECK" = "200" ]; then
    log "Health check passed after rollback"
else
    err "Health check failed after rollback (HTTP $HEALTH_CHECK)"
fi

# Update version files
cp "$CURRENT_VERSION_FILE" "${CURRENT_VERSION_FILE}.bak"
echo "$PREVIOUS_VERSION" > "$CURRENT_VERSION_FILE"
rm -f "$PREVIOUS_VERSION_FILE"

log "=== Rollback Complete ==="
log "Rolled back to version: $PREVIOUS_VERSION"
log "Log: $ROLLBACK_LOG"
