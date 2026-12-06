import { defineConfig } from 'drizzle-kit'

/**
 * Used only by `npm run db:generate`, which writes SQL migrations to
 * `./drizzle` from the schema. The app applies them on startup.
 */
export default defineConfig({
  dialect: 'postgresql',
  out: './drizzle',
  schema: './src/infra/db/schema.ts',
})
