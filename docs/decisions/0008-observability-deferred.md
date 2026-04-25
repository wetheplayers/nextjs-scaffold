# 0008 — Observability tooling deferred to project stage

- **Status:** Accepted
- **Date:** 2026-04-25

## Context

A scaffold could reasonably ship with any combination of:

- **Error tracking** — Sentry, Highlight, Bugsnag
- **Web analytics** — Plausible, Vercel Analytics, PostHog
- **Feature flags** — LaunchDarkly, Statsig, GrowthBook, Unleash
- **Structured logging** — pino, winston

Each category involves vendor-specific tradeoffs: free-tier limits, data residency, bundle size, and whether the tool is self-hostable. Baking in a specific choice at scaffold stage forces that decision onto every project that starts from this base, including projects that don't need the tool at all.

The scaffold already has lightweight coverage for the most common failure modes:

- `app/error.tsx` catches unhandled React errors and surfaces them to the user.
- Route handlers (e.g. `app/auth/signout/route.ts`) log errors via `console.error`, which appears in platform logs on Vercel, Fly, and most other hosts.

## Decision

Ship the scaffold without any observability tooling. New projects should add what they need when they need it, at project stage, not scaffold stage.

## Consequences

**Good:**

- Zero vendor lock-in — projects are free to pick the tool that fits their needs, budget, and data-residency requirements.
- Smaller bundle — error tracking SDKs (especially Sentry) add meaningful weight to both server and client bundles.
- Fewer "why is X in here" questions from new contributors unfamiliar with the chosen vendor.
- The existing `app/error.tsx` boundary and `console.error` calls already cover the minimum: users see error UI, operators see server logs.

**Bad / accepted trade-offs:**

- Every new project re-makes the same set of observability decisions. There's no scaffold-level guidance on *which* tool to pick (intentional — that belongs in a separate guide, not in code).
- Forgetting to add error tracking means production errors stay invisible until users complain. This is a real risk; the mitigation is making it a checklist item in the project setup docs (not the scaffold itself).

## Adopting later

When a project is ready to add observability, here is where each category integrates:

**Error tracking (e.g. Sentry):**
- Root `app/error.tsx` — call `Sentry.captureException(error)` in the `useEffect`.
- `proxy.ts` — wrap `updateSession` to capture proxy-level errors.
- Server Actions — Sentry's Next.js SDK wraps them automatically if installed.

**Web analytics (e.g. Plausible, Vercel Analytics):**
- Root `app/layout.tsx` — add the provider or script tag once, it covers all pages.

**Feature flags (e.g. GrowthBook, Statsig):**
- Per-feature, not scaffold-wide. Add a flag client where the flag is checked; don't add a global provider unless the SDK requires it.

**Structured logging (e.g. pino):**
- Replace `console.error` calls in route handlers with a shared logger instance. Create `lib/logger.ts` and import it wherever server-side logging happens.

## Alternatives considered

- **Bundle Sentry by default** — Rejected. Forces a specific vendor and a Sentry DSN env var on every project. Projects that don't use Sentry have dead code in their bundle.
- **Bundle Vercel Analytics by default** — Rejected. Only works on Vercel; self-hosted and Cloudflare deployments would carry an SDK that does nothing.
- **Ship a logger (`pino`) but no transport** — Rejected. A logger without a destination (log drain, service, or at minimum structured stdout parsing) provides no value over `console.error` and adds a dependency for no gain at scaffold stage.
