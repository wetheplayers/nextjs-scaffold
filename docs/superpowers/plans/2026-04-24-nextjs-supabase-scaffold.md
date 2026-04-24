# Next.js + Supabase Scaffold Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a pristine, reusable Next.js 16 + Supabase scaffold per the approved spec (see `docs/superpowers/specs/2026-04-24-nextjs-supabase-scaffold-design.md`).

**Architecture:** Single App Router app. Supabase via three-client split (browser/server/middleware) enforced by file location. Zod-validated env. Tailwind v4 CSS-first + shadcn/ui. Protected routes via `(app)/` route group layout guard.

**Tech Stack:** Next.js 16.2.4, React 19.2.5, TypeScript 6.0.3, Tailwind CSS 4.2.4, @supabase/ssr 0.10.2, shadcn/ui, react-hook-form + zod, next-themes, Vitest + RTL, ESLint flat + Prettier, pnpm.

**Working directory:** `/Users/paulbuttle/Development/scaffold` — already git-initialized on `main`. `.gitignore` and spec committed in `7189f0e`.

**Conventions used throughout:**

- All file paths are absolute or relative to the scaffold root.
- All `pnpm` commands run from the scaffold root.
- Commit after every task. Never batch multiple tasks into one commit.
- After every task, the project must still satisfy: `pnpm install` works, `pnpm typecheck` passes (once TS is set up), `pnpm build` works (once Next is set up). Don't leave the tree in a broken state.

---

## Task 1: Project foundation — package.json, README skeleton, extended .gitignore

**Files:**

- Modify: `.gitignore`
- Create: `package.json`
- Create: `README.md`

- [ ] **Step 1.1: Expand `.gitignore` to cover Node / Next / test outputs**

Replace the current `.gitignore` contents with:

```gitignore
# OS
.DS_Store

# Claude local state (user-specific)
.claude/

# Dependencies
node_modules/
.pnpm-store/

# Next.js
.next/
out/
next-env.d.ts

# Build / test output
coverage/
dist/
*.tsbuildinfo

# Env
.env
.env.local
.env.*.local

# Logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*

# Editor (kept for now; we check in .vscode/ deliberately)
.idea/
*.swp
```

Note: `.vscode/` is **not** ignored — per spec, editor config is checked in for scaffold consumers.

- [ ] **Step 1.2: Create `package.json`**

```json
{
  "name": "scaffold",
  "version": "0.1.0",
  "private": true,
  "description": "Next.js 16 + Supabase scaffold — pristine starting point",
  "scripts": {
    "dev": "next dev --turbopack",
    "build": "next build",
    "start": "next start",
    "lint": "eslint . --max-warnings=0",
    "lint:fix": "eslint . --fix",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "typecheck": "tsc --noEmit",
    "test": "vitest",
    "test:ui": "vitest --ui",
    "db:types": "supabase gen types typescript --linked > lib/types/database.ts"
  },
  "packageManager": "pnpm@9"
}
```

Dependencies will be installed in subsequent tasks via `pnpm add`, which will populate `dependencies` / `devDependencies` blocks for us. This avoids version drift between the plan and what pnpm actually resolves.

- [ ] **Step 1.3: Create `README.md` skeleton**

````markdown
# Scaffold — Next.js + Supabase

A pristine starting point for Next.js 16 + Supabase applications.

## Quick start

```bash
pnpm install
cp .env.example .env.local   # fill in Supabase values
pnpm dev
```

## Architecture

See [`docs/superpowers/specs/2026-04-24-nextjs-supabase-scaffold-design.md`](docs/superpowers/specs/2026-04-24-nextjs-supabase-scaffold-design.md) for the full design.

_README details to be filled in at Task 21 once the scaffold is complete._
````

- [ ] **Step 1.4: Verify and commit**

```bash
cat package.json         # confirm valid JSON
cat .gitignore           # confirm expanded
cat README.md            # confirm skeleton
git add .gitignore package.json README.md
git commit -m "chore: scaffold foundation — package.json, .gitignore, README skeleton"
```

---

## Task 2: TypeScript + Next.js core install and config

**Files:**

- Create: `tsconfig.json`
- Create: `next.config.ts`
- Create: `next-env.d.ts` (auto-generated, gitignored)

- [ ] **Step 2.1: Install Next.js, React, TypeScript**

```bash
pnpm add next@16.2.4 react@19.2.5 react-dom@19.2.5
pnpm add -D typescript@6.0.3 @types/react@19 @types/react-dom@19 @types/node@22
```

Expected: `package.json` gains `dependencies` and `devDependencies`; `pnpm-lock.yaml` is created.

- [ ] **Step 2.2: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 2.3: Create `next.config.ts`**

```ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    typedRoutes: true,
  },
}

export default nextConfig
```

`typedRoutes` gives type-safe `<Link>` / `router.push()` destinations — free correctness for a scaffold.

- [ ] **Step 2.4: Verify typecheck passes**

```bash
pnpm typecheck
```

Expected: exits 0 with no output (no source files yet to check, `next-env.d.ts` will be generated on first `next dev` / `next build`).

If `tsc` complains about missing `next-env.d.ts`, that's fine — it's generated lazily. Can safely ignore until we run `next dev` later.

- [ ] **Step 2.5: Commit**

