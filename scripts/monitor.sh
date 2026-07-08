#!/bin/bash
# KES LMS - Monitoring Script
# System health monitoring and alerting
# Usage: ./scripts/monitor.sh [check] or via cron: * * * * * /opt/kes-lms/scripts/monitor.sh cron

set -euo pipefail

APP_DIR="/opt/kes-lms"
MONITOR_DIR="$APP_DIR/monitoring"
ALERT_LOG="$APP_DIR/logs/alerts.log"
THRESHOLD_CPU=80
THRESHOLD_MEM=90
THRESHOLD_DISK=85
THRESHOLD_LOAD=4.0

mkdir -p "$MONITOR_DIR"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" >> "$ALERT_LOG"; echo "$1"; }
alert() { echo "[ALERT] $1"; log "ALERT: $1"; }

send_alert() {
    local subject="$1"
    local message="$2"
    log "Sending alert: $subject"
    # Send email if configured
    if [ -n "${ADMIN_EMAIL:-}" ]; then
        echo "$message" | mail -s "[KES LMS] $subject" "$ADMIN_EMAIL" 2>/dev/null || true
    fi
    # Send webhook if configured
    if [ -n "${ALERT_WEBHOOK:-}" ]; then
        curl -s -X POST -H "Content-Type: application/json" \
            -d "{\"text\":\"[$subject] $message\"}" \
            "$ALERT_WEBHOOK" 2>/dev/null || true
    fi
}

check_cpu() {
    local cpu_usage
    cpu_usage=$(top -bn1 | grep "Cpu(s)" | awk '{print $2 + $4}')
    cpu_usage=${cpu_usage%.*}
    echo "CPU Usage: $cpu_usage%"
    if [ "$cpu_usage" -gt "$THRESHOLD_CPU" ]; then
        alert "CPU usage at ${cpu_usage}% (threshold: ${THRESHOLD_CPU}%)"
        send_alert "High CPU Usage" "CPU usage is at ${cpu_usage}%"
    fi
}

check_memory() {
    local mem_usage
    mem_usage=$(free | grep Mem | awk '{print int($3/$2 * 100)}')
    echo "Memory Usage: $mem_usage%"
    if [ "$mem_usage" -gt "$THRESHOLD_MEM" ]; then
        alert "Memory usage at ${mem_usage}% (threshold: ${THRESHOLD_MEM}%)"
        send_alert "High Memory Usage" "Memory usage is at ${mem_usage}%"
    fi
}

check_disk() {
    local disk_usage
    disk_usage=$(df -h "$APP_DIR" | tail -1 | awk '{print int($5)}')
    echo "Disk Usage: $disk_usage%"
    if [ "$disk_usage" -gt "$THRESHOLD_DISK" ]; then
        alert "Disk usage at ${disk_usage}% (threshold: ${THRESHOLD_DISK}%)"
        send_alert "Low Disk Space" "Disk usage at ${disk_usage}% for $APP_DIR"
    fi
}

check_load() {
    local load
    load=$(uptime | awk -F'load average:' '{print $2}' | awk -F',' '{print $1}')
    echo "Load Average: $load"
    if (( $(echo "$load > $THRESHOLD_LOAD" | bc -l 2>/dev/null || echo 0) )); then
        alert "Load average at $load (threshold: $THRESHOLD_LOAD)"
    fi
}

check_services() {
    echo "--- Services ---"
    for svc in nginx postgresql redis-server; do
        if systemctl is-active --quiet "$svc" 2>/dev/null; then
            echo "  $svc: running"
        elif systemctl is-active --quiet "$svc.service" 2>/dev/null; then
            echo "  $svc: running"
        else
            alert "Service $svc is not running"
            send_alert "Service Down" "Service $svc is not running"
        fi
    done

    # Check PM2
    if command -v pm2 &>/dev/null; then
        if pm2 list 2>/dev/null | grep -q "online"; then
            echo "  pm2: running"
        else
            alert "PM2 application is not running"
        fi
    fi
}

check_api() {
    echo "--- API Health ---"
    local status
    status=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:5000/health 2>&1 || echo "000")
    if [ "$status" = "200" ]; then
        echo "  API: healthy ($status)"
    else
        alert "API health check failed (HTTP $status)"
        send_alert "API Down" "API returned HTTP $status"
    fi
}

check_database() {
    echo "--- Database ---"
    local db_status
    db_status=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:5000/health/database 2>&1 || echo "000")
    if [ "$db_status" = "200" ]; then
        echo "  Database: connected"
    else
        alert "Database health check failed"
        send_alert "Database Error" "Database health check failed (HTTP $db_status)"
    fi
}

generate_report() {
    local timestamp
    timestamp=$(date '+%Y%m%d_%H%M%S')
    local report_file="$MONITOR_DIR/report-$timestamp.json"

    {
        echo "{"
        echo "  \"timestamp\": \"$(date -Iseconds)\","
        echo "  \"hostname\": \"$(hostname)\","
        echo "  \"cpu\": $(top -bn1 | grep "Cpu(s)" | awk '{print "{ \"usage\": " $2 + $4 " }"}'),"
        echo "  \"memory\": $(free -b | awk -v RS= '/Mem/{print "{ \"total\": " $2 ", \"used\": " $3 ", \"free\": " $4 ", \"usagePercent\": " int($3/$2*100) " }"}'),"
        echo "  \"disk\": $(df -B1 "$APP_DIR" | awk -v RS= -v dir="$APP_DIR" '/'$APP_DIR'/{print "{ \"total\": " $2 ", \"used\": " $3 ", \"free\": " $4 ", \"usagePercent\": " int($3/$2*100) " }"}'),"
        echo "  \"uptime\": $(awk '{print $1}' /proc/uptime | cut -d. -f1),"
        echo "  \"services\": {"
        echo "    \"nginx\": $(systemctl is-active nginx 2>/dev/null && echo \"running\" || echo \"stopped\"),"
        echo "    \"postgresql\": $(systemctl is-active postgresql 2>/dev/null && echo \"running\" || echo \"stopped\"),"
        echo "    \"redis\": $(systemctl is-active redis-server 2>/dev/null && echo \"running\" || echo \"stopped\")"
        echo "  }"
        echo "}"
    } > "$report_file"

    echo "Report: $report_file"
}

case "${1:-all}" in
    cron)
        check_cpu
        check_memory
        check_disk
        check_load
        check_services
        check_api
        check_database
        generate_report
        ;;
    cpu) check_cpu ;;
    memory|mem) check_memory ;;
    disk) check_disk ;;
    load) check_load ;;
    services) check_services ;;
    api) check_api ;;
    db|database) check_database ;;
    report) generate_report ;;
    *)
        echo "KES LMS Monitor v1.0"
        echo "Usage: $0 [check|all|cpu|memory|disk|load|services|api|database|report]"
        echo ""
        check_cpu
        check_memory
        check_disk
        check_load
        check_services
        check_api
        check_database
        ;;
esac
