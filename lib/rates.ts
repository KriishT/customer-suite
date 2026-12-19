import type { UsageType } from './types'

/** Illustrative per-unit prices in USD, used to estimate cost from the usage log. */
export const RATES: Record<UsageType, number> = {
  chat_message: 0.002, email_sent: 0.001, broadcast_email: 0.001, sms_sent: 0.0079,
  sms_received: 0.0079, voice_minute: 0.05, ai_reply: 0.02,
}
export const USAGE_LABEL: Record<UsageType, string> = {
  chat_message: 'Chat messages', email_sent: 'Email replies', broadcast_email: 'Broadcast emails', sms_sent: 'SMS sent',
  sms_received: 'SMS received', voice_minute: 'Voice minutes', ai_reply: 'AI replies',
}
