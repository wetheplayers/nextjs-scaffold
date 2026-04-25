import 'server-only'
import { z } from 'zod'

const serverSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
})

export type ServerEnv = z.infer<typeof serverSchema>

function formatError(error: z.ZodError) {
  const issues = error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n')
  return `Invalid environment variables:\n${issues}\n\nSee .env.example.`
}

const parsed = serverSchema.safeParse(process.env)
if (!parsed.success) {
  throw new Error(formatError(parsed.error))
}

export const serverEnv: ServerEnv = parsed.data
