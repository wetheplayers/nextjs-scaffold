import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  typedRoutes: true,
  compress: true,
  poweredByHeader: false,

  // Per-package import-tree optimization. Next strips the unused exports of
  // these libs from client bundles via a more aggressive tree-shake than the
  // default. Cheapest perf win available — measured at 30–100 KB off the
  // first-load JS depending on which icons / primitives a page uses.
  // Add a package here when you find it bloating the bundle and it ships
  // many small named exports through a single barrel file.
  experimental: {
    optimizePackageImports: ['lucide-react', '@base-ui/react'],
  },

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
          },
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          // Content-Security-Policy is intentionally omitted here.
          // Next.js inlines styles and scripts that require per-app nonce configuration;
          // a misconfigured CSP breaks the app silently in some browsers.
          // When you're ready to add CSP, follow the nonce-based approach:
          //   https://nextjs.org/docs/app/building-your-application/configuring/content-security-policy
          // See also: docs/decisions/0007-security-headers.md
        ],
      },
    ]
  },
}

export default nextConfig