```bash
git add package.json pnpm-lock.yaml tsconfig.json next.config.ts
git commit -m "chore: add Next.js 16 + TypeScript 6 with strict config"
```

---

## Task 3: Tailwind v4 + PostCSS + globals.css

**Files:**

- Create: `postcss.config.mjs`
- Create: `app/globals.css`
- Create: `app/layout.tsx` (minimal — expanded in Task 13)
- Create: `app/page.tsx` (minimal — expanded in Task 13)

- [ ] **Step 3.1: Install Tailwind v4 + PostCSS plugin**

```bash
pnpm add -D tailwindcss@4.2.4 @tailwindcss/postcss@4.2.4
```

- [ ] **Step 3.2: Create `postcss.config.mjs`**

```js
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
  },
}

export default config
```

- [ ] **Step 3.3: Create `app/globals.css` with `@theme` tokens**

```css
@import 'tailwindcss';

@theme {
  /* Typography */
  --font-sans: var(--font-geist-sans), system-ui, sans-serif;
  --font-mono: var(--font-geist-mono), ui-monospace, monospace;

  /* Radii */
  --radius-sm: 0.25rem;
  --radius-md: 0.5rem;
  --radius-lg: 0.75rem;

  /* Base color tokens — shadcn will extend in Task 6 */
  --color-background: hsl(0 0% 100%);
  --color-foreground: hsl(240 10% 3.9%);
}

@media (prefers-color-scheme: dark) {
  @theme {
    --color-background: hsl(240 10% 3.9%);
    --color-foreground: hsl(0 0% 98%);
  }
}

html,
body {
  height: 100%;
}

body {
  background: var(--color-background);
  color: var(--color-foreground);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
}
```

Note: we keep `@theme` values minimal here. shadcn init (Task 6) will write its own CSS variable layer for the full design token set. The tokens above are the "pre-shadcn" floor so the app renders readably before Task 6 runs.

- [ ] **Step 3.4: Create minimal `app/layout.tsx`**

```tsx
import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Scaffold',
  description: 'Next.js + Supabase scaffold',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  )
}
```

- [ ] **Step 3.5: Create minimal `app/page.tsx`**

```tsx
export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <h1 className="text-2xl font-semibold">Scaffold — setup in progress</h1>
    </main>
  )
}
```

- [ ] **Step 3.6: Verify dev server boots and Tailwind works**

```bash
pnpm dev
```

Expected: `▲ Next.js 16.x.x` + "Ready in Xms" banner, server on http://localhost:3000.

Visit http://localhost:3000 in a browser — should see centered "Scaffold — setup in progress" with Tailwind classes applied (centered, padded, larger font).

Stop the dev server with Ctrl+C before committing.

- [ ] **Step 3.7: Commit**

```bash
git add package.json pnpm-lock.yaml postcss.config.mjs app/
git commit -m "chore: add Tailwind v4 CSS-first + minimal app shell"
```

---

## Task 4: ESLint flat config + Prettier

**Files:**

- Create: `eslint.config.mjs`
- Create: `.prettierrc`
- Create: `.prettierignore`

- [ ] **Step 4.1: Install lint + format deps**

```bash
pnpm add -D eslint@9 eslint-config-next@16.2.4 @typescript-eslint/parser @typescript-eslint/eslint-plugin eslint-plugin-jsx-a11y eslint-plugin-tailwindcss prettier prettier-plugin-tailwindcss
```

- [ ] **Step 4.2: Create `eslint.config.mjs` (flat config)**

```js
import { FlatCompat } from '@eslint/eslintrc'
import tailwind from 'eslint-plugin-tailwindcss'
import jsxA11y from 'eslint-plugin-jsx-a11y'

const compat = new FlatCompat({
  baseDirectory: import.meta.dirname,
})

export default [
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  ...tailwind.configs['flat/recommended'],
  {
    plugins: { 'jsx-a11y': jsxA11y },
    rules: {
      ...jsxA11y.configs.recommended.rules,
      // Tailwind v4 uses CSS-first config; tell the plugin to skip JS config lookup.
      'tailwindcss/no-custom-classname': 'off',
    },
    settings: {
      tailwindcss: {
        callees: ['cn', 'clsx', 'cva'],
      },
    },
  },
  {
    ignores: ['.next/**', 'node_modules/**', 'coverage/**', 'next-env.d.ts'],
  },
]
```

Also install the compat shim:

```bash
pnpm add -D @eslint/eslintrc
```

- [ ] **Step 4.3: Create `.prettierrc`**

```json
{
  "semi": false,
  "singleQuote": true,
  "trailingComma": "all",
  "printWidth": 100,
  "tabWidth": 2,
  "plugins": ["prettier-plugin-tailwindcss"]
}
```

- [ ] **Step 4.4: Create `.prettierignore`**

```
.next/
node_modules/
coverage/
pnpm-lock.yaml
next-env.d.ts
```

- [ ] **Step 4.5: Verify lint and format pass**

```bash
pnpm format        # writes formatting fixes across the tree
pnpm lint          # must exit 0
```

Expected: `pnpm lint` exits 0 with no warnings (we have only a minimal app so far). If warnings appear, fix them before committing — the scaffold must start clean.

- [ ] **Step 4.6: Commit**

