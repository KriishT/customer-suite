export type Channel = 'chat' | 'email' | 'sms' | 'voice'
export type Role = 'admin' | 'member'
export type Status = 'open' | 'pending' | 'resolved'
export const CHANNELS: Channel[] = ['chat', 'email', 'sms', 'voice']
export const CHANNEL_LABEL: Record<Channel, string> = { chat: 'Chat', email: 'Email', sms: 'SMS', voice: 'Voice' }

export interface Workspace {
  id: string; name: string; support_email: string; timezone: string
  reply_targets: Record<Channel, number> // minutes
  greeting: string; monthly_budget: number; plan_fee: number
  phone_number: string | null; created_at: string
}
export interface Member {
  id: string; workspace_id: string; user_id: string; email: string; full_name: string
  role: Role; status: 'active' | 'invited'; created_at: string
}
export interface Contact {
  id: string; workspace_id: string; full_name: string; email: string | null; phone: string | null
  tags: string[]; source: Channel | 'manual'; unsubscribed: boolean; created_at: string; last_contact_at: string
}
export interface Conversation {
  id: string; workspace_id: string; contact_id: string; channel: Channel; status: Status
  subject: string | null; tags: string[]; assigned_to: string | null; needs_human: string | null
  waiting_since: string | null; first_reply_seconds: number | null; ai_replied: boolean
  visitor_token: string | null; external_id: string | null
  created_at: string; last_message_at: string; resolved_at: string | null
}
export interface Message {
  id: string; workspace_id: string; conversation_id: string
  sender: 'customer' | 'agent' | 'ai' | 'note' | 'system'; author: string | null; body: string
  delivery: 'sent' | 'failed' | 'simulated' | 'received'; raw: string | null; created_at: string
}
export interface AiConfig {
  id: string; workspace_id: string; business: string; policies: string; tone: string; rules: string
  channels: Record<Channel, boolean>
  handoff: { asks_human: boolean; money: boolean; missed_promise: boolean }
}
export interface Broadcast {
  id: string; workspace_id: string; subject: string; body: string; tags: string[]
  status: 'sending' | 'complete' | 'failed'; created_by: string; created_at: string
}
export interface Recipient {
  id: string; workspace_id: string; broadcast_id: string; contact_id: string; email: string
  status: 'queued' | 'sent' | 'failed'; opened_at: string | null; error: string | null; created_at: string
}
export type UsageType = 'chat_message' | 'email_sent' | 'broadcast_email' | 'sms_sent' | 'sms_received' | 'voice_minute' | 'ai_reply'
export interface UsageLog {
  id: string; workspace_id: string; type: UsageType; units: number; cost_usd: number; created_at: string
}
export interface BillingRecord {
  id: string; workspace_id: string; period: string; amount_usd: number; status: 'paid' | 'due'; created_at: string
}
export interface SyncLog {
  id: string; workspace_id: string; service: string; event: string; ok: boolean; detail: string | null; created_at: string
}
export interface Notification {
  id: string; workspace_id: string; user_id: string | null; text: string; href: string; read: boolean; created_at: string
}
export interface Tag { id: string; workspace_id: string; name: string }

export interface Tables {
  workspaces: Workspace; users: Member; contacts: Contact; conversations: Conversation; messages: Message
  ai_configs: AiConfig; broadcasts: Broadcast; broadcast_recipients: Recipient; usage_logs: UsageLog
  billing_records: BillingRecord; api_sync_logs: SyncLog; notifications: Notification; tags: Tag
}
export type TableName = keyof Tables
