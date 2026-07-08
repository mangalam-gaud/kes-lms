#!/bin/bash
# KES LMS - Restore Script
# Restore from a backup file
# Usage: ./scripts/restore.sh <backup-file> [components...]
# Components: database, uploads, resources, recordings, config (default: all)

set -euo pipefail

APP_DIR="/opt/kes-lms"
BACKUP_FILE="${1:-}"
RESTORE_COMPONENTS="${2:-all}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
RESTORE_DIR="/tmp/kes-lms-restore-$TIMESTAMP"
RESTORE_LOG="$APP_DIR/logs/restore-$TIMESTAMP.log"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log() { echo -e "${GREEN}[$(date +%H:%M:%S)]${NC} $1" | tee -a "$RESTORE_LOG"; }
err() { echo -e "${RED}[$(date +%H:%M:%S)]${NC} $1" | tee -a "$RESTORE_LOG"; exit 1; }

cleanup() { rm -rf "$RESTORE_DIR" 2>/dev/null || true; }
trap cleanup EXIT

# Validate
if [ -z "$BACKUP_FILE" ]; then
    err "Usage: $0 <backup-file> [components...]"
fi

if [ ! -f "$BACKUP_FILE" ]; then
    err "Backup file not found: $BACKUP_FILE"
fi

log "=== KES LMS Restore Started ==="
log "Backup file: $BACKUP_FILE"
log "Components: $RESTORE_COMPONENTS"

# 1. Validate backup
log "Validating backup file..."
tar -tzf "$BACKUP_FILE" > /dev/null 2>&1 || err "Invalid backup file"
log "Backup file validated"

# 2. Extract backup
log "Extracting backup..."
mkdir -p "$RESTORE_DIR"
tar -xzf "$BACKUP_FILE" -C "$RESTORE_DIR"
BACKUP_CONTENT_DIR=$(ls "$RESTORE_DIR" | head -1)
RESTORE_DATA_DIR="$RESTORE_DIR/$BACKUP_CONTENT_DIR"
log "Backup extracted to $RESTORE_DATA_DIR"

# 3. Restore database
if [ "$RESTORE_COMPONENTS" = "all" ] || [[ "$RESTORE_COMPONENTS" == *"database"* ]]; then
    log "Restoring database..."
    if [ -f "$RESTORE_DATA_DIR/database.dump" ]; then
        pg_restore -c -d "$DATABASE_URL" "$RESTORE_DATA_DIR/database.dump" 2>&1 | tee -a "$RESTORE_LOG" || warn "Database restore had warnings"
        log "Database restored from pg_dump"
    elif [ -f "$RESTORE_DATA_DIR/database.sql" ]; then
        mysql -u root -p < "$RESTORE_DATA_DIR/database.sql" 2>&1 | tee -a "$RESTORE_LOG" || warn "MySQL restore had warnings"
        log "Database restored from MySQL dump"
    else
        warn "No database dump found in backup"
    fi
fi

# 4. Restore uploads
if [ "$RESTORE_COMPONENTS" = "all" ] || [[ "$RESTORE_COMPONENTS" == *"uploads"* ]]; then
    if [ -f "$RESTORE_DATA_DIR/uploads.tar.gz" ]; then
        log "Restoring uploads..."
        tar -xzf "$RESTORE_DATA_DIR/uploads.tar.gz" -C "$APP_DIR"
        log "Uploads restored"
    fi
fi

# 5. Restore resources
if [ "$RESTORE_COMPONENTS" = "all" ] || [[ "$RESTORE_COMPONENTS" == *"resources"* ]]; then
    if [ -f "$RESTORE_DATA_DIR/resources.tar.gz" ]; then
        log "Restoring resources..."
        tar -xzf "$RESTORE_DATA_DIR/resources.tar.gz" -C "$APP_DIR"
        log "Resources restored"
    fi
fi

# 6. Restore recordings
if [ "$RESTORE_COMPONENTS" = "all" ] || [[ "$RESTORE_COMPONENTS" == *"recordings"* ]]; then
    if [ -f "$RESTORE_DATA_DIR/recordings.tar.gz" ]; then
        log "Restoring recordings..."
        tar -xzf "$RESTORE_DATA_DIR/recordings.tar.gz" -C "$APP_DIR"
        log "Recordings restored"
    fi
fi

# 7. Restore config
if [ "$RESTORE_COMPONENTS" = "all" ] || [[ "$RESTORE_COMPONENTS" == *"config"* ]]; then
    if [ -f "$RESTORE_DATA_DIR/env.backup" ]; then
        log "Restoring configuration..."
        cp "$RESTORE_DATA_DIR/env.backup" "$APP_DIR/backend/.env.restored"
        log "Config restored to $APP_DIR/backend/.env.restored (review before replacing)"
    fi
fi

# 8. Set permissions
log "Setting permissions..."
chown -R kes-lms:kes-lms "$APP_DIR"/{uploads,resources,recordings} 2>/dev/null || true
log "Permissions set"

# 9. Restart services
log "Restarting services..."
pm2 restart kes-lms-backend 2>&1 | tee -a "$RESTORE_LOG" || warn "PM2 restart failed"
log "Services restarted"

# 10. Health check
sleep 5
HEALTH_CHECK=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:5000/health 2>&1 || echo "000")
if [ "$HEALTH_CHECK" = "200" ]; then
    log "Health check passed after restore"
else
    warn "Health check failed (HTTP $HEALTH_CHECK)"
fi

log "=== Restore Complete ==="
log "Log file: $RESTORE_LOG"