```bash
git add package.json pnpm-lock.yaml eslint.config.mjs .prettierrc .prettierignore
git add -u                  # pick up any formatting changes from step 4.5
git commit -m "chore: add ESLint flat config + Prettier + Tailwind plugins"
```

---

## Task 5: Vitest + React Testing Library + smoke test

**Files:**

- Create: `vitest.config.ts`
- Create: `vitest.setup.ts`
- Create: `tests/example.test.tsx`

- [ ] **Step 5.1: Install test deps**

```bash
pnpm add -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

- [ ] **Step 5.2: Create `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    css: true,
  },
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, '.'),
    },
  },
})
```

- [ ] **Step 5.3: Create `vitest.setup.ts`**

```ts
import '@testing-library/jest-dom/vitest'
```

- [ ] **Step 5.4: Add `vitest/globals` to `tsconfig.json` types**

Modify `tsconfig.json` — add `"types": ["vitest/globals", "@testing-library/jest-dom"]` inside `compilerOptions`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    ...
    "types": ["vitest/globals", "@testing-library/jest-dom"],
    ...
  },
  ...
}
```

- [ ] **Step 5.5: Write failing smoke test at `tests/example.test.tsx`**

```tsx
import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import HomePage from '@/app/page'

describe('HomePage', () => {
  it('renders the scaffold heading', () => {
    render(<HomePage />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/scaffold/i)
  })
})
```

- [ ] **Step 5.6: Run test — expect PASS**

```bash
pnpm test --run
```

Expected: 1 passed, 0 failed. (This isn't strict TDD — the component already exists — but it's a smoke test proving the test harness works end-to-end.)

- [ ] **Step 5.7: Commit**

```bash
git add package.json pnpm-lock.yaml vitest.config.ts vitest.setup.ts tests/ tsconfig.json
git commit -m "chore: add Vitest + RTL with smoke test"
```

---

## Task 6: Initialize shadcn/ui + baseline components

**Files (created by shadcn):**

- Create: `components.json`
- Create: `lib/utils.ts`
- Create: `components/ui/button.tsx`
- Create: `components/ui/input.tsx`
- Create: `components/ui/label.tsx`
- Create: `components/ui/card.tsx`
- Create: `components/ui/sonner.tsx`
- Create: `components/ui/form.tsx`
- Modify: `app/globals.css` (shadcn adds its own CSS variable layer)

- [ ] **Step 6.1: Initialize shadcn**

```bash
pnpm dlx shadcn@latest init -d
```

The `-d` flag accepts defaults. When prompted, ensure:

- Style: `default`
- Base color: `neutral` (or your preference — scaffold stays neutral)
- CSS variables: yes

Expected outputs:

- `components.json` is created at repo root
- `lib/utils.ts` is created with the `cn()` helper
- `app/globals.css` is modified with shadcn's `:root` / `.dark` CSS variable blocks and `@theme inline` layer
- `tailwindcss-animate` and related deps added to `package.json`

- [ ] **Step 6.2: Inspect `app/globals.css` and merge with our existing tokens**

shadcn may overwrite or append to `globals.css`. Open the file and verify:

1. `@import "tailwindcss";` remains at the top.
2. shadcn's `:root { --background: ...; --foreground: ...; }` blocks are present.
3. Our `@theme` block (font tokens, radii) is preserved OR merged into shadcn's `@theme inline` block.

If shadcn overwrote our custom tokens, re-add the font tokens:

```css
@theme inline {
  --font-sans: var(--font-geist-sans), system-ui, sans-serif;
  --font-mono: var(--font-geist-mono), ui-monospace, monospace;
  /* ...shadcn's tokens remain... */
}
```

- [ ] **Step 6.3: Add baseline components**

```bash
pnpm dlx shadcn@latest add button input label card sonner form
```

Expected: Six files created under `components/ui/`. Sonner pulls in `sonner` package; form pulls in `react-hook-form` + `@hookform/resolvers` + `zod`.

- [ ] **Step 6.4: Verify shadcn install did not break anything**

```bash
pnpm lint
pnpm typecheck
pnpm test --run
```

Expected: all three pass. If lint flags ordering of Tailwind classes in shadcn files, run `pnpm format` first.

- [ ] **Step 6.5: Commit**

```bash
git add components.json lib/ components/ app/globals.css package.json pnpm-lock.yaml
git commit -m "chore: initialize shadcn/ui with button, input, label, card, sonner, form"
```

---

## Task 7: Env validation module with TDD

**Files:**

- Create: `tests/lib/env.test.ts`
- Create: `lib/env.ts`
- Create: `.env.example`

- [ ] **Step 7.1: Install zod (if not already pulled in by shadcn form)**

```bash
pnpm add zod
```

(`zod` may already be a dep from Task 6's `shadcn add form`. `pnpm add` will promote it from dev to prod deps if so — that's what we want.)

- [ ] **Step 7.2: Write failing test at `tests/lib/env.test.ts`**

```ts
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

describe('env', () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    vi.resetModules()
    process.env = { ...originalEnv }
  })

  afterEach(() => {
    process.env = originalEnv
  })

  it('parses valid env vars', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'valid-anon-key'
    process.env.NODE_ENV = 'test'

    const { env } = await import('@/lib/env')

    expect(env.NEXT_PUBLIC_SUPABASE_URL).toBe('https://example.supabase.co')
    expect(env.NEXT_PUBLIC_SUPABASE_ANON_KEY).toBe('valid-anon-key')
    expect(env.NODE_ENV).toBe('test')
  })

  it('throws a readable error on missing NEXT_PUBLIC_SUPABASE_URL', async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'x'

    await expect(import('@/lib/env')).rejects.toThrow(/NEXT_PUBLIC_SUPABASE_URL/)
  })

  it('throws on malformed URL', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'not-a-url'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'x'

    await expect(import('@/lib/env')).rejects.toThrow()
  })
})
```

