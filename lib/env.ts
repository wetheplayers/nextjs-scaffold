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
