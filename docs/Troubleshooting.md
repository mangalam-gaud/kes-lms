# Troubleshooting Guide — KES LMS v1.0

---

## Common Issues

### Server Won't Start

**Symptom:** `Error: Missing required environment variable: ...`

**Fix:** Set the required env var in `.env` or environment:
```bash
# Required in production:
# DATABASE_URL, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET,
# AI_ENCRYPTION_KEY, COOKIE_SECRET, VAPID_PRIVATE_KEY
```

**Symptom:** `Error: connect ECONNREFUSED ::1:5432`

**Fix:** PostgreSQL is not running:
```bash
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

**Symptom:** `Error: connect ECONNREFUSED 127.0.0.1:6379`

**Fix:** Redis is not running:
```bash
sudo systemctl start redis-server
```

### Frontend Build Fails

**Symptom:** TypeScript errors during build

**Fix:** Run typecheck first:
```bash
cd frontend && npx tsc --noEmit
# Fix errors, then:
npm run build
```

**Symptom:** `Error: Cannot find module 'vite-plugin-pwa'`

**Fix:** Reinstall dependencies:
```bash
cd frontend && rm -rf node_modules && npm install
```

### API Returns 403 Forbidden

**Symptom:** All users get 403 on attendance/recording/download endpoints

**Fix:** Role comparison mismatch. Ensure route files use UPPERCASE roles:
```typescript
authorize('ADMIN', 'TEACHER')  // Correct
authorize('admin', 'teacher')  // Wrong
```

### Email Not Sending

1. Check SMTP configuration in `.env`
2. Verify network access to SMTP server
3. Check `scripts/email.log`
4. Ensure BullMQ workers are running (check PM2 logs)

### Push Notifications Not Working

1. Verify VAPID keys are set in `.env`
2. Ensure HTTPS is configured (browsers require HTTPS for Push API)
3. Check browser console for permission errors
4. Verify service worker is registered (Application → Service Workers in DevTools)

### PWA Not Installing

1. Verify HTTPS (required for install prompt)
2. Check manifest is served correctly: `curl https://your-domain/manifest.json`
3. Ensure service worker is active: DevTools → Application → Service Workers
4. The `beforeinstallprompt` event only fires on first visit with certain engagement criteria

### Database Connection Issues

```bash
# Test connection
psql -h localhost -U kes_lms -d kes_lms -c "SELECT 1"

# Check if PostgreSQL is accepting connections
sudo ss -tlnp | grep 5432

# View logs
sudo journalctl -u postgresql -n 50
```

### High Memory Usage

PM2 has a 1 GB memory limit configured. To check usage:
```bash
pm2 monit
pm2 show kes-lms-backend
```

If consistently high, increase limit in `deploy/pm2/ecosystem.config.js`:
```javascript
max_memory_restart: '2G',
```

### BullMQ Jobs Not Processing

1. Verify Redis is running
2. Check workers are started: `pm2 logs kes-lms-backend | grep worker`
3. Check queue dashboard: Connect to Redis: `redis-cli LLEN bull:email:waiting`

### Slow API Responses

1. Check database query performance: `EXPLAIN ANALYZE` on slow queries
2. Verify Redis is not overloaded: `redis-cli INFO stats`
3. Check for N+1 queries in Prisma (ensure `include` is used efficiently)
4. Run load test: `bash scripts/health-check.sh`

## Logs Location

| Log Type | Location |
|---|---|
| Application | `backend/logs/app.log` |
| PM2 | `~/.pm2/logs/kes-lms-backend-*` |
| Nginx access | `/var/log/nginx/kes-lms-access.log` |
| Nginx error | `/var/log/nginx/kes-lms-error.log` |
| PostgreSQL | `/var/log/postgresql/postgresql-*.log` |
| System | `journalctl -u kes-lms-backend` |
| Audit (DB) | `audit_log` and `activity_log` tables |
| Security | `system/security-events` API endpoint |
