import nextCoreWebVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'
import tailwind from 'eslint-plugin-tailwindcss'
import jsxA11y from 'eslint-plugin-jsx-a11y'

const config = [
  // Surface eslint-disable comments that no longer suppress anything.
  { linterOptions: { reportUnusedDisableDirectives: 'warn' } },
  // next/core-web-vitals already registers jsx-a11y, react, react-hooks, @next/next plugins.
  ...nextCoreWebVitals,
  // next/typescript adds typescript-eslint recommended rules on top.
  ...nextTypescript,
  ...tailwind.configs['flat/recommended'],
  {
    // jsx-a11y plugin is already registered by next/core-web-vitals; only add rules here.
    rules: {
      ...jsxA11y.flatConfigs.recommended.rules,
      // Tailwind v4 uses CSS-first config; skip JS config lookup.
      'tailwindcss/no-custom-classname': 'off',
    },
    settings: {
      tailwindcss: {
        // Tailwind v4 has no JS config file; silence the plugin's v3 resolution warning.
        config: {},
        callees: ['cn', 'clsx', 'cva'],
      },
    },
  },
  {
    ignores: ['.next/**', 'node_modules/**', 'coverage/**', 'next-env.d.ts'],
  },
]

export default config
