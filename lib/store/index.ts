import 'server-only'
import { isDemo } from '../env'
import type { TableName, Tables } from '../types'
import { memoryStore } from './memory'
import { supabaseStore } from './supabase'

export type Where<T extends TableName> = Partial<Tables[T]>

/**
 * The only door to data. `where` is matched by equality; services always pass
 * workspace_id so one workspace can never read another's rows.
 */
export interface Store {
  list<T extends TableName>(table: T, where: Where<T>): Promise<Tables[T][]>
  insert<T extends TableName>(table: T, rows: Tables[T][]): Promise<void>
  update<T extends TableName>(table: T, where: Where<T>, patch: Partial<Tables[T]>): Promise<void>
  remove<T extends TableName>(table: T, where: Where<T>): Promise<void>
}

export const db = (): Store => (isDemo() ? memoryStore : supabaseStore)

export async function one<T extends TableName>(table: T, where: Where<T>): Promise<Tables[T] | null> {
  return (await db().list(table, where))[0] ?? null
}

export const newId = () => crypto.randomUUID()
export const now = () => new Date().toISOString()
