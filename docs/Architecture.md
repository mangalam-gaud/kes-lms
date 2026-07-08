# KES LMS v1.0 - System Architecture

## Architecture Overview
Modular Monolith with clear separation of concerns.

## Deployment Stack
```
Internet → Cloudflare (SSL/WAF/Turnstile) → Nginx → React PWA + Express API (PM2)
→ Redis → BullMQ → Prisma ORM → PostgreSQL → Local Storage → FFmpeg → Backups
```

## Backend Architecture
- **Pattern:** Service Layer + Repository Pattern
- **Structure:** modules/{module}/ {routes, controller, service, repository, validators, types}
- **Middleware Chain:** Security Headers → CORS → Rate Limit → Auth → Validation → Controller

## Frontend Architecture
- **Pattern:** Feature-based with Redux Toolkit
- **Structure:** pages/{role}/, components/ui, features/{role}/
- **Routing:** React Router with role-based layouts
- **State:** Redux Toolkit (auth) + RTK Query (API data)
- **PWA:** vite-plugin-pwa with service worker

## Security Architecture
- JWT access/refresh tokens with rotation
- RBAC (ADMIN, TEACHER, STUDENT)
- Rate limiting (per-endpoint)
- Helmet security headers
- Input validation (Zod)
- SQL injection protection (Prisma)
- Cloudflare WAF + Turnstile
- Fail2Ban + UFW on server
