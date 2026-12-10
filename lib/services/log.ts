import 'server-only'
import { RATES } from '../rates'
import { db, newId, now } from '../store'
import type { UsageType } from '../types'

export const logUsage = (workspace_id: string, type: UsageType, units = 1) =>
  db().insert('usage_logs', [{ id: newId(), workspace_id, type, units, cost_usd: +(RATES[type] * units).toFixed(5), created_at: now() }])

export const logSync = (workspace_id: string, service: string, event: string, ok: boolean, detail: string | null = null) =>
  db().insert('api_sync_logs', [{ id: newId(), workspace_id, service, event, ok, detail: detail?.slice(0, 500) ?? null, created_at: now() }])

export const notify = (workspace_id: string, text: string, href: string, user_id: string | null = null) =>
  db().insert('notifications', [{ id: newId(), workspace_id, user_id, text, href, read: false, created_at: now() }])
