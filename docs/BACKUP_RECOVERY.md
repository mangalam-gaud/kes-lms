# Backup & Recovery Documentation — KES LMS v1.0

## Overview

Backup system supports:
- Database backup (pg_dump)
- File backup (uploads, resources, recordings, config)
- Retention policies (daily/weekly/monthly)
- Integrity verification
- Selective restore

## Backup Script

**Location:** `scripts/backup.sh`

```bash
# Manual backup
bash scripts/backup.sh

# The script creates:
# - {backup_path}/daily/daily-{timestamp}.tar.gz
# - {backup_path}/weekly/weekly-{timestamp}.tar.gz (Sundays)
# - {backup_path}/monthly/monthly-{timestamp}.tar.gz (1st of month)
```

### Retention Policy
- Daily: 7 days
- Weekly: 4 weeks
- Monthly: 6 months

### Integrity Verification
Each backup archives are verified with:
- SHA256 checksum
- Test extract to temp directory
- Database dump verification (pg_restore --list)

## Restore Script

**Location:** `scripts/restore.sh`

```bash
# Restore specific components
bash scripts/restore.sh --database
bash scripts/restore.sh --uploads
bash scripts/restore.sh --resources
bash scripts/restore.sh --recordings
bash scripts/restore.sh --config

# Restore all
bash scripts/restore.sh --all

# Restore from specific backup
bash scripts/restore.sh --all --backup daily-2026-07-07
```

### Restore Components
| Component | Description |
|---|---|
| database | Full PostgreSQL restore via pg_restore |
| uploads | Restore uploaded files |
| resources | Restore course resources |
| recordings | Restore lecture recordings |
| config | Restore configuration files |

## API Backup Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/system/backups` | List backups |
| POST | `/api/v1/system/backups` | Create manual backup |
| POST | `/api/v1/system/backups/:id/restore` | Restore from backup |

## Disaster Recovery

### Application Crash
- PM2 auto-restarts within 1 second
- SystemD restarts PM2 if crashed

### Database Failure
1. Check PostgreSQL status: `systemctl status postgresql`
2. Check logs: `journalctl -u postgresql -n 50`
3. Restore from latest backup: `bash scripts/restore.sh --database`

### Storage Failure
1. Verify mount: `df -h /opt/kes-lms`
2. Restore files: `bash scripts/restore.sh --all`

### Network Failure
- Application runs in degraded state
- Redis operations fail gracefully
- CSRF tokens cannot be validated → login/state-changing operations fail
- Health checks return degraded status

### Power Failure
- SystemD automatically starts services on boot
- Automatic recovery: PM2 → Nginx → Redis → PostgreSQL

## Monitoring Recovery

**Location:** `scripts/monitor.sh`

Monitors every 5 minutes:
- CPU, memory, disk usage
- Service status (Nginx, PostgreSQL, Redis, PM2)
- API health endpoint
- Database connectivity
- Generates JSON reports
- Alerts via email or webhook on failures
