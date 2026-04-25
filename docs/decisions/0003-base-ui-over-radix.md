# 0003 — shadcn Base Nova on @base-ui/react

- **Status:** Accepted
- **Date:** 2026-04-24

## Context

A scaffold needs a baseline UI primitive set: button, input, label, card, form. The realistic options:

1. **shadcn/ui (Radix-based, default style)** — the most widely adopted React primitive set.
2. **shadcn/ui (Base Nova style on `@base-ui/react`)** — the newer variant.
3. **Material UI / Chakra / Mantine** — full component libraries.
4. **Build from scratch.**

Trade-offs centered on:
- Bundle size (Radix has historically had a larger surface area).
- Composability and customization (shadcn copies code into your repo, so you own the primitives).
- Vendor stability (`@base-ui/react` is from the Material UI team but is independent of MUI).

## Decision

Use **shadcn/ui's Base Nova style** on top of `@base-ui/react`. Configured in `components.json`:

```json
{
  "style": "base-nova",
  "tailwind": { ... },
  "rsc": true,
  ...
}
```

Add new primitives via `pnpm dlx shadcn add <component>` — they go to `components/ui/`.

## Consequences

**Good:**

- `@base-ui/react` is leaner than Radix for our use cases.
- Consistent design language for all primitives via the Base Nova theme.
- shadcn's "code lives in your repo" model means we can modify any primitive without forking.
- Tailwind v4 + CSS-variable tokens integrate cleanly with the theme.

**Bad / accepted trade-offs:**

- `@base-ui/react` has a smaller community than Radix; fewer examples, fewer Stack Overflow answers.
- Migration to a different primitive library later is rework — primitives are scattered across `components/ui/`.
- The Base Nova style is opinionated; teams that want a wildly different visual language may need to override significantly.

## Alternatives considered

- **shadcn default (Radix-based)** — Safe, well-understood. Picked Base Nova because the scaffold targets newer projects where adopting `@base-ui/react` early is cheap, and the author wanted the cleaner primitive surface.
- **Material UI** — Too opinionated, too large a bundle, design language hard to escape from.
- **Chakra / Mantine** — Both fine choices, but their APIs are component-shaped where shadcn's is primitive-shaped. The latter composes better in projects that grow.
- **Build from scratch** — A scaffold ships in days, not months. Out of scope.
