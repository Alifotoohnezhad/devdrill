# DevDrill — Test Plan

## Test Pyramid

1. **Unit Tests (`tests/unit/*.test.ts`)** — Vitest
   - 9 engineering domains & bilingual dictionary parity (`domains-and-i18n.test.ts`)
   - Zod schemas, password policy & 9-state interview machine (`validators-and-state-machine.test.ts`)
   - 4-pillar rubric scoring, Staff/Senior/Mid/Junior calibration rules & token cost estimation (`level-assessment-and-usage.test.ts`)

2. **Security Tests (`tests/security/*.test.ts`)** — Vitest
   - Prompt injection wrapping & breakout tag neutralization
   - Open redirect validation
   - Filename path traversal & storage ownership guards
   - PDF & raster image magic-byte verification
   - AI fenced JSON extraction resilience

3. **End-to-End Tests (`tests/e2e/*.spec.ts`)** — Playwright
   - Landing page rendering, live EN LTR ↔ FA RTL & Dark ↔ Light theme toggles
   - Protected route redirects (`/dashboard`, `/settings`)
   - Guest demo setup & dynamic 9-domain stack updates
   - `/api/health` secret-safety verification

## Commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```
