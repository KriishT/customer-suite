'use client'
import { useMe } from '@/components/Shell'
import { buttonClass, Chip, Empty, Header, Metric, Panel, Skeleton } from '@/components/ui'
import { money, useApi } from '@/lib/client'

interface Data { month: string; usage: number; planFee: number; budget: number; projected: number; lines: { type: string; label: string; units: number; rate: number; cost: number }[]; invoices: { id: string; period: string; amount_usd: number; status: string }[] }
const monthName = (p: string) => new Date(`${p}-15`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

export default function BillingPage() {
  const { me } = useMe()
  const { data, error, reload } = useApi<Data>(me.user.role === 'admin' ? '/api/billing' : null)
  if (!data) return <Skeleton error={error} onRetry={reload} />
  const spent = data.planFee + data.usage
  const share = data.budget ? spent / data.budget : 0

  return (
    <>
      <Header title="Billing" sub={`Usage so far in ${monthName(data.month)}. Estimated from the usage log; no payment is taken here.`}>
        <a className={buttonClass()} href="/api/billing?format=csv" download>Download CSV</a>
      </Header>
      <div className="space-y-4 p-4 md:p-6">
        <div className="grid gap-3 sm:grid-cols-3">
          <Metric label="Spend so far" value={money(spent)} note={`Plan ${money(data.planFee)} + usage ${money(data.usage)}`} />
          <Metric label="Projected this month" value={money(data.projected)} note="At the current daily rate" />
          <Metric label="Monthly budget" value={money(data.budget)} note={`${Math.round(share * 100)}% used`} chip={share >= 0.8 ? <Chip tone="warn">Near limit</Chip> : null} />
        </div>
        <Panel title="Usage" note="Every billable event is logged">
          {data.lines.length === 0 ? <Empty title="No usage yet this month" /> : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>Item</th><th>Units</th><th>Rate</th><th>Cost</th><th className="w-1/3">Share of usage</th></tr></thead>
                <tbody>
                  {data.lines.map((l) => (
                    <tr key={l.type}>
                      <td>{l.label}</td><td className="num">{l.units.toLocaleString()}</td><td className="num">${l.rate}</td><td className="num">{money(l.cost)}</td>
                      <td><span className="block h-2 rounded-sm bg-accent" style={{ width: `${data.usage ? (l.cost / data.usage) * 100 : 0}%` }} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
        <Panel title="Past months">
          {data.invoices.length === 0 ? <p className="text-muted">No earlier records.</p> : (
            <table className="table">
              <tbody>{data.invoices.map((i) => <tr key={i.id}><td>{monthName(i.period)}</td><td className="num">{money(Number(i.amount_usd))}</td><td><Chip tone={i.status === 'paid' ? 'good' : 'warn'}>{i.status}</Chip></td></tr>)}</tbody>
            </table>
          )}
        </Panel>
      </div>
    </>
  )
}
