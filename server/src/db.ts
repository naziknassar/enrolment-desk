import { readFile } from 'node:fs/promises'
import pg from 'pg'

export type Query = <T>(sql: string, params?: unknown[]) => Promise<T[]>

export interface Db {
  query: Query
  transaction<T>(work: (query: Query) => Promise<T>): Promise<T>
  close(): Promise<void>
}

const schemaFile = new URL('./schema.sql', import.meta.url)

/**
 * Postgres when DATABASE_URL is set, otherwise an embedded Postgres (PGlite)
 * so the project runs locally and in tests with nothing to install.
 */
export async function createDb(databaseUrl?: string, dataDir?: string): Promise<Db> {
  const schema = await readFile(schemaFile, 'utf8')

  if (databaseUrl) {
    const pool = new pg.Pool({ connectionString: databaseUrl })
    await pool.query(schema)

    return {
      query: async <T>(sql: string, params?: unknown[]) =>
        (await pool.query(sql, params)).rows as T[],
      async transaction(work) {
        const client = await pool.connect()
        try {
          await client.query('BEGIN')
          const result = await work(
            async <T>(sql: string, params?: unknown[]) =>
              (await client.query(sql, params)).rows as T[],
          )
          await client.query('COMMIT')
          return result
        } catch (error) {
          await client.query('ROLLBACK')
          throw error
        } finally {
          client.release()
        }
      },
      close: () => pool.end(),
    }
  }

  const { PGlite } = await import('@electric-sql/pglite')
  const lite = await PGlite.create(dataDir)
  await lite.exec(schema)

  return {
    query: async <T>(sql: string, params?: unknown[]) =>
      (await lite.query<T>(sql, params)).rows,
    transaction: (work) =>
      lite.transaction((tx) =>
        work(async <T>(sql: string, params?: unknown[]) => (await tx.query<T>(sql, params)).rows),
      ),
    close: () => lite.close(),
  }
}
