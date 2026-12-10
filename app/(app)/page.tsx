'use client'
import Link from 'next/link'
import { useMe } from '@/components/Shell'
import { buttonClass, Chip, Empty, Header, Metric, Panel, Skeleton, Tide } from '@/components/ui'
import { duration, useApi } from '@/lib/client'
import type { overview } from '@/lib/services/analytics'
import { CHANNEL_LABEL, type Channel } from '@/lib/types'

type Overview = Awaited<ReturnType<typeof overview>>
export interface Row { id: string; channel: Channel; status: string; tags: string[]; assigned_to: string | null; waiting_since: string | null; needs_human: string | null; last_message_at: string; name: string; email: string | null; preview: string }

export default function OverviewPage() {
  const { me } = useMe()
  const { data, error, reload } = useApi<Overview>('/api/overview', 15000)
  const { data: rows } = useApi<Row[]>('/api/conversations', 8000)
  if (!data) return <Skeleton error={error} onRetry={reload} />

  const queue = (rows ?? []).filter((r) => r.waiting_since && r.status !== 'resolved').slice(0, 6)
  const owner = (id: string | null) => me.members.find((m) => m.id === id)?.name ?? '—'
  const max = Math.max(1, ...data.hourly.flatMap((h) => [h.count, h.usual]))
  const maxChannel = Math.max(1, ...data.channels.map((c) => c.count))

  return (
    <>
      <Header title="Overview" sub={new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}>
        <Link href="/inbox" className={buttonClass('primary')}>Open inbox</Link>
      </Header>
      <div className="space-y-4 p-4 md:p-6">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Waiting on us" value={data.waiting} chip={data.overdue ? <Chip tone="danger">{data.overdue} overdue</Chip> : <Chip tone="good">on target</Chip>} />
          <Metric label="Median first reply, 24h" value={duration(data.medianReplySeconds)} />
          <Metric label="Resolved, 24h" value={data.resolved} />
          <Metric label="Handled by assistant, 24h" value={`${Math.round(data.aiShare * 100)}%`} chip={data.handoffs ? <Chip>{data.handoffs} handed off</Chip> : null} />
        </div>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Panel title="Needs attention" note="Sorted by time left to reply">
            {queue.length === 0 ? <Empty title="Nobody is waiting">New messages appear here, most urgent first.</Empty> : (
              <div className="overflow-x-auto">
                <table className="table">
                  <thead><tr><th>Customer</th><th className="hidden md:table-cell">Last message</th><th className="hidden sm:table-cell">Channel</th><th>Time waited</th><th className="hidden sm:table-cell">Owner</th></tr></thead>
                  <tbody>
                    {queue.map((r) => (
                      <tr key={r.id}>
                        <td className="whitespace-nowrap"><Link href={`/inbox?c=${r.id}`} className="font-medium hover:underline">{r.name}</Link></td>
                        <td className="hidden w-full max-w-0 truncate md:table-cell">{r.preview}</td>
                        <td className="hidden sm:table-cell">{CHANNEL_LABEL[r.channel]}</td>
                        <td className="whitespace-nowrap"><Tide since={r.waiting_since!} target={me.workspace.reply_targets[r.channel]} width="w-16" showTime /></td>
                        <td className="hidden whitespace-nowrap sm:table-cell">{owner(r.assigned_to).split(' ')[0]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
          <Panel title="Volume by hour" note="vs 7-day average">
            <div className="flex h-52 items-end gap-[3px]" role="img" aria-label="Conversations started in each of the last 16 hours compared with the seven day average">
              {data.hourly.map((h, i) => (
                <div key={i} className="relative flex h-full flex-1 flex-col items-center justify-end" title={`${h.hour}:00, ${h.count} conversations, ${h.usual.toFixed(1)} usual`}>
                  <span className="absolute w-full border-t-2 border-ink" style={{ bottom: `calc(${(h.usual / max) * 90}% + 16px)` }} />
                  <span className={`w-3/4 rounded-t-sm ${i === 15 ? 'bg-accent' : 'bg-night-text'}`} style={{ height: `${(h.count / max) * 90}%` }} />
                  <span className="num mt-1 h-3 text-[9px] leading-3 text-faint">{i % 3 === 0 ? h.hour : ''}</span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">Dark tick = 7-day average for that hour.</p>
          </Panel>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Panel title="By channel" note="New, 24h">
            {data.channels.map((c) => (
              <div key={c.channel} className="flex items-center gap-3 py-1">
                <span className="w-12">{CHANNEL_LABEL[c.channel]}</span>
                <span className="h-2 flex-1"><span className="block h-full rounded-sm bg-accent" style={{ width: `${(c.count / maxChannel) * 100}%` }} /></span>
                <span className="num w-6 text-right">{c.count}</span>
              </div>
            ))}
          </Panel>
          <Panel title="Why people wrote in" note="Top tags, 24h">
            {data.tags.length === 0 && <p className="text-muted">No tagged conversations yet.</p>}
            {data.tags.map((t) => <div key={t.name} className="flex justify-between border-b border-line py-1.5 last:border-0"><span>{t.name}</span><span className="num">{t.count}</span></div>)}
          </Panel>
          <Panel title="Team now" note="Open conversations">
            {data.team.map((m) => (
              <div key={m.id} className="flex items-center justify-between py-1.5">
                <span>{m.name}</span>
                <span className="flex items-center gap-2"><span className="num">{m.open}</span><Chip tone={m.open >= 6 ? 'warn' : 'good'}>{m.open >= 6 ? 'Busy' : 'Has room'}</Chip></span>
              </div>
            ))}
          </Panel>
        </div>
      </div>
    </>
  )
}