- [ ] **Step 7.3: Run test — expect FAIL**

```bash
pnpm test --run tests/lib/env.test.ts
```

Expected: 3 failed (module `@/lib/env` doesn't exist).

- [ ] **Step 7.4: Create `lib/env.ts`**

```ts
import { z } from 'zod'

const clientSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
})

const serverSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
})

function formatError(error: z.ZodError) {
  const issues = error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n')
  return `Invalid environment variables:\n${issues}\n\nSee .env.example.`
}

const clientParsed = clientSchema.safeParse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
})
if (!clientParsed.success) {
  throw new Error(formatError(clientParsed.error))
}

const serverParsed = serverSchema.safeParse(process.env)
if (!serverParsed.success) {
  throw new Error(formatError(serverParsed.error))
}

export const env = {
  ...clientParsed.data,
  ...serverParsed.data,
}
```

- [ ] **Step 7.5: Run test — expect PASS**

```bash
pnpm test --run tests/lib/env.test.ts
```

Expected: 3 passed.

- [ ] **Step 7.6: Create `.env.example`**

```
# Supabase
# Find these in your Supabase dashboard:
#   Project Settings → API → Project URL / anon public key
# See https://supabase.com/dashboard/project/_/settings/api

NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key-here
```

- [ ] **Step 7.7: Set up a local `.env.local` for subsequent tasks**

For dev server and build steps in later tasks to succeed without a real Supabase project, create a `.env.local` with any syntactically valid placeholders:

```bash
cat > .env.local <<'EOF'
NEXT_PUBLIC_SUPABASE_URL=https://placeholder.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=placeholder-anon-key
EOF
```

This file is gitignored — it will not be committed. Real values go in later when the consumer links a real Supabase project.

- [ ] **Step 7.8: Commit**

```bash
git add package.json pnpm-lock.yaml lib/env.ts tests/lib/ .env.example
git commit -m "feat: add zod-validated env module with tests"
```

---

## Task 8: Supabase browser client

**Files:**

- Create: `lib/supabase/client.ts`

- [ ] **Step 8.1: Install Supabase SDKs**

```bash
pnpm add @supabase/supabase-js@2.104.1 @supabase/ssr@0.10.2
```

- [ ] **Step 8.2: Create `lib/supabase/client.ts`**

```ts
import { createBrowserClient } from '@supabase/ssr'
import { env } from '@/lib/env'

export function createClient() {
  return createBrowserClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
}
```

- [ ] **Step 8.3: Verify typecheck passes**

```bash
pnpm typecheck
```

Expected: 0 errors.

- [ ] **Step 8.4: Commit**

```bash
git add package.json pnpm-lock.yaml lib/supabase/client.ts
git commit -m "feat: add Supabase browser client"
```

---

## Task 9: Supabase server client

**Files:**

- Create: `lib/supabase/server.ts`

- [ ] **Step 9.1: Create `lib/supabase/server.ts`**

```ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { env } from '@/lib/env'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Called from a Server Component — cookies() is read-only there.
          // Middleware refreshes cookies; this branch is an expected no-op.
        }
      },
    },
  })
}
```

The empty-catch is intentional and explained by the comment — when `createClient()` is called from a Server Component, `cookies()` is read-only and `set()` throws. Middleware handles the actual cookie writes, so this is safe.

- [ ] **Step 9.2: Verify typecheck**

```bash
pnpm typecheck
```

Expected: 0 errors.

- [ ] **Step 9.3: Commit**

```bash
git add lib/supabase/server.ts
git commit -m "feat: add Supabase server client for RSC/actions/handlers"
```

---

## Task 10: Supabase middleware client + root middleware.ts

**Files:**

- Create: `lib/supabase/middleware.ts`
- Create: `middleware.ts` (at repo root)

- [ ] **Step 10.1: Create `lib/supabase/middleware.ts`**

```ts
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { env } from '@/lib/env'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  // IMPORTANT: getUser() forces a session refresh if the access token is near expiry.
  // Do not remove this call, and do not run ANY code between the client creation above
  // and this call — that could cause the user to be logged out in subtle ways.
  await supabase.auth.getUser()

  return supabaseResponse
}
```

- [ ] **Step 10.2: Create root `middleware.ts`**

```ts
import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  return updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Run on all paths except:
     * - _next/static (static assets)
     * - _next/image (image optimization)
     * - favicon.ico
     * - images (public image files)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
```

- [ ] **Step 10.3: Verify build succeeds**

```bash
pnpm build
```

Expected: Next compiles with "Compiled successfully" and a build summary showing the middleware size. No TypeScript errors.

- [ ] **Step 10.4: Commit**

```bash
git add lib/supabase/middleware.ts middleware.ts
git commit -m "feat: add Supabase session middleware"
```

---

## Task 11: Database types placeholder

**Files:**

- Create: `lib/types/database.ts`

- [ ] **Step 11.1: Create `lib/types/database.ts`**

```ts
/**
 * Database types — regenerate with `pnpm db:types` after linking a Supabase project:
 *
 *   pnpm dlx supabase link --project-ref <your-project-ref>
 *   pnpm db:types
 *
 * Until then, this file ships a permissive stub so the rest of the scaffold typechecks.
 */

export type Database = {
  public: {
    Tables: Record<string, never>
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
```

- [ ] **Step 11.2: Verify typecheck**

```bash
pnpm typecheck
```

- [ ] **Step 11.3: Commit**

```bash
git add lib/types/database.ts
git commit -m "chore: add database types placeholder"
```

---

## Task 12: next-themes + theme provider

**Files:**

- Create: `components/theme-provider.tsx`

- [ ] **Step 12.1: Install next-themes**

```bash
pnpm add next-themes
```

- [ ] **Step 12.2: Create `components/theme-provider.tsx`**

```tsx
'use client'

import { ThemeProvider as NextThemesProvider } from 'next-themes'
import type { ComponentProps } from 'react'

export function ThemeProvider({ children, ...props }: ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>
}
```

- [ ] **Step 12.3: Commit**

```bash
git add package.json pnpm-lock.yaml components/theme-provider.tsx
git commit -m "feat: add next-themes ThemeProvider"
```

---

## Task 13: Root layout + landing page with proper UI

**Files:**

- Modify: `app/layout.tsx`
- Modify: `app/page.tsx`

- [ ] **Step 13.1: Replace `app/layout.tsx`**

```tsx
import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Toaster } from '@/components/ui/sonner'
import { ThemeProvider } from '@/components/theme-provider'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'Scaffold',
  description: 'Next.js + Supabase scaffold',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
```

- [ ] **Step 13.2: Replace `app/page.tsx`**

```tsx
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 p-8">
      <div className="max-w-2xl text-center">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          Next.js + Supabase Scaffold
        </h1>
        <p className="text-muted-foreground mt-4 text-lg">
          A pristine starting point. Authentication, type-safe environment variables, and a
          component kit — wired up and ready to build on.
        </p>
      </div>
      <div className="flex gap-3">
        <Button asChild>
          <Link href="/login">Log in</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/signup">Sign up</Link>
        </Button>
      </div>
    </main>
  )
}
```

- [ ] **Step 13.3: Update smoke test for new landing heading**

Modify `tests/example.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import HomePage from '@/app/page'

describe('HomePage', () => {
  it('renders the landing heading and auth links', () => {
    render(<HomePage />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /next\.js \+ supabase scaffold/i,
    )
    expect(screen.getByRole('link', { name: /log in/i })).toHaveAttribute('href', '/login')
    expect(screen.getByRole('link', { name: /sign up/i })).toHaveAttribute('href', '/signup')
  })
})
```

- [ ] **Step 13.4: Verify tests + dev boot**

```bash
pnpm test --run
pnpm dev
```

Visit http://localhost:3000 — confirm landing page renders with heading, description, and two buttons. Dark-mode should work if system preference is dark. Ctrl+C to stop.

- [ ] **Step 13.5: Commit**

```bash
git add app/layout.tsx app/page.tsx tests/example.test.tsx
git commit -m "feat: build root layout with theme provider and landing page"
```

---

## Task 14: (auth) layout + login page + login form

**Files:**

- Create: `app/(auth)/layout.tsx`
- Create: `app/(auth)/login/page.tsx`
- Create: `components/auth/login-form.tsx`

- [ ] **Step 14.1: Create `app/(auth)/layout.tsx`**

```tsx
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">{children}</div>
    </main>
  )
}
```

- [ ] **Step 14.2: Create `app/(auth)/login/page.tsx`**

```tsx
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { LoginForm } from '@/components/auth/login-form'

export default function LoginPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Log in</CardTitle>
        <CardDescription>Enter your email and password to sign in.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <LoginForm />
        <p className="text-muted-foreground text-center text-sm">
          Don&apos;t have an account?{' '}
          <Link href="/signup" className="text-foreground underline underline-offset-4">
            Sign up
          </Link>
        </p>
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 14.3: Create `components/auth/login-form.tsx`**

```tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'

import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
})

