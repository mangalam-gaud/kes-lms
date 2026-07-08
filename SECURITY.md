# Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| 1.0.x | ✅ Active support |

## Reporting a Vulnerability

We take security seriously. If you discover a security vulnerability, please follow the responsible disclosure process below.

**Do NOT open a public GitHub issue** for security vulnerabilities.

### How to Report

Send details to **admin@your-domain.com** with:

- **Subject:** `[KES LMS Security] Brief description`
- **Description:** Clear explanation of the vulnerability
- **Steps to reproduce:** Minimal, step-by-step instructions
- **Impact:** What an attacker could achieve
- **Suggested fix** (if any)

You can also use the [GitHub Security Advisory](https://github.com/mangalam-gaud/kes-lms/security/advisories/new) page.

### What to Expect

1. **Acknowledgment** — within 48 hours
2. **Validation** — we confirm the issue and assess severity
3. **Fix timeline** — we provide an estimated fix date
4. **Release** — fix is released; you are credited (if desired)

### Severity Tiers

| Severity | Response Time | Fix Target |
|----------|---------------|------------|
| Critical | 24 hours | 3 days |
| High | 48 hours | 7 days |
| Medium | 72 hours | 14 days |
| Low | 5 business days | 30 days |

## Security Measures

The project implements the following security controls:

- **Password hashing** — argon2id (memory-hard, OWASP recommended)
- **JWT tokens** — signed with unique secrets; short-lived access (15m) + refresh (7d) rotation
- **Role-based access** — `authorize('ADMIN','TEACHER','STUDENT')` middleware on all protected routes
- **Account lockout** — 5 failed attempts → 30-minute lock
- **CSRF protection** — double-submit cookie pattern on state-changing requests
- **Rate limiting** — express-rate-limit on auth endpoints
- **Data encryption** — AES-256-GCM for AI API keys and backups
- **File validation** — extension + MIME type check; script blocklist
- **Helmet.js** — security headers (CSP, HSTS, X-Frame-Options)
- **HTTPS enforced** — production requires TLS (Cloudflare Full Strict or Let's Encrypt)

See [docs/SECURITY_ASSESSMENT.md](docs/SECURITY_ASSESSMENT.md) for the full security audit.

## Known Security Defects

Tracked in [docs/DEFECT_REPORT.md](docs/DEFECT_REPORT.md) with severity ratings.  
Critical and High-severity items are prioritized for the next release.
