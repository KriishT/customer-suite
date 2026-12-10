import 'server-only'
import { db } from '../store'
import { CHANNELS, type Conversation, type Workspace } from '../types'

export type Range = '7d' | '30d' | 'month'

export const median = (a: number[]) => {
  if (!a.length) return null
  const s = [...a].sort((x, y) => x - y)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** Calendar day, weekday (0 = Monday) and hour in the workspace's time zone. */
export function localParts(iso: string | number, timeZone: string) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', weekday: 'short' })
      .formatToParts(new Date(iso)).map((x) => [x.type, x.value]),
  )
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), weekday: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) }
}

export async function analytics(ws: Workspace, range: Range) {
  const all = await db().list('conversations', { workspace_id: ws.id })
  const dayMs = 86400000
  const today = localParts(Date.now(), ws.timezone).day
  const days = range === '7d' ? 7 : range === '30d' ? 30 : Number(today.slice(8))
  const keys = Array.from({ length: days }, (_, i) => localParts(Date.now() - (days - 1 - i) * dayMs, ws.timezone).day)
  const inRange = all.filter((c) => keys.includes(localParts(c.created_at, ws.timezone).day))
  const before = all.filter((c) => {
    const age = Date.now() - Date.parse(c.created_at)
    return age > days * dayMs && age <= 2 * days * dayMs
  })

  const replyMinutes = (list: Conversation[]) => median(list.flatMap((c) => (c.first_reply_seconds != null ? [c.first_reply_seconds / 60] : [])))
  const summary = (list: Conversation[]) => ({
    conversations: list.length,
    medianReply: replyMinutes(list),
    aiShare: list.length ? list.filter((c) => c.ai_replied && !c.needs_human).length / list.length : 0,
    resolved: list.filter((c) => c.status === 'resolved').length,
  })

  const heat = Array.from({ length: 7 }, () => Array(24).fill(0) as number[])
  for (const c of inRange) {
    const p = localParts(c.created_at, ws.timezone)
    heat[p.weekday][p.hour]++
  }
  const tags = new Map<string, number>()
  for (const c of inRange) for (const t of c.tags) tags.set(t, (tags.get(t) ?? 0) + 1)

  return {
    from: keys[0], to: keys[keys.length - 1],
    current: summary(inRange), previous: summary(before),
    trend: keys.map((day) => {
      const list = inRange.filter((c) => localParts(c.created_at, ws.timezone).day === day)
      return { day, conversations: list.length, medianReply: replyMinutes(list) }
    }),
    heat,
    channels: CHANNELS.map((channel) => {
      const list = inRange.filter((c) => c.channel === channel)
      return { channel, ...summary(list) }
    }),
    tags: [...tags].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count })),
    target: Math.min(...Object.values(ws.reply_targets)),
  }
}

/** A rolling 24 hours, so the page is as useful just after midnight as at midday. */
export async function overview(ws: Workspace) {
  const [all, members] = await Promise.all([db().list('conversations', { workspace_id: ws.id }), db().list('users', { workspace_id: ws.id })])
  const nowMs = Date.now()
  const hour = 3600000
  const recent = (iso: string) => nowMs - Date.parse(iso) < 24 * hour
  const open = all.filter((c) => c.status !== 'resolved')
  const waiting = open.filter((c) => c.waiting_since)
  const over = waiting.filter((c) => (nowMs - Date.parse(c.waiting_since!)) / 60000 > ws.reply_targets[c.channel])
  const created = all.filter((c) => recent(c.created_at))

  // The last 16 clock hours, each compared with the same hour over the seven days before
  const key = (ms: number) => { const p = localParts(ms, ws.timezone); return `${p.day} ${p.hour}` }
  const counts = new Map<string, number>()
  for (const c of all) { const k = key(Date.parse(c.created_at)); counts.set(k, (counts.get(k) ?? 0) + 1) }
  const hourly = Array.from({ length: 16 }, (_, i) => {
    const at = nowMs - (15 - i) * hour
    let before = 0
    for (let d = 1; d <= 7; d++) before += counts.get(key(at - d * 24 * hour)) ?? 0
    return { hour: localParts(at, ws.timezone).hour, count: counts.get(key(at)) ?? 0, usual: before / 7 }
  })
  const tags = new Map<string, number>()
  for (const c of created) for (const t of c.tags) tags.set(t, (tags.get(t) ?? 0) + 1)

  return {
    waiting: waiting.length, overdue: over.length,
    medianReplySeconds: median(created.flatMap((c) => (c.first_reply_seconds != null ? [c.first_reply_seconds] : []))),
    resolved: all.filter((c) => c.resolved_at && recent(c.resolved_at)).length,
    aiShare: created.length ? created.filter((c) => c.ai_replied && !c.needs_human).length / created.length : 0,
    handoffs: open.filter((c) => c.needs_human).length,
    hourly,
    channels: CHANNELS.map((channel) => ({ channel, count: created.filter((c) => c.channel === channel).length })),
    tags: [...tags].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, count]) => ({ name, count })),
    team: members.filter((m) => m.status === 'active').map((m) => ({ id: m.user_id, name: m.full_name, open: open.filter((c) => c.assigned_to === m.user_id).length })),
  }
}