type FormValues = z.infer<typeof schema>

export function LoginForm() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  })

  async function onSubmit(values: FormValues) {
    setIsSubmitting(true)
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword(values)
    setIsSubmitting(false)

    if (error) {
      toast.error(error.message)
      return
    }

    router.push('/dashboard')
    router.refresh()
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input type="email" autoComplete="email" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <Input type="password" autoComplete="current-password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </Form>
  )
}
```

- [ ] **Step 14.4: Verify dev server shows /login**

```bash
pnpm dev
```

Visit http://localhost:3000/login — card with email/password form should render. Form validation: submit with empty email → "Enter a valid email" message. Ctrl+C.

- [ ] **Step 14.5: Verify lint + typecheck**

```bash
pnpm lint
pnpm typecheck
```

- [ ] **Step 14.6: Commit**

```bash
git add "app/(auth)/" components/auth/login-form.tsx
git commit -m "feat: add (auth) layout, login page, and login form"
```

---

## Task 15: Signup page + signup form

**Files:**

- Create: `app/(auth)/signup/page.tsx`
- Create: `components/auth/signup-form.tsx`

- [ ] **Step 15.1: Create `app/(auth)/signup/page.tsx`**

```tsx
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { SignupForm } from '@/components/auth/signup-form'

export default function SignupPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Create account</CardTitle>
        <CardDescription>Sign up with email and password.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <SignupForm />
        <p className="text-muted-foreground text-center text-sm">
          Already have an account?{' '}
          <Link href="/login" className="text-foreground underline underline-offset-4">
            Log in
          </Link>
        </p>
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 15.2: Create `components/auth/signup-form.tsx`**

