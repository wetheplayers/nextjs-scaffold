# Architecture Decision Records (ADRs)

ADRs capture *why* a particular choice was made. They are append-only — when a decision is reversed or superseded, write a new ADR that supersedes the old one rather than editing history.

## Index

| # | Title | Status |
|---|---|---|
| [0001](0001-nextjs-16.md) | Next.js 16 + App Router | Accepted |
| [0002](0002-supabase-three-client.md) | Three-client Supabase pattern | Accepted |
| [0003](0003-base-ui-over-radix.md) | shadcn Base Nova on @base-ui/react | Accepted |
| [0004](0004-strict-typescript.md) | Strict TypeScript with `noUncheckedIndexedAccess` | Accepted |
| [0005](0005-proxy-not-middleware.md) | `proxy.ts` over `middleware.ts` | Accepted |
| [0006](0006-server-only-env-boundary.md) | `server-only` env boundary | Accepted |
| [0007](0007-security-headers.md) | Baseline security headers | Accepted |
| [0008](0008-observability-deferred.md) | Observability deferred to project stage | Accepted |

## Template

Use this for new ADRs:

```markdown
# NNNN — Title (e.g. "Drop-in jest replacement")

- **Status:** Proposed | Accepted | Deprecated | Superseded by NNNN
- **Date:** YYYY-MM-DD

## Context

What's the situation that prompted this decision? What constraints are we operating under?

## Decision

What did we decide?

## Consequences

What follows from this — both the good and the bad? What does it lock us into?

## Alternatives considered

What else did we look at, and why didn't we pick those?
```

Numbering is sequential; never reuse a number even if an ADR is deprecated.

## When to write one

Write an ADR when you make a choice that:

- Is hard to reverse without significant rework.
- Will surprise someone unfamiliar with the project.
- Has multiple reasonable answers and a non-obvious one was picked.
- Locks the project into a vendor or paradigm (e.g. "we use Supabase").

Skip it for routine choices ("we use camelCase variables") — those go in [conventions.md](../reference/conventions.md).
