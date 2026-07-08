#!/bin/bash
# KES LMS - Health Check Script
# Used by monitoring system and load balancer
# Usage: ./scripts/health-check.sh

set -euo pipefail

API_URL="${API_URL:-http://localhost:5000}"
FAILED=0

check_endpoint() {
    local path="$1"
    local desc="$2"
    local status
    status=$(curl -s -o /dev/null -w "%{http_code}" "$API_URL$path" 2>&1 || echo "000")
    if [ "$status" = "200" ] || [ "$status" = "201" ]; then
        echo "[PASS] $desc ($path) - HTTP $status"
    else
        echo "[FAIL] $desc ($path) - HTTP $status"
        FAILED=$((FAILED + 1))
    fi
}

echo "KES LMS Health Check"
echo "===================="
echo "Timestamp: $(date -Iseconds)"
echo ""

check_endpoint "/health" "System Health"
check_endpoint "/health/application" "Application Health"
check_endpoint "/health/database" "Database Health"
check_endpoint "/health/storage" "Storage Health"

echo ""
if [ "$FAILED" -eq 0 ]; then
    echo "All health checks passed"
    exit 0
else
    echo "$FAILED health check(s) failed"
    exit 1
fi