```tsx
'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'

import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'At least 8 characters'),
})

type FormValues = z.infer<typeof schema>

export function SignupForm() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  })

  async function onSubmit(values: FormValues) {
    setIsSubmitting(true)
    const supabase = createClient()
    const { error } = await supabase.auth.signUp({
      ...values,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    setIsSubmitting(false)

    if (error) {
      toast.error(error.message)
      return
    }

    setSubmitted(true)
  }

  if (submitted) {
    return (
      <p className="text-muted-foreground text-sm">
        Check your email for a confirmation link to finish signing up.
      </p>
    )
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input type="email" autoComplete="email" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <Input type="password" autoComplete="new-password" {...field} />
              </FormControl>
              <FormDescription>Minimum 8 characters.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
    </Form>
  )
}
```

- [ ] **Step 15.3: Verify dev server shows /signup**

Visit http://localhost:3000/signup — signup card renders with email/password, min-8 description, and "Already have an account? Log in" link.

- [ ] **Step 15.4: Commit**

```bash
git add "app/(auth)/signup/" components/auth/signup-form.tsx
git commit -m "feat: add signup page and form"
```

---

## Task 16: (app) layout guard + dashboard page

**Files:**

- Create: `app/(app)/layout.tsx`
- Create: `app/(app)/dashboard/page.tsx`

- [ ] **Step 16.1: Create `app/(app)/layout.tsx`**

```tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen">
      <header className="border-b">
        <div className="mx-auto flex max-w-5xl items-center justify-between p-4">
          <p className="text-sm font-medium">Scaffold</p>
          <p className="text-muted-foreground text-sm">{user.email}</p>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-4">{children}</main>
    </div>
  )
}
```

- [ ] **Step 16.2: Create `app/(app)/dashboard/page.tsx`**

```tsx
import { LogoutButton } from '@/components/auth/logout-button'

export default function DashboardPage() {
  return (
    <section className="space-y-6 py-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          You&apos;re signed in. This is a protected route.
        </p>
      </div>
      <LogoutButton />
    </section>
  )
}
```

- [ ] **Step 16.3: Verify build**

```bash
pnpm build
```

Expected: build succeeds, route `/dashboard` shown in the output. Note: `LogoutButton` doesn't exist yet (Task 17) so this will fail — complete Task 16 and 17 together, OR temporarily replace `<LogoutButton />` with `null` and remove the import until Task 17.

**For clean task isolation, replace `<LogoutButton />` with `{/* logout button — added in Task 17 */}` and skip the import for now.** We'll restore it in Task 17.

- [ ] **Step 16.4: Commit**

```bash
git add "app/(app)/"
git commit -m "feat: add (app) layout guard and dashboard page"
```

---

## Task 17: Logout button + /auth/signout route

**Files:**

- Create: `components/auth/logout-button.tsx`
- Create: `app/auth/signout/route.ts`
- Modify: `app/(app)/dashboard/page.tsx` (restore the LogoutButton)

- [ ] **Step 17.1: Create `app/auth/signout/route.ts`**

```ts
import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  await supabase.auth.signOut()
  return NextResponse.redirect(new URL('/', request.url), { status: 303 })
}
```

303 is the correct status code for POST→GET redirects after form submissions. Using `request.url` as the base (rather than `process.env.SITE_URL`) keeps us to our own rule of routing all env access through `@/lib/env`.

- [ ] **Step 17.2: Create `components/auth/logout-button.tsx`**

```tsx
import { Button } from '@/components/ui/button'

export function LogoutButton() {
  return (
    <form action="/auth/signout" method="post">
      <Button type="submit" variant="outline">
        Log out
      </Button>
    </form>
  )
}
```

No `'use client'` — this is a pure server component rendering a plain HTML form. The browser handles the POST natively.

- [ ] **Step 17.3: Restore `<LogoutButton />` in dashboard**

Replace the placeholder comment in `app/(app)/dashboard/page.tsx` with the real import and usage (as originally shown in Task 16.2).

- [ ] **Step 17.4: Verify build**

```bash
pnpm build
```

Expected: all routes build cleanly.

- [ ] **Step 17.5: Commit**

```bash
git add components/auth/logout-button.tsx app/auth/signout/ "app/(app)/dashboard/page.tsx"
git commit -m "feat: add logout button and /auth/signout POST handler"
```

---

## Task 18: /auth/callback route

**Files:**

- Create: `app/auth/callback/route.ts`

- [ ] **Step 18.1: Create `app/auth/callback/route.ts`**

```ts
import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const next = url.searchParams.get('next') ?? '/dashboard'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(new URL(next, request.url))
    }
  }

  // Fallback: something went wrong (no code, or exchange failed).
  return NextResponse.redirect(new URL('/login?error=auth_callback', request.url))
}
```

