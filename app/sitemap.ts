import type { MetadataRoute } from 'next'
import { clientEnv } from '@/lib/env/client'

// Served at /sitemap.xml. Add new public routes here as they ship.
// Authenticated routes (/dashboard, /settings) are deliberately omitted —
// they're disallowed in robots.ts and have no public content.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = clientEnv.NEXT_PUBLIC_SITE_URL

  return [
    {
      url: `${base}/`,
      changeFrequency: 'monthly',
      priority: 1,
    },
    {
      url: `${base}/login`,
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${base}/signup`,
      changeFrequency: 'yearly',
      priority: 0.5,
    },
  ]
}
