import { createAdminClient } from './supabase/admin'

export type ActivityAction =
  | 'conversation.replied'
  | 'conversation.status_changed'
  | 'conversation.assigned'
  | 'conversation.tagged'
  | 'email.sent'
  | 'email.broadcast_sent'
  | 'sms.sent'
  | 'contact.created'
  | 'contact.exported'
  | 'ai.response_sent'

export async function logActivity({
  workspace_id,
  user_id,
  action,
  entity_type,
  entity_id,
  metadata,
}: {
  workspace_id: string
  user_id?: string
  action: ActivityAction
  entity_type?: string
  entity_id?: string
  metadata?: Record<string, unknown>
}) {
  try {
    const supabase = createAdminClient()
    await supabase.from('activity_logs').insert({
      workspace_id,
      user_id: user_id ?? null,
      action,
      entity_type: entity_type ?? null,
      entity_id: entity_id ?? null,
      metadata: metadata ?? {},
    })
  } catch {
    // Never throw from logger
  }
}
