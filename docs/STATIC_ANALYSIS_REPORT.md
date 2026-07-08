# Static Analysis Report — KES LMS v1.0

**Date:** July 7, 2026
**Scope:** Full backend (`backend/src/`) and frontend (`frontend/src/`)

---

## Build Results

| Layer | Status | Errors |
|---|---|---|
| Backend (`tsc --noEmit`) | ✅ PASS | 0 |
| Frontend (`tsc --noEmit`) | ✅ PASS | 0 |
| Backend build (`tsc`) | ✅ PASS | 0 |
| Frontend build (`vite build`) | ✅ PASS | 0 |
| PWA build (injectManifest) | ✅ PASS | Custom SW active |

## Test Results

| Suite | Status | Tests |
|---|---|---|
| 7 test suites | ✅ PASS | 25/25 |

## Dead Code Removed

| Module | Status | Reason |
|---|---|---|
| `student/` (singular) | ❌ REMOVED | Empty duplicate of `students/` |
| `admin/` | ❌ REMOVED | Entirely empty, no routes registered |
| `analytics/` | ❌ REMOVED | Entirely empty |
| `backup/` | ❌ REMOVED | Entirely empty (backup in `system/` module) |
| `discussion/` | ❌ REMOVED | Entirely empty |
| `mailer/` | ❌ REMOVED | Entirely empty |
| `notice/` | ❌ REMOVED | Entirely empty (notices in `communication/`) |
| `notification/` | ❌ REMOVED | Entirely empty (in `communication/`) |
| `pages/auth/LoginPage.tsx` | ✅ UNUSED | Features under `features/auth/pages/` used instead |
| `vite.config.js` | ❌ REMOVED | Generated file overriding TS config |
| `vite.config.d.ts` | ❌ REMOVED | Generated file |

## Configuration Issues Fixed

| Issue | Fix |
|---|---|
| JWT secrets had insecure fallback defaults | Added `requireEnv()` runtime check in production |
| Default passwords hardcoded | Added `requireEnv()` enforcement |
| CSP disabled in helmet | Enabled strict CSP policy |
| `cookieParser()` called without secret | Now passes `env.cookieSecret` |
| `cookieSecret` fallback insecure | Now requires production env var |
| PWA using `generateSW` instead of `injectManifest` | Removed stale `vite.config.js` |

## Pending Static Analysis Items

- `pages/shared/DashboardPage.tsx` — not imported anywhere (low priority, unused)
- 7 modules with empty `types.ts` files left in place: assignment, attendance, batch, exam, lecture, teacher, timetable types exist inline