The `next` query parameter lets email confirmation links or OAuth flows opt into a specific post-auth destination — useful later. Default is `/dashboard`.

- [ ] **Step 18.2: Verify build**

```bash
pnpm build
```

- [ ] **Step 18.3: Commit**

```bash
git add app/auth/callback/
git commit -m "feat: add /auth/callback route for email confirm and OAuth"
```

---

## Task 19: .vscode/ editor config

**Files:**

- Create: `.vscode/settings.json`
- Create: `.vscode/extensions.json`

- [ ] **Step 19.1: Create `.vscode/settings.json`**

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit"
  },
  "eslint.validate": ["javascript", "javascriptreact", "typescript", "typescriptreact"],
  "typescript.tsdk": "node_modules/typescript/lib",
  "tailwindCSS.experimental.classRegex": [
    ["cva\\(([^)]*)\\)", "[\"'`]([^\"'`]*).*?[\"'`]"],
    ["cn\\(([^)]*)\\)", "[\"'`]([^\"'`]*).*?[\"'`]"]
  ]
}
```

- [ ] **Step 19.2: Create `.vscode/extensions.json`**

```json
{
  "recommendations": [
    "bradlc.vscode-tailwindcss",
    "dbaeumer.vscode-eslint",
    "esbenp.prettier-vscode"
  ]
}
```

- [ ] **Step 19.3: Commit**

```bash
git add .vscode/
git commit -m "chore: add .vscode config with format-on-save and recommended extensions"
```

---

## Task 20: Pre-commit hooks with simple-git-hooks + lint-staged

**Files:**

- Modify: `package.json` (add hook config)

- [ ] **Step 20.1: Install deps**

```bash
pnpm add -D simple-git-hooks lint-staged
```

- [ ] **Step 20.2: Add `simple-git-hooks` and `lint-staged` config to `package.json`**

Add these top-level keys to `package.json` (after the `scripts` block):

```json
  "simple-git-hooks": {
    "pre-commit": "pnpm lint-staged"
  },
  "lint-staged": {
    "*.{ts,tsx,js,jsx}": [
      "eslint --fix",
      "prettier --write"
    ],
    "*.{json,md,css}": [
      "prettier --write"
    ]
  }
```

- [ ] **Step 20.3: Install the git hook**

```bash
pnpm simple-git-hooks
```

Expected: "simple-git-hooks was installed" message. Hook is now in `.git/hooks/pre-commit`.

- [ ] **Step 20.4: Add a `prepare` script so the hook auto-installs after `pnpm install`**

Add to `package.json` scripts:

```json
    "prepare": "simple-git-hooks || true"
```

The `|| true` prevents `prepare` from failing in CI environments where `.git/` isn't present.

- [ ] **Step 20.5: Verify hook fires on commit**

Make a trivial whitespace change to `README.md`, stage, commit. Pre-commit should run Prettier. If it errors on an unrelated file, that's a real lint issue — fix it before proceeding.

- [ ] **Step 20.6: Commit the hook config itself**

```bash
git add package.json pnpm-lock.yaml
git commit -m "chore: add simple-git-hooks + lint-staged pre-commit"
```

---

## Task 21: Finalize README

**Files:**

- Modify: `README.md`

- [ ] **Step 21.1: Replace `README.md` with full content**

````markdown
# Scaffold — Next.js + Supabase

A pristine starting point for Next.js 16 + Supabase applications. Authentication is wired end-to-end; environment variables are validated; Tailwind v4 + shadcn/ui are ready to style on.

## Stack

- **Next.js 16** (App Router, Turbopack dev)
- **React 19.2** with the new compiler
- **TypeScript 6** (strict + `noUncheckedIndexedAccess`)
- **Tailwind CSS v4** (CSS-first config)
- **shadcn/ui** for accessible component primitives
- **Supabase** for auth and database (via `@supabase/ssr`)
- **Vitest + React Testing Library** for tests
- **ESLint flat config + Prettier** for lint/format
- **pnpm** as package manager

## Quick start

```bash
pnpm install
cp .env.example .env.local   # fill in Supabase values
pnpm dev
```

Visit http://localhost:3000.

## Environment variables

Copy `.env.example` to `.env.local` and fill in:

- `NEXT_PUBLIC_SUPABASE_URL` — your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — anon public key

Find these in the Supabase dashboard under **Project Settings → API**.

Env vars are validated at boot via `lib/env.ts`. Missing or malformed values fail with a readable error; always import from `@/lib/env`, never `process.env` directly.

## Database types

After linking a Supabase project:

```bash
pnpm dlx supabase link --project-ref <your-project-ref>
pnpm db:types
```

This regenerates `lib/types/database.ts` from your Supabase schema.

## Project structure

```
app/
├── (auth)/              # login, signup — centered card layout
├── (app)/               # protected routes — auth-gated by layout
├── auth/                # side-effect routes (callback, signout)
├── layout.tsx           # root: fonts, ThemeProvider, Toaster
└── page.tsx             # public landing

components/
├── ui/                  # shadcn-owned primitives (yours to edit)
├── auth/                # login/signup/logout forms
└── theme-provider.tsx   # dark mode

