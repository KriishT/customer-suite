import type { Channel, Contact, Conversation, Message, Tables, UsageType } from '../types'
import { RATES } from '../rates'

export type Database = { [K in keyof Tables]: Tables[K][] }

export const DEMO_WS = 'harbor-pine'
export const DEMO_WS_2 = 'northlight'
export const DEMO_ADMIN = 'u-maya'
export const DEMO_MEMBER = 'u-jonas'

/** Deterministic random numbers so the demo looks the same on every start. */
function rng(seedValue: number) {
  let s = seedValue
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

export function seed(at = Date.now()): Database {
  const rand = rng(7)
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)]
  const ago = (minutes: number) => new Date(at - minutes * 60000).toISOString()
  let n = 0
  const id = (p: string) => `${p}-${++n}`
  const ws = DEMO_WS

  const db: Database = {
    workspaces: [
      {
        id: ws, name: 'Harbor & Pine', support_email: 'help@harborandpine.example', timezone: 'America/New_York',
        reply_targets: { chat: 15, sms: 30, email: 60, voice: 120 }, greeting: 'Hi. How can we help?',
        monthly_budget: 300, plan_fee: 99, phone_number: null, created_at: ago(60 * 24 * 600),
      },
      {
        id: DEMO_WS_2, name: 'Northlight Studio', support_email: 'hello@northlight.example', timezone: 'Europe/Helsinki',
        reply_targets: { chat: 10, sms: 30, email: 240, voice: 240 }, greeting: 'Hello. Ask us anything.',
        monthly_budget: 100, plan_fee: 29, phone_number: null, created_at: ago(60 * 24 * 90),
      },
    ],
    users: [], contacts: [], conversations: [], messages: [], ai_configs: [], broadcasts: [], broadcast_recipients: [],
    usage_logs: [], billing_records: [], api_sync_logs: [], notifications: [], tags: [],
  }

  const member = (workspace_id: string, user_id: string, full_name: string, role: 'admin' | 'member', status: 'active' | 'invited' = 'active') =>
    db.users.push({ id: id('m'), workspace_id, user_id, full_name, email: `${full_name.split(' ')[0].toLowerCase()}@example.com`, role, status, created_at: ago(60 * 24 * 200) })
  member(ws, DEMO_ADMIN, 'Maya Chen', 'admin')
  member(ws, DEMO_MEMBER, 'Jonas Okafor', 'member')
  member(ws, 'u-sam', 'Sam Rivera', 'member')
  member(ws, 'u-ana', 'Ana Petrova', 'member', 'invited')
  member(DEMO_WS_2, DEMO_ADMIN, 'Maya Chen', 'admin')

  for (const name of ['VIP', 'Newsletter', 'Wholesale', 'Shipping', 'Billing', 'Returns', 'Sales', 'Technical'])
    db.tags.push({ id: id('t'), workspace_id: ws, name })

  db.ai_configs.push({
    id: id('ai'), workspace_id: ws,
    business: 'Harbor & Pine sells home goods from Buffalo, NY. Ships to the US and Canada.',
    policies:
      'Returns are accepted within 30 days if the item is undamaged, including opened items.\nShipping is free on orders over $75.\nStandard shipping takes 3 to 5 business days.\nWe ship to the United States and Canada.\nFurniture has a 1 year warranty.\nYou can change a delivery address before the order ships.',
    tone: 'Warm, brief, no exclamation marks.',
    rules: 'Never promise a refund or a delivery date.',
    channels: { chat: true, email: false, sms: true, voice: false },
    handoff: { asks_human: true, money: true, missed_promise: true },
  })
  db.ai_configs.push({
    id: id('ai'), workspace_id: DEMO_WS_2, business: 'A small design studio.', policies: '', tone: 'Friendly.', rules: '',
    channels: { chat: true, email: false, sms: false, voice: false }, handoff: { asks_human: true, money: true, missed_promise: true },
  })

  const usage = (type: UsageType, units: number, minutes: number) =>
    db.usage_logs.push({ id: id('use'), workspace_id: ws, type, units, cost_usd: +(RATES[type] * units).toFixed(5), created_at: ago(minutes) })

  const contact = (full_name: string, email: string | null, phone: string | null, tags: string[], source: Contact['source'], lastMin: number) => {
    const c: Contact = { id: id('c'), workspace_id: ws, full_name, email, phone, tags, source, unsubscribed: false, created_at: ago(lastMin + 60 * 24 * Math.floor(rand() * 300)), last_contact_at: ago(lastMin) }
    db.contacts.push(c)
    return c
  }

  const conversation = (c: Contact, channel: Channel, startMin: number, extra: Partial<Conversation> = {}) => {
    const v: Conversation = {
      id: id('v'), workspace_id: ws, contact_id: c.id, channel, status: 'open', subject: null, tags: [], assigned_to: null,
      needs_human: null, waiting_since: null, first_reply_seconds: null, ai_replied: false, visitor_token: null, external_id: null,
      created_at: ago(startMin), last_message_at: ago(startMin), resolved_at: null, ...extra,
    }
    db.conversations.push(v)
    return v
  }
  const say = (v: Conversation, sender: Message['sender'], body: string, minutes: number, author: string | null = null) => {
    db.messages.push({ id: id('msg'), workspace_id: ws, conversation_id: v.id, sender, author, body, delivery: sender === 'customer' ? 'received' : 'simulated', raw: null, created_at: ago(minutes) })
    if (Date.parse(ago(minutes)) > Date.parse(v.last_message_at)) v.last_message_at = ago(minutes)
  }

  // Conversations that are waiting right now
  const priya = contact('Priya Raman', 'priya.r@example.com', '+17165550142', ['VIP', 'Newsletter'], 'email', 28)
  let v = conversation(priya, 'email', 185, { subject: 'Order HP-20418 is delayed', tags: ['Shipping'], needs_human: 'A promised date was missed', waiting_since: ago(161), ai_replied: true, first_reply_seconds: 60 })
  say(v, 'customer', 'Hi, my order HP-20418 was meant to arrive today. Tracking has not moved since Friday.', 185)
  say(v, 'ai', 'I am sorry about that. I have passed this to a teammate who can check with the carrier.', 184, 'Assistant')
  say(v, 'customer', 'Any news? I need it before Saturday.', 28)

  const waiting: [string, string, string | null, Channel, string, number, string, string | null, string | null, string[]][] = [
    ['Marcus Bell', 'marcus@example.com', '+15855550199', 'chat', 'I was charged twice this month', 118, 'Billing', 'u-jonas', 'Refund or charge dispute', ['Newsletter']],
    ['Lucía Ortega', 'lucia.o@example.com', '+12125550108', 'sms', 'The replacement arrived damaged', 72, 'Returns', DEMO_ADMIN, null, ['Wholesale']],
    ['Devon Park', 'devon.park@example.com', '+16465550177', 'chat', 'Can I change the delivery address?', 11, 'Shipping', DEMO_ADMIN, null, []],
    ['Aisha Khan', 'aisha.k@example.com', null, 'email', 'Do you ship to Canada?', 8, 'Sales', null, null, ['Newsletter']],
    ['Tom Whitaker', 'tom.w@example.com', '+13155550123', 'voice', 'Voicemail: question about the warranty', 4, 'Technical', 'u-jonas', null, []],
  ]
  for (const [name, email, phone, channel, text, mins, tag, owner, handoff, ctags] of waiting) {
    const c = contact(name, email, phone, ctags, channel, mins)
    const conv = conversation(c, channel, mins, { tags: [tag], assigned_to: owner, needs_human: handoff, waiting_since: ago(mins), subject: channel === 'email' ? text : null })
    say(conv, 'customer', text, mins)
  }

  const others: [string, string, string | null, string[], Contact['source']][] = [
    ['Hana Sato', 'hana@example.com', '+19175550135', ['VIP'], 'chat'], ['Owen Brandt', 'owen.b@example.com', '+15185550164', ['Newsletter'], 'manual'],
    ['Nadia Farouk', 'nadia.f@example.com', null, ['Wholesale', 'VIP'], 'manual'], ['Leo Martins', 'leo.m@example.com', '+16075550111', [], 'chat'],
    ['Ines Duarte', 'ines.d@example.com', '+19145550182', ['Newsletter'], 'email'], ['Kofi Mensah', 'kofi.m@example.com', '+17165550155', [], 'sms'],
  ]
  for (const [name, email, phone, tags, source] of others) contact(name, email, phone, tags, source, 60 * 24 * (1 + Math.floor(rand() * 12)))
  const first = ['Noah', 'Mia', 'Arjun', 'Sofia', 'Ethan', 'Zara', 'Mateo', 'Lena', 'Omar', 'Chloe', 'Ravi', 'Elena', 'Jamal', 'Freya', 'Diego', 'Yuki']
  const last = ['Fischer', 'Okoye', 'Larsen', 'Gupta', 'Moreno', 'Novak', 'Haddad', 'Byrne', 'Tanaka', 'Silva', 'Kowalski', 'Reyes']
  for (let i = 0; i < 140; i++) {
    const name = `${first[i % first.length]} ${last[(i * 5) % last.length]}`
    contact(name, `${name.replace(' ', '.').toLowerCase()}${i}@example.com`, null, rand() < 0.5 ? ['Newsletter'] : [], pick(['chat', 'email', 'manual'] as const), 60 * 24 * Math.floor(2 + rand() * 90))
  }

  // Sixty days of resolved history so analytics have something real to compute
  const questions: [string, string][] = [
    ['Where is my order?', 'Shipping'], ['How do I return this?', 'Returns'], ['Can I get an invoice?', 'Billing'],
    ['Is the oak table in stock?', 'Sales'], ['The drawer runner is loose', 'Technical'], ['Do you offer gift wrap?', 'Sales'],
  ]
  const hours = [8, 9, 9, 10, 10, 11, 11, 11, 12, 12, 12, 13, 13, 14, 14, 15, 16, 16, 17, 18, 19, 20]
  for (let day = 59; day >= 0; day--) {
    const count = 22 + Math.floor(rand() * 14)
    for (let i = 0; i < count; i++) {
      const when = new Date(at - day * 86400000)
      when.setUTCHours(pick(hours) + 5, Math.floor(rand() * 60), 0, 0)
      const minutes = (at - when.getTime()) / 60000
      if (minutes < 200) continue
      const channel = pick(['chat', 'chat', 'chat', 'email', 'email', 'sms', 'voice'] as Channel[])
      const [q, tag] = pick(questions)
      const c = pick(db.contacts.slice(12))
      const speed = { chat: 4, email: 30, sms: 10, voice: 2 }[channel]
      // replies get faster over the period
      const reply = Math.max(1, Math.round(speed * (0.5 + rand()) * (1 + day / 60)))
      const ai = rand() < 0.38
      const conv = conversation(c, channel, minutes, { tags: [tag], status: 'resolved', ai_replied: ai, assigned_to: ai ? null : pick([DEMO_ADMIN, DEMO_MEMBER, 'u-sam']), first_reply_seconds: ai ? 8 : reply * 60, resolved_at: ago(minutes - reply - 20) })
      say(conv, 'customer', q, minutes)
      say(conv, ai ? 'ai' : 'agent', 'Thanks for getting in touch. Here is what we can do.', minutes - reply, ai ? 'Assistant' : 'Maya Chen')
      usage(channel === 'sms' ? 'sms_sent' : channel === 'email' ? 'email_sent' : channel === 'voice' ? 'voice_minute' : 'chat_message', channel === 'voice' ? 4 : 2, minutes)
      if (ai) usage('ai_reply', 3, minutes)
    }
  }
  const hana = db.contacts.find((c) => c.full_name === 'Hana Sato')!
  v = conversation(hana, 'chat', 20, { tags: ['Technical'], assigned_to: 'u-sam', first_reply_seconds: 120 })
  say(v, 'customer', 'The lamp switch is stuck', 20)
  say(v, 'agent', 'Hold the base and turn it a quarter to the left. Does that free it?', 18, 'Sam Rivera')
  say(v, 'customer', 'Thanks, that fixed it', 2)
  v.waiting_since = ago(2)
  conversation(priya, 'chat', 60 * 24 * 44, { status: 'resolved', tags: ['Returns'], subject: 'Wrong size sent', resolved_at: ago(60 * 24 * 43) })

  const sent = (subject: string, daysAgo: number, total: number, fail: number, openRate: number) => {
    const b = { id: id('b'), workspace_id: ws, subject, body: 'Hi {{first_name}},\n\nNews from Harbor & Pine.', tags: ['Newsletter'], status: (fail > 5 ? 'failed' : 'complete') as 'failed' | 'complete', created_by: DEMO_ADMIN, created_at: ago(60 * 24 * daysAgo) }
    db.broadcasts.push(b)
    db.contacts.filter((c) => c.tags.includes('Newsletter') && c.email).slice(0, total).forEach((c, i) =>
      db.broadcast_recipients.push({ id: id('r'), workspace_id: ws, broadcast_id: b.id, contact_id: c.id, email: c.email!, status: i < fail ? 'failed' : 'sent', opened_at: i >= fail && rand() < openRate ? ago(60 * 24 * daysAgo - 60) : null, error: i < fail ? 'Mailbox unavailable' : null, created_at: b.created_at }))
  }
  sent('Restock: linen throws', 24, 60, 14, 0.25)
  sent('Your loyalty points expire soon', 12, 48, 1, 0.6)
  sent('Winter collection is here', 5, 70, 2, 0.48)

  for (const [period, amount] of [['2026-09', 187.02], ['2026-10', 198.45], ['2026-11', 224.1]] as const)
    db.billing_records.push({ id: id('bill'), workspace_id: ws, period, amount_usd: amount, status: 'paid', created_at: ago(1000) })

  db.notifications.push(
    { id: id('n'), workspace_id: ws, user_id: null, text: 'Priya Raman needs a person: a promised date was missed', href: '/inbox', read: false, created_at: ago(160) },
    { id: id('n'), workspace_id: ws, user_id: null, text: 'Marcus Bell is past the reply target', href: '/inbox', read: false, created_at: ago(100) },
  )
  return db
}
