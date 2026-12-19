import 'server-only'
import { seed, type Database } from '../demo/seed'
import type { TableName, Tables } from '../types'
import type { Store } from './index'

const g = globalThis as unknown as { __tideline?: Database }
const data = () => (g.__tideline ??= seed())
const rows = <T extends TableName>(t: T) => data()[t] as Tables[T][]
const matches = (row: object, where: object) =>
  Object.entries(where).every(([k, v]) => (row as Record<string, unknown>)[k] === v)

export const memoryStore: Store = {
  async list(table, where) {
    return structuredClone(rows(table).filter((r) => matches(r, where)))
  },
  async insert(table, add) {
    rows(table).push(...structuredClone(add))
  },
  async update(table, where, patch) {
    for (const r of rows(table)) if (matches(r, where)) Object.assign(r, structuredClone(patch))
  },
  async remove(table, where) {
    const all = rows(table)
    for (let i = all.length - 1; i >= 0; i--) if (matches(all[i], where)) all.splice(i, 1)
  },
}
