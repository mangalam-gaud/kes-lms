#!/bin/bash
# KES LMS - Deployment Script
# Deploy application from CI/CD or manually
# Usage: ./scripts/deploy.sh [environment]

set -euo pipefail

APP_DIR="/opt/kes-lms"
REPO_DIR="${REPO_DIR:-$(pwd)}"
ENVIRONMENT="${1:-production}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
DEPLOY_LOG="$APP_DIR/logs/deploy-$TIMESTAMP.log"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log() { echo -e "${GREEN}[$(date +%H:%M:%S)]${NC} $1" | tee -a "$DEPLOY_LOG"; }
warn() { echo -e "${YELLOW}[$(date +%H:%M:%S)]${NC} $1" | tee -a "$DEPLOY_LOG"; }
err() { echo -e "${RED}[$(date +%H:%M:%S)]${NC} $1" | tee -a "$DEPLOY_LOG"; exit 1; }

# Store current deployment for rollback
CURRENT_VERSION_FILE="$APP_DIR/current-version.txt"
PREVIOUS_VERSION_FILE="$APP_DIR/previous-version.txt"

log "=== KES LMS Deployment Started ==="
log "Environment: $ENVIRONMENT"
log "Timestamp: $TIMESTAMP"

# 1. Verify source code exists
if [ ! -d "$REPO_DIR/backend" ] || [ ! -d "$REPO_DIR/frontend" ]; then
    err "Source code not found in $REPO_DIR"
fi
log "Source code verified"

# 2. Save current version for rollback
if [ -f "$CURRENT_VERSION_FILE" ]; then
    cp "$CURRENT_VERSION_FILE" "$PREVIOUS_VERSION_FILE"
fi
echo "$TIMESTAMP" > "$CURRENT_VERSION_FILE"

# 3. Install backend dependencies
log "Installing backend dependencies..."
cd "$REPO_DIR/backend"
npm ci --production 2>&1 | tee -a "$DEPLOY_LOG"
log "Backend dependencies installed"

# 4. Generate Prisma client
log "Generating Prisma client..."
npx prisma generate 2>&1 | tee -a "$DEPLOY_LOG"
log "Prisma client generated"

# 5. Build backend
log "Building backend..."
npm run build 2>&1 | tee -a "$DEPLOY_LOG"
log "Backend built"

# 6. Install frontend dependencies
log "Installing frontend dependencies..."
cd "$REPO_DIR/frontend"
npm ci 2>&1 | tee -a "$DEPLOY_LOG"
log "Frontend dependencies installed"

# 7. Build frontend
log "Building frontend..."
npm run build 2>&1 | tee -a "$DEPLOY_LOG"
log "Frontend built"

# 8. Deploy backend
log "Deploying backend..."
rsync -a --delete "$REPO_DIR/backend/dist/" "$APP_DIR/backend/dist/"
rsync -a "$REPO_DIR/backend/package.json" "$APP_DIR/backend/"
rsync -a "$REPO_DIR/backend/node_modules/" "$APP_DIR/backend/node_modules/"
log "Backend deployed"

# 9. Deploy Prisma schema
rsync -a "$REPO_DIR/backend/prisma/" "$APP_DIR/backend/prisma/"
log "Prisma schema deployed"

# 10. Deploy frontend
log "Deploying frontend..."
rsync -a --delete "$REPO_DIR/frontend/dist/" "$APP_DIR/frontend/"
log "Frontend deployed"

# 11. Deploy configs
log "Deploying configuration files..."
rsync -a "$REPO_DIR/deploy/pm2/" "$APP_DIR/deploy/pm2/"
log "Configuration files deployed"

# 12. Run database migrations
log "Running database migrations..."
cd "$APP_DIR/backend"
npx prisma migrate deploy 2>&1 | tee -a "$DEPLOY_LOG" || warn "Migration failed - check manually"
log "Database migrations complete"

# 13. Restart application
log "Restarting application..."
pm2 startOrReload "$APP_DIR/deploy/pm2/ecosystem.config.js" --env "$ENVIRONMENT" 2>&1 | tee -a "$DEPLOY_LOG"
log "Application restarted"

# 14. Run health checks
log "Running health checks..."
sleep 5

HEALTH_CHECK=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:5000/health 2>&1 || echo "000")
if [ "$HEALTH_CHECK" = "200" ]; then
    log "Health check passed (HTTP $HEALTH_CHECK)"
else
    err "Health check failed (HTTP $HEALTH_CHECK)"
fi

DB_CHECK=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:5000/health/database 2>&1 || echo "000")
if [ "$DB_CHECK" = "200" ]; then
    log "Database health check passed"
else
    warn "Database health check failed (HTTP $DB_CHECK)"
fi

# 15. Save deployment log
log "Saving deployment log..."
cp "$DEPLOY_LOG" "$APP_DIR/logs/applications/deploy-$TIMESTAMP.log"

log "=== Deployment Complete ==="
log "Timestamp: $TIMESTAMP"
echo ""
echo "Deployment log: $DEPLOY_LOG"
echo "To rollback: ./scripts/rollback.sh"
