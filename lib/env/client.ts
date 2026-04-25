import { z } from 'zod'

const clientSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  // Canonical origin for the site. Used by metadataBase, OpenGraph URLs,
  // sitemap.ts, and robots.ts. Defaults to localhost so dev / CI works
  // without configuration; production deploys MUST set this so share
  // previews and search engines see the right host.
  NEXT_PUBLIC_SITE_URL: z.string().url().default('http://localhost:3000'),
})

export type ClientEnv = z.infer<typeof clientSchema>

function formatError(error: z.ZodError) {
  const issues = error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n')
  return `Invalid environment variables:\n${issues}\n\nSee .env.example.`
}

const parsed = clientSchema.safeParse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
})
if (!parsed.success) {
  throw new Error(formatError(parsed.error))
}

export const clientEnv: ClientEnv = parsed.data
