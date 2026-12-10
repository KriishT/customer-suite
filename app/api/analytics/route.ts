import { authed } from '@/lib/http'
import { analytics, type Range } from '@/lib/services/analytics'
import { toCsv } from '@/lib/services/contacts'

export const GET = authed(async ({ req, session }) => {
  const q = new URL(req.url).searchParams
  const r = q.get('range')
  const range: Range = r === '7d' || r === 'month' ? r : '30d'
  const data = await analytics(session.workspace, range)
  if (q.get('format') !== 'csv') return data
  const csv = toCsv([['day', 'conversations', 'median_first_reply_minutes'], ...data.trend.map((t) => [t.day, String(t.conversations), t.medianReply == null ? '' : t.medianReply.toFixed(1)])])
  return new Response(csv, { headers: { 'content-type': 'text/csv', 'content-disposition': `attachment; filename="analytics-${range}.csv"` } })
})