lib/
├── supabase/
│   ├── client.ts        # browser client — for client components
│   ├── server.ts        # server client — for RSC / actions / handlers
│   └── middleware.ts    # session refresh helper
├── env.ts               # zod-validated environment
├── utils.ts             # cn() helper
└── types/database.ts    # Supabase-generated types

middleware.ts            # root — delegates to lib/supabase/middleware.ts
tests/                   # Vitest + RTL tests
```

## Auth architecture

Three Supabase clients, each bound to its execution context:

- **Browser** (`lib/supabase/client.ts`) — client components, uses `document.cookie`.
- **Server** (`lib/supabase/server.ts`) — RSC / server actions / route handlers, uses `cookies()` from `next/headers`.
- **Middleware** (`lib/supabase/middleware.ts`) — root `middleware.ts` only, mutates response cookies to propagate rotated sessions.

Route gating lives in `app/(app)/layout.tsx` — every page under `(app)/` inherits auth protection via a single `supabase.auth.getUser()` check. Anonymous requests redirect to `/login`.

Always use `getUser()` for auth decisions, never `getSession()`. `getUser()` verifies with Supabase; `getSession()` trusts the cookie, which can be forged.

## Scripts

| Command             | Does                      |
| ------------------- | ------------------------- |
| `pnpm dev`          | Dev server with Turbopack |
| `pnpm build`        | Production build          |
| `pnpm start`        | Production server         |
| `pnpm lint`         | ESLint (warnings fail)    |
| `pnpm lint:fix`     | ESLint with autofix       |
| `pnpm format`       | Prettier write            |
| `pnpm format:check` | Prettier check            |
| `pnpm typecheck`    | `tsc --noEmit`            |
| `pnpm test`         | Vitest watch              |
| `pnpm test:ui`      | Vitest UI                 |
| `pnpm db:types`     | Regenerate Supabase types |

## Using this scaffold

Recommended: push to GitHub and mark the repo as a Template (Settings → "Template repository"). For each new project, click "Use this template" to get a fresh repo.

Alternative: `npx degit <user>/scaffold my-new-project`.

Do not use git submodule / upstream merge — scaffolds diverge within a few commits, and merging upstream changes into diverged code is usually more painful than just copying the file you want.

## What's deliberately not included

- Database schema / migrations — design per project
- OAuth providers — callback route is generic, add providers per project
- CI workflows — depends on deployment target
- Analytics, error tracking, feature flags — product-stage decisions
- State management, API abstraction (tRPC), i18n — opt in per project
- End-to-end tests (Playwright) — add when needed
- Storybook — add when needed

See [`docs/superpowers/specs/2026-04-24-nextjs-supabase-scaffold-design.md`](docs/superpowers/specs/2026-04-24-nextjs-supabase-scaffold-design.md) for full design rationale.
````

- [ ] **Step 21.2: Format and commit**

```bash
pnpm format
git add README.md
git commit -m "docs: finalize README with setup, architecture, and scripts"
```

---

## Task 22: Final verification checkpoint

No new files — this task proves the scaffold is pristine and ready.

- [ ] **Step 22.1: Clean install**

```bash
rm -rf node_modules .next
pnpm install
```

Expected: install completes; `prepare` script runs `simple-git-hooks` successfully.

- [ ] **Step 22.2: Run the full quality gate**

```bash
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test --run
pnpm build
```

All five must pass. If any fails, fix the root cause before marking this task complete. Do not add exceptions or `eslint-disable` comments to force passes.

- [ ] **Step 22.3: Manual smoke test in dev**

```bash
pnpm dev
```

With a real Supabase project configured in `.env.local`:

1. Visit `/` — landing renders, dark/light theming follows system.
2. Click "Log in" — login card renders with validation.
3. Click "Sign up" → submit valid email/password → "Check your email" confirmation state shown.
4. Confirm email → land on `/dashboard` via `/auth/callback`.
5. Dashboard shows email in header and a logout button.
6. Log out → redirected to `/`.
7. Directly visit `/dashboard` while logged out → redirected to `/login`.

If Supabase isn't set up, steps 3–6 can be skipped; verify 1, 2, and 7 (which only needs the middleware + layout guard to be wired).

Ctrl+C.

- [ ] **Step 22.4: Verify git state**

```bash
git status
git log --oneline
```

Expected: clean working tree, commits for each task (22ish + the initial spec commit).

- [ ] **Step 22.5: Final commit (if any trailing changes)**

```bash
git status
# If anything changed during verification, commit as:
# git commit -m "chore: final verification pass"
```

---

## Completion criteria

The scaffold is done when:

- `pnpm install` → clean, no warnings about deprecated packages
- `pnpm typecheck` → 0 errors
- `pnpm lint` → 0 errors, 0 warnings
- `pnpm format:check` → 0 errors
- `pnpm test --run` → all pass
- `pnpm build` → compiles, no errors
- `pnpm dev` → landing, login, signup pages render
- Protected route redirect works (`/dashboard` → `/login` when logged out)
- Git history shows one commit per task

## Post-implementation (not part of this plan)

After marking Task 22 complete:

1. Decide whether to push to GitHub + mark as template (recommended per spec).
2. Consider adding a short animated demo gif to the README — not scaffold-critical but nice for template consumers.
3. Whenever you improve the scaffold in the future, bump the copyright year / version / commit history — but treat it as a snapshot, not a living dep. Consumers stay on whichever snapshot they forked.
