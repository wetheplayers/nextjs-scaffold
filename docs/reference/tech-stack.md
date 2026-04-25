# Tech Stack

Pinned versions and the rationale for each major choice. For the *why* behind contentious decisions, see [decisions/](../decisions/).

> Versions below reflect what's pinned in `package.json` at the time of writing. **Update this doc whenever a major dependency moves.**

## Runtime

| Tool | Version | Notes |
|---|---|---|
| Node.js | 22+ | Required by `packageManager`; CI runs on 22 |
| pnpm | 9.15.9 | Pinned via `packageManager` field for reproducibility |

## Framework

| Package | Version | Why |
|---|---|---|
| `next` | 16.2.4 | App Router, RSC, server actions, `proxy.ts` |
| `react` | 19.2.5 | Required by Next 16 |
| `react-dom` | 19.2.5 | Matches React |
| `typescript` | 6.0.3 | Strict mode + `noUncheckedIndexedAccess` |

## Styling & UI

| Package | Version | Why |
|---|---|---|
| `tailwindcss` | 4.2.4 | CSS-first v4 — no `tailwind.config.js`, theme in CSS |
| `@tailwindcss/postcss` | 4.2.4 | Tailwind v4 PostCSS integration |
| `@base-ui/react` | ^1.4.1 | Headless component primitives ([ADR 0003](../decisions/0003-base-ui-over-radix.md)) |
| `@radix-ui/react-slot` | ^1.2.4 | Used by shadcn primitives for `asChild` |
| `class-variance-authority` | ^0.7.1 | Variant typing for shadcn primitives |
| `clsx` | ^2.1.1 | Conditional class names |
| `tailwind-merge` | ^3.5.0 | Resolves Tailwind class conflicts |
| `tw-animate-css` | ^1.4.0 | Animation utilities (imported in `globals.css`) |
| `lucide-react` | ^1.11.0 | Icons |
| `next-themes` | ^0.4.6 | Dark-mode toggle |
| `sonner` | ^2.0.7 | Toast notifications |

## Forms & validation

| Package | Version | Why |
|---|---|---|
| `react-hook-form` | ^7.73.1 | Form state + validation |
| `zod` | ^4.3.6 | Schema validation (also used for env) |
| `@hookform/resolvers` | ^5.2.2 | Zod ↔ react-hook-form bridge |

## Auth & data

| Package | Version | Why |
|---|---|---|
| `@supabase/supabase-js` | 2.104.1 | Supabase client SDK |
| `@supabase/ssr` | 0.10.2 | Cookie-aware client for Next.js (the three-client pattern) |

## Testing

| Package | Version | Why |
|---|---|---|
| `vitest` | ^4.1.5 | Fast, ESM-native, Vite-aligned |
| `@testing-library/react` | ^16.3.2 | Component testing |
| `@testing-library/user-event` | ^14.6.1 | Realistic user interactions |
| `@testing-library/jest-dom` | ^6.9.1 | DOM matchers |
| `jsdom` | ^29.0.2 | Browser-like env for tests |
| `@vitejs/plugin-react` | ^6.0.1 | JSX transform for Vitest |

## Code quality

| Package | Version | Why |
|---|---|---|
| `eslint` | 9 | Flat config |
| `eslint-config-next` | 16.2.4 | Next.js + React rules — also pulls `typescript-eslint` (parser + plugin) transitively |
| `eslint-plugin-jsx-a11y` | ^6.10.2 | Accessibility lint |
| `eslint-plugin-tailwindcss` | ^3.18.3 | Tailwind class lint |
| `prettier` | ^3.8.3 | Formatting |
| `prettier-plugin-tailwindcss` | ^0.7.3 | Tailwind class sort |

## Git hooks

| Package | Version | Why |
|---|---|---|
| `simple-git-hooks` | ^2.13.1 | Pre-commit installer (lighter than husky) |
| `lint-staged` | ^16.4.0 | Run lint/format on staged files only |

## Overrides

`package.json` carries a `pnpm.overrides` block:

| Override | Reason |
|---|---|
| `postcss: ">=8.5.10"` | Pins past [GHSA-qx2v-qp2m-jg93](https://github.com/advisories/GHSA-qx2v-qp2m-jg93) (CSS stringify XSS). Next.js < 16.x ships postcss 8.4.31 transitively, which the advisory flags. The override applies to every transitive consumer. Re-evaluate (and likely remove) when Next.js bumps its bundled postcss. |

Run `pnpm audit --prod` to verify the override is doing its job — it should report no advisories.

## When to update this file

- Bumping any major version (`react@19 → react@20`).
- Adding a new dependency that other docs reference.
- Removing a dependency.
- Changing the rationale (e.g. swapping `@base-ui/react` for something else — write an ADR too).
