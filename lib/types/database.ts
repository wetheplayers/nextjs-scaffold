/**
 * Database types — regenerate with `pnpm db:types` after linking a Supabase project:
 *
 *   pnpm dlx supabase link --project-ref <your-project-ref>
 *   pnpm db:types
 *
 * Until then, this file ships a permissive stub so the rest of the scaffold typechecks.
 * The shape mirrors `supabase gen types typescript` output (public/auth/storage schemas)
 * so `.schema('auth')` and `.schema('storage')` type-check against the stub as well.
 */

type EmptySchema = {
  Tables: Record<string, never>
  Views: Record<string, never>
  Functions: Record<string, never>
  Enums: Record<string, never>
  CompositeTypes: Record<string, never>
}

export type Database = {
  public: EmptySchema
  auth: EmptySchema
  storage: EmptySchema
}
