// Unified async SQLite / Turso (libSQL) adapter.
// - When TURSO_DATABASE_URL is set -> connects to Turso Cloud SQLite (permanent 0-cost cloud persistence).
// - Otherwise -> uses Node 22 built-in node:sqlite against local data/dongxihui.db.
import { createClient } from '@libsql/client'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

export function createDb(dataDir) {
  const tursoUrl = (process.env.TURSO_DATABASE_URL || '').trim()
  const tursoToken = (process.env.TURSO_AUTH_TOKEN || '').trim()

  if (tursoUrl) {
    const client = createClient({
      url: tursoUrl,
      authToken: tursoToken || undefined,
    })
    return {
      mode: 'turso',
      async exec(sql) {
        const stmts = sql
          .split(';')
          .map((s) => s.trim())
          .filter(Boolean)
        for (const s of stmts) await client.execute(s)
      },
      async get(sql, ...args) {
        const res = await client.execute({ sql, args })
        return res.rows[0] ? { ...res.rows[0] } : undefined
      },
      async all(sql, ...args) {
        const res = await client.execute({ sql, args })
        return res.rows.map((r) => ({ ...r }))
      },
      async run(sql, ...args) {
        await client.execute({ sql, args })
      },
    }
  }

  mkdirSync(dataDir, { recursive: true })
  const local = new DatabaseSync(join(dataDir, 'dongxihui.db'))
  local.exec('PRAGMA journal_mode = WAL;')
  return {
    mode: 'local',
    async exec(sql) {
      local.exec(sql)
    },
    async get(sql, ...args) {
      return local.prepare(sql).get(...args)
    },
    async all(sql, ...args) {
      return local.prepare(sql).all(...args)
    },
    async run(sql, ...args) {
      local.prepare(sql).run(...args)
    },
  }
}
