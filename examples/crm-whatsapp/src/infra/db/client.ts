import 'server-only'

import { mkdir } from 'node:fs/promises'
import path from 'node:path'

import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'

import * as schema from './schema'

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>

export interface DatabaseConfig {
  /** Postgres connection string. When unset, PGlite is used. */
  databaseUrl: string | undefined
  /** Folder of the PGlite database. `memory://` keeps it in memory (tests). */
  pgliteDataDir: string
}

const MIGRATIONS_FOLDER = path.join(process.cwd(), 'drizzle')

async function connectPostgres(url: string): Promise<Database> {
  const { default: postgres } = await import('postgres')
  const { drizzle } = await import('drizzle-orm/postgres-js')
  const { migrate } = await import('drizzle-orm/postgres-js/migrator')

  const db = drizzle(postgres(url, { max: 10 }), { schema })
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER })

  return db
}

async function connectPglite(dataDir: string): Promise<Database> {
  const { PGlite } = await import('@electric-sql/pglite')
  const { drizzle } = await import('drizzle-orm/pglite')
  const { migrate } = await import('drizzle-orm/pglite/migrator')

  if (!dataDir.startsWith('memory://')) {
    await mkdir(dataDir, { recursive: true })
  }

  const db = drizzle(new PGlite(dataDir), { schema })
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER })

  return db
}

/** Opens the database and applies pending migrations. */
export function connectDatabase(config: DatabaseConfig): Promise<Database> {
  return config.databaseUrl
    ? connectPostgres(config.databaseUrl)
    : connectPglite(config.pgliteDataDir)
}
