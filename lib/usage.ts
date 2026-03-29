import { createAdminClient } from './supabase/admin'

export const USAGE_RATES = {
  chat_message: 0.002,
  email_sent: 0.001,
  broadcast_sent: 0.001,
  sms_sent: 0.0075,
  sms_received: 0.0075,
  voice_minute: 0.05,
  ai_response: 0.003,
} as const

type UsageEventType = keyof typeof USAGE_RATES

const EVENT_CHANNELS: Record<UsageEventType, string> = {
  chat_message: 'chat',
  email_sent: 'email',
  broadcast_sent: 'email',
  sms_sent: 'sms',
  sms_received: 'sms',
  voice_minute: 'voice',
  ai_response: 'ai',
}

export async function logUsage({
  workspace_id,
  event_type,
  units = 1,
  metadata,
}: {
  workspace_id: string
  event_type: UsageEventType
  units?: number
  metadata?: Record<string, unknown>
}) {
  const supabase = createAdminClient()
  await supabase.from('usage_logs').insert({
    workspace_id,
    channel: EVENT_CHANNELS[event_type],
    event_type,
    units,
    cost_usd: USAGE_RATES[event_type] * units,
    metadata,
  })
}
