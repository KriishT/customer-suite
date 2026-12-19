import 'server-only'
import { createClient } from '@supabase/supabase-js'
import type { Tables, TableName } from '../types'
import type { Store } from './index'

const client = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

const PAGE = 1000

// Supabase's generated builder types recurse too deeply to describe generically
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function filtered(q: any, where: object): any {
  for (const [k, v] of Object.entries(where)) q = v === null ? q.is(k, null) : q.eq(k, v)
  return q
}
const check = (error: { message: string } | null) => {
  if (error) throw new Error(`Database: ${error.message}`)
}

export const supabaseStore: Store = {
  async list<T extends TableName>(table: T, where: object) {
    const out: Tables[T][] = []
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await filtered(client().from(table).select('*'), where).order('id').range(from, from + PAGE - 1)
      check(error)
      out.push(...((data ?? []) as Tables[T][]))
      if (!data || data.length < PAGE) return out
    }
  },
  async insert(table, rows) {
    if (rows.length) check((await client().from(table).insert(rows as never)).error)
  },
  async update(table, where, patch) {
    check((await filtered(client().from(table).update(patch as never), where)).error)
  },
  async remove(table, where) {
    check((await filtered(client().from(table).delete(), where)).error)
  },
}
