# 0004 — Strict TypeScript with `noUncheckedIndexedAccess`

- **Status:** Accepted
- **Date:** 2026-04-24

## Context

TypeScript's defaults are loose. `strict: true` covers most of the dangerous gaps but not all. Notable holdouts:

- `noUncheckedIndexedAccess: false` (default) — `arr[i]` returns `T`, not `T | undefined`. So `const x = arr[100]` types as `T` even when the array has 5 elements. Surprises happen at runtime.
- `exactOptionalPropertyTypes` — distinguishes "absent" from "explicitly `undefined`".

Retrofitting these flags into an existing codebase is painful; enabling on day one is cheap.

## Decision

`tsconfig.json` enables:

- `strict: true` — bundle of common-sense flags (`noImplicitAny`, `strictNullChecks`, etc.)
- `noUncheckedIndexedAccess: true` — array/object index access returns `T | undefined`.
- `skipLibCheck: true` — pragmatic; without it, `node_modules` type errors block builds.

We don't enable `exactOptionalPropertyTypes` — it interacts badly with several React/Next types (forces optional-prop spreads to be more verbose without catching real bugs).

ESLint (`@typescript-eslint`) layers on additional rules; lint runs with `--max-warnings=0` to prevent drift.

## Consequences

**Good:**

- `arr[0]` is `T | undefined` — forces explicit narrowing or non-null assertions.
- Catches a class of off-by-one and "the array might be empty" bugs at compile time.
- Pre-commit hook enforces no new `any` types.

**Bad / accepted trade-offs:**

- Slightly more verbose code in places (e.g. `arr[0]!.id` or `if (arr[0]) ...`).
- Some popular libraries' types don't anticipate `noUncheckedIndexedAccess` and produce surprising errors. Worked around case-by-case.
- The cost of relaxing this later (if it became unbearable) is high — code accumulates assumptions.

## Alternatives considered

- **Just `strict: true`** — Misses the index-access gap, which is one of the most common bug sources.
- **Strict + `exactOptionalPropertyTypes`** — Too many false positives in React prop types in current TS/React versions.
- **Loose TS, rely on tests** — Defeats the point of using TypeScript.
