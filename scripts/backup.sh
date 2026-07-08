#!/bin/bash
# KES LMS - Backup Script
# Creates backups of database, uploads, resources, recordings, and config
# Usage: ./scripts/backup.sh [type]  (type: daily|weekly|monthly|manual)

set -euo pipefail

APP_DIR="/opt/kes-lms"
BACKUP_ROOT="$APP_DIR/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_TYPE="${1:-daily}"
BACKUP_DIR="$BACKUP_ROOT/$BACKUP_TYPE-$TIMESTAMP"
BACKUP_FILE="$BACKUP_ROOT/$BACKUP_TYPE-$TIMESTAMP.tar.gz"
BACKUP_LOG="$BACKUP_ROOT/logs/backup-$TIMESTAMP.log"

mkdir -p "$BACKUP_ROOT"/logs

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log() { echo -e "${GREEN}[$(date +%H:%M:%S)]${NC} $1" | tee -a "$BACKUP_LOG"; }
warn() { echo -e "${YELLOW}[$(date +%H:%M:%S)]${NC} $1" | tee -a "$BACKUP_LOG"; }
err() { echo -e "${RED}[$(date +%H:%M:%S)]${NC} $1" | tee -a "$BACKUP_LOG"; exit 1; }

cleanup() { rm -rf "$BACKUP_DIR" 2>/dev/null || true; }
trap cleanup EXIT

log "=== KES LMS Backup Started ==="
log "Type: $BACKUP_TYPE"
log "Timestamp: $TIMESTAMP"

mkdir -p "$BACKUP_DIR"

# 1. Database backup
log "Backing up database..."
if [ -n "${DATABASE_URL:-}" ]; then
    DB_HOST=$(echo "$DATABASE_URL" | sed -n 's/.*@\(.*\):.*/\1/p')
    DB_PORT=$(echo "$DATABASE_URL" | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')
    DB_NAME=$(echo "$DATABASE_URL" | sed -n 's/.*\/\([^?]*\).*/\1/p')
    DB_USER=$(echo "$DATABASE_URL" | sed -n 's/.*:\/\/\([^:]*\):.*/\1/p')
    DB_PASS=$(echo "$DATABASE_URL" | sed -n 's/.*:\([^@]*\)@.*/\1/p')

    if pg_dump --version &>/dev/null; then
        PGPASSWORD="$DB_PASS" pg_dump -h "$DB_HOST" -p "${DB_PORT:-5432}" -U "$DB_USER" -d "$DB_NAME" -F c -f "$BACKUP_DIR/database.dump" 2>&1 | tee -a "$BACKUP_LOG"
        log "Database backup created"
    elif mysqldump --version &>/dev/null; then
        mysqldump -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASS" "$DB_NAME" > "$BACKUP_DIR/database.sql" 2>&1 | tee -a "$BACKUP_LOG"
        log "Database backup created (MySQL)"
    else
        warn "No database dump tool found"
    fi
else
    warn "DATABASE_URL not set - skipping database backup"
fi

# 2. Uploads backup
log "Backing up uploads..."
if [ -d "$APP_DIR/uploads" ]; then
    tar -czf "$BACKUP_DIR/uploads.tar.gz" -C "$APP_DIR" uploads/ 2>&1 | tee -a "$BACKUP_LOG"
    log "Uploads backup created"
fi

# 3. Resources backup
log "Backing up resources..."
if [ -d "$APP_DIR/resources" ]; then
    tar -czf "$BACKUP_DIR/resources.tar.gz" -C "$APP_DIR" resources/ 2>&1 | tee -a "$BACKUP_LOG"
    log "Resources backup created"
fi

# 4. Recordings backup
log "Backing up recordings..."
if [ -d "$APP_DIR/recordings" ]; then
    tar -czf "$BACKUP_DIR/recordings.tar.gz" -C "$APP_DIR" recordings/ 2>&1 | tee -a "$BACKUP_LOG"
    log "Recordings backup created"
fi

# 5. Configuration backup
log "Backing up configuration..."
if [ -f "$APP_DIR/backend/.env" ]; then
    cp "$APP_DIR/backend/.env" "$BACKUP_DIR/env.backup"
fi
if [ -d "$APP_DIR/deploy" ]; then
    tar -czf "$BACKUP_DIR/deploy-config.tar.gz" -C "$APP_DIR" deploy/
fi
log "Configuration backed up"

# 6. Create backup manifest
cat > "$BACKUP_DIR/MANIFEST.txt" <<EOF
KES LMS Backup Manifest
=======================
Type: $BACKUP_TYPE
Date: $(date)
Timestamp: $TIMESTAMP
Node: $(hostname)
Contents:
- database.dump / database.sql (if available)
- uploads.tar.gz (if available)
- resources.tar.gz (if available)
- recordings.tar.gz (if available)
- env.backup
EOF

# 7. Compress backup
log "Compressing backup..."
cd "$BACKUP_ROOT"
tar -czf "$BACKUP_FILE" "$(basename "$BACKUP_DIR")" 2>&1 | tee -a "$BACKUP_LOG"
log "Backup compressed: $BACKUP_FILE"

# 8. Verify backup
log "Verifying backup integrity..."
tar -tzf "$BACKUP_FILE" > /dev/null 2>&1 && log "Backup integrity verified" || warn "Backup integrity check failed"

# 9. Generate backup report
BACKUP_SIZE=$(stat -c%s "$BACKUP_FILE" 2>/dev/null || stat -f%z "$BACKUP_FILE" 2>/dev/null || echo "0")
log "Backup size: $BACKUP_SIZE bytes"
log "=== Backup Complete ==="

# 10. Rotate old backups (retention policy)
case "$BACKUP_TYPE" in
    daily)
        find "$BACKUP_ROOT" -name "daily-*.tar.gz" -mtime +7 -delete 2>/dev/null || true
        log "Daily backups older than 7 days removed"
        ;;
    weekly)
        find "$BACKUP_ROOT" -name "weekly-*.tar.gz" -mtime +28 -delete 2>/dev/null || true
        log "Weekly backups older than 28 days removed"
        ;;
    monthly)
        find "$BACKUP_ROOT" -name "monthly-*.tar.gz" -mtime +180 -delete 2>/dev/null || true
        log "Monthly backups older than 180 days removed"
        ;;
esac

echo ""
log "Backup file: $BACKUP_FILE"
log "Backup log: $BACKUP_LOG"
