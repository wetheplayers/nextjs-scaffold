# 0007 — Baseline security headers

- **Status:** Accepted
- **Date:** 2026-04-25

## Context

The scaffold shipped no HTTP security headers. Browsers rely on response headers for a class of protections that cannot be implemented in application code alone: transport-security policy, MIME-type sniffing prevention, framing restrictions, referrer control, and permission grants. Without these headers, every app built from this scaffold starts with unnecessary attack surface.

## Decision

Add an async `headers()` function to `next.config.ts` that applies the following headers to all routes (`source: '/:path*'`):

| Header | Value | Purpose |
|---|---|---|
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` | Instructs browsers to use HTTPS for 2 years; eligible for HSTS preload list |
| `X-Content-Type-Options` | `nosniff` | Prevents browsers from MIME-sniffing responses away from the declared content type |
| `X-Frame-Options` | `DENY` | Blocks the app from being embedded in a frame; mitigates clickjacking |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Sends full referrer on same-origin requests, origin-only on cross-origin HTTPS, nothing on downgrade |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), interest-cohort=()` | Opts the app out of browser features it doesn't use, including FLoC |
| `X-DNS-Prefetch-Control` | `on` | Allows DNS prefetching; mild performance improvement |

**Content-Security-Policy is deliberately omitted.** Next.js inlines styles via `<style>` tags and scripts via `<script>` tags during SSR. A CSP without a nonce or hash-based allowlist would block these, breaking the app. A hash-based CSP that allows all Next.js internals is fragile across versions. The right approach is a nonce-based CSP threaded through middleware, which requires per-app configuration. Adding a permissive fallback CSP (`unsafe-inline`) provides false security. The header is therefore left out of the scaffold with a commented placeholder in `next.config.ts` pointing to the Next.js documentation for adopting CSP when ready.

Reference: https://nextjs.org/docs/app/building-your-application/configuring/content-security-policy

## Consequences

**Good:**

- Every app built from this scaffold gets baseline headers without any per-app work.
- Headers are centrally managed in `next.config.ts` — one place to update.
- HSTS with `preload` makes the domain eligible for browser preload lists once deployed.

**Bad / accepted trade-offs:**

- `X-Frame-Options: DENY` will need to be changed (or removed in favor of a CSP `frame-ancestors` directive) if any app legitimately needs to be embedded in a frame (e.g., an iframe-based widget).
- HSTS with a 2-year max-age is a long commitment. Removing HTTPS later would cause browser failures for return visitors. This is an intentional constraint — the scaffold assumes HTTPS in production.

## Alternatives considered

- **No headers** — the previous state. Zero protection for free; not acceptable as a default.
- **Including a permissive CSP** — e.g., `Content-Security-Policy: default-src 'self' 'unsafe-inline' 'unsafe-eval'`. Provides a false sense of security; `unsafe-inline` and `unsafe-eval` defeat most of the value of a CSP. Rejected.
- **Per-route headers** — applying different headers to different routes adds complexity with little benefit for a scaffold. All routes should have these baseline protections.
