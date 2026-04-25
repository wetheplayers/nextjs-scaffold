import type { MetadataRoute } from 'next'
import { clientEnv } from '@/lib/env/client'

// Served at /robots.txt. Disallow auth-gated and side-effect routes so
// crawlers don't burn budget on redirects or hit the auth callback.
export default function robots(): MetadataRoute.Robots {
  const base = clientEnv.NEXT_PUBLIC_SITE_URL

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/dashboard', '/settings', '/auth/'],
    },
    sitemap: `${base}/sitemap.xml`,
  }
}
