# Contributing to KES LMS

Thank you for your interest in contributing! This document provides guidelines and instructions.

---

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Coding Conventions](#coding-conventions)
- [Commit Guidelines](#commit-guidelines)
- [Pull Request Process](#pull-request-process)
- [Required Checks](#required-checks)
- [Reporting Bugs](#reporting-bugs)
- [Feature Requests](#feature-requests)

---

## Code of Conduct

By participating, you agree to uphold our [Code of Conduct](CODE_OF_CONDUCT.md). Be respectful, constructive, and inclusive.

---

## Getting Started

1. Fork the repository
2. Clone your fork:
   ```bash
   git clone https://github.com/your-username/kes-lms.git
   cd kes-lms
   ```
3. Set up development environment (see [README](README.md#-quick-start-development))
4. Create a feature branch:
   ```bash
   git checkout -b feat/your-feature-name
   ```

---

## Development Workflow

### Branch Naming

| Prefix | Purpose |
|--------|---------|
| `feat/` | New features |
| `fix/` | Bug fixes |
| `docs/` | Documentation changes |
| `refactor/` | Code restructuring |
| `test/` | Test additions or fixes |
| `chore/` | Maintenance tasks |

### Development Loop

1. Make changes in your feature branch
2. Run type checks:
   ```bash
   cd backend && npx tsc --noEmit
   cd ../frontend && npx tsc --noEmit
   ```
3. Run tests:
   ```bash
   cd backend && npm test
   ```
4. Build both layers:
   ```bash
   cd backend && npm run build
   cd ../frontend && npm run build
   ```
5. Commit and push
6. Open a pull request

---

## Coding Conventions

### TypeScript

- **Strict mode** — enabled in `tsconfig.json`; avoid `any` at all costs
- **Interfaces** — prefer `interface` over `type` for object shapes
- **Naming** — `PascalCase` for types/interfaces, `camelCase` for variables/functions, `UPPER_CASE` for constants
- **No commented-out code** — delete it
- **No console.log** — use the logger in `src/config/logger.ts`

### Backend (Express)

- **Module structure** — each module gets its own directory under `src/modules/`:
  ```
  module/
  ├── routes.ts       # Route definitions with middleware
  ├── controller.ts   # Request/response handling
  └── service.ts      # Business logic
  ```
- **Validation** — Zod schemas for all API inputs; validate in middleware via `validate(schema)`
- **Error handling** — throw `AppError(statusCode, message)` in services; caught by global error handler
- **Authorization** — use `authorize('ADMIN','TEACHER')` (uppercase) on every protected route
- **Async routes** — wrap with `asyncHandler` to catch promise rejections

### Frontend (React)

- **Functional components** — always; no class components
- **Hooks** — custom hooks in `src/hooks/` for reusable logic
- **State** — Zustand stores in `src/stores/` for global state; React state for local state
- **API calls** — plain `fetch` (wrapped in `src/services/`)
- **Components** — one component per file; named exports preferred
- **Styling** — Tailwind CSS with `class-variance-authority` for variants

### Testing (Jest)

- Place tests in `backend/tests/`
- Name: `module.test.ts`
- Cover: success paths, validation errors, authorization failures, edge cases
- Mock: Prisma calls with `jest.spyOn` or manual mocks

---

## Commit Guidelines

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

### Types

| Type | Usage |
|------|-------|
| `feat` | A new feature |
| `fix` | A bug fix |
| `docs` | Documentation only |
| `refactor` | Code change that neither fixes nor adds |
| `test` | Adding or fixing tests |
| `chore` | Maintenance, dependencies, tooling |

### Examples

```
feat(attendance): add export to Excel
fix(auth): prevent infinite refresh loop
docs(api): document backup endpoints
refactor(users): extract validation to Zod schema
test(exams): add grading edge cases
```

---

## Pull Request Process

1. Ensure all [required checks](#required-checks) pass
2. Update documentation if your changes affect the API or UI
3. Add tests for new functionality
4. Fill out the PR template with:
   - What this PR does
   - How to test it
   - Screenshots (for UI changes)
   - Related issues
5. Request review from a maintainer
6. Address review feedback

### PR Title Convention

Same as commit convention: `type(scope): description`

---

## Required Checks

Every PR must pass these before merge:

```bash
# 1. Backend type check
cd backend && npx tsc --noEmit

# 2. Frontend type check
cd frontend && npx tsc --noEmit

# 3. All tests pass
cd backend && npm test

# 4. Backend builds
cd backend && npm run build

# 5. Frontend builds
cd frontend && npm run build
```

CI will run these automatically. Your PR will not be merged if any fail.

---

## Reporting Bugs

Open an issue at https://github.com/mangalam-gaud/kes-lms/issues with:

- **Summary** — brief description
- **Steps to reproduce** — numbered list
- **Expected behavior** — what should happen
- **Actual behavior** — what actually happens
- **Environment** — OS, browser, Node.js version
- **Logs** — relevant error messages or stack traces
- **Screenshots** — if applicable

---

## Feature Requests

Open an issue with the label `enhancement` and include:

- **Problem** — what gap does this fill?
- **Proposed solution** — how should it work?
- **Alternatives** — what else have you considered?
- **Mockups** — UI sketches if applicable

---

## Questions?

Open a [Discussion](https://github.com/mangalam-gaud/kes-lms/discussions) or contact the maintainers.
