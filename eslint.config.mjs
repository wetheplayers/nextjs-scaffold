import { createRequire } from 'module'
import tailwind from 'eslint-plugin-tailwindcss'
import jsxA11y from 'eslint-plugin-jsx-a11y'

// eslint-config-next v16 ships native flat config (CJS arrays).
// Use createRequire to consume them from this ESM file without FlatCompat.
const require = createRequire(import.meta.url)
const nextCoreWebVitals = require('eslint-config-next/core-web-vitals')
const nextTypescript = require('eslint-config-next/typescript')

const config = [
  // next/core-web-vitals already registers jsx-a11y, react, react-hooks, @next/next plugins.
  ...nextCoreWebVitals,
  // next/typescript adds typescript-eslint recommended rules on top.
  ...nextTypescript,
  ...tailwind.configs['flat/recommended'],
  {
    // jsx-a11y plugin is already registered by next/core-web-vitals; only add rules here.
    rules: {
      ...jsxA11y.configs.recommended.rules,
      // Tailwind v4 uses CSS-first config; skip JS config lookup.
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

export default config
