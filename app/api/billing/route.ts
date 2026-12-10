import { authed } from '@/lib/http'
import { RATES, USAGE_LABEL } from '@/lib/rates'
import { localParts } from '@/lib/services/analytics'
import { toCsv } from '@/lib/services/contacts'
import { db } from '@/lib/store'
import type { UsageType } from '@/lib/types'

export const GET = authed(async ({ req, session }) => {
  const ws = session.workspace
  const today = localParts(Date.now(), ws.timezone).day
  const month = today.slice(0, 7)
  const [logs, records] = await Promise.all([db().list('usage_logs', { workspace_id: ws.id }), db().list('billing_records', { workspace_id: ws.id })])
  const mine = logs.filter((l) => localParts(l.created_at, ws.timezone).day.startsWith(month))
  const lines = (Object.keys(RATES) as UsageType[]).map((type) => {
    const rows = mine.filter((l) => l.type === type)
    return { type, label: USAGE_LABEL[type], units: rows.reduce((s, l) => s + Number(l.units), 0), rate: RATES[type], cost: rows.reduce((s, l) => s + Number(l.cost_usd), 0) }
  }).filter((l) => l.units > 0).sort((a, b) => b.cost - a.cost)
  if (new URL(req.url).searchParams.get('format') === 'csv') {
    const csv = toCsv([['item', 'units', 'rate_usd', 'cost_usd'], ...lines.map((l) => [l.label, String(l.units), String(l.rate), l.cost.toFixed(4)])])
    return new Response(csv, { headers: { 'content-type': 'text/csv', 'content-disposition': `attachment; filename="usage-${month}.csv"` } })
  }
  const usage = lines.reduce((s, l) => s + l.cost, 0)
  const day = Number(today.slice(8))
  const inMonth = new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate()
  return {
    month, lines, usage, planFee: ws.plan_fee, budget: ws.monthly_budget,
    projected: ws.plan_fee + (usage / day) * inMonth,
    invoices: records.sort((a, b) => b.period.localeCompare(a.period)),
  }
}, 'admin')
