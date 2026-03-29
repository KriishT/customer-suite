import { createAdminClient } from './supabase/admin'

export async function logWebhookFailure({
  workspace_id,
  service,
  event,
  error,
  payload,
}: {
  workspace_id?: string
  service: string
  event: string
  error: unknown
  payload?: Record<string, unknown>
}) {
  try {
    const supabase = createAdminClient()
    await supabase.from('api_sync_logs').insert({
      workspace_id: workspace_id ?? null,
      service,
      event,
      status: 'failed',
      error_message: error instanceof Error ? error.message : String(error),
      metadata: payload ?? {},
    })
  } catch {
    console.error('[webhook-logger] Failed to write failure log:', error)
  }
}

export async function logApiCall({
  workspace_id,
  service,
  event,
  status,
  metadata,
}: {
  workspace_id?: string
  service: string
  event: string
  status: 'success' | 'failed'
  metadata?: Record<string, unknown>
}) {
  try {
    const supabase = createAdminClient()
    await supabase.from('api_sync_logs').insert({
      workspace_id: workspace_id ?? null,
      service,
      event,
      status,
      metadata: metadata ?? {},
    })
  } catch {
    console.error('[webhook-logger] Failed to write API call log')
  }
}
