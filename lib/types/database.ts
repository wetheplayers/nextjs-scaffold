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
