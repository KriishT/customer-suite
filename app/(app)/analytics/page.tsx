'use client'
import { useState } from 'react'
import { Button, buttonClass, Header, Metric, Panel, Skeleton } from '@/components/ui'
import { date, duration, useApi } from '@/lib/client'
import type { analytics, Range } from '@/lib/services/analytics'
import { CHANNEL_LABEL } from '@/lib/types'

type Data = Awaited<ReturnType<typeof analytics>>

export default function AnalyticsPage() {
  const [range, setRange] = useState<Range>('30d')
  const { data, error, reload } = useApi<Data>(`/api/analytics?range=${range}`)
  if (!data) return <Skeleton error={error} onRetry={reload} />
  const change = (now: number | null, before: number | null) => (now != null && before ? `${now >= before ? '+' : ''}${Math.round(((now - before) / before) * 100)}% on the period before` : undefined)

  return (
    <>
      <Header title="Analytics" sub={`${date(data.from)} to ${date(data.to)}`}>
        {([['7d', '7 days'], ['30d', '30 days'], ['month', 'This month']] as const).map(([k, l]) => <Button key={k} variant={range === k ? 'primary' : 'secondary'} aria-pressed={range === k} onClick={() => setRange(k)}>{l}</Button>)}
        <a className={buttonClass()} href={`/api/analytics?range=${range}&format=csv`} download>Export</a>
      </Header>
      <div className="space-y-4 p-4 md:p-6">
        <div className="grid gap-3 sm:grid-cols-3">
          <Metric label="Conversations" value={data.current.conversations.toLocaleString()} note={change(data.current.conversations, data.previous.conversations)} />
          <Metric label="Median first reply" value={duration(data.current.medianReply == null ? null : data.current.medianReply * 60)} note={change(data.current.medianReply, data.previous.medianReply)} />
          <Metric label="Handled by assistant" value={`${Math.round(data.current.aiShare * 100)}%`} />
        </div>
        <Panel title="First reply time, median minutes" note={`Dashed line: ${data.target}m target`}>
          <Trend points={data.trend} target={data.target} />
        </Panel>
        <div className="grid gap-4 xl:grid-cols-2">
          <Panel title="When people write in" note="Conversations by weekday and hour">
            <Heat heat={data.heat} />
          </Panel>
          <Panel title="By channel">
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>Channel</th><th>Conversations</th><th>First reply</th><th>Assistant</th><th>Resolved</th></tr></thead>
                <tbody>
                  {data.channels.map((c) => (
                    <tr key={c.channel}>
                      <td>{CHANNEL_LABEL[c.channel]}</td><td className="num">{c.conversations}</td>
                      <td className="num">{duration(c.medianReply == null ? null : c.medianReply * 60)}</td>
                      <td className="num">{Math.round(c.aiShare * 100)}%</td><td className="num">{c.resolved}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      </div>
    </>
  )
}

function Trend({ points, target }: { points: Data['trend']; target: number }) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 1000, H = 180
  const max = Math.max(target * 1.4, ...points.map((p) => p.medianReply ?? 0))
  const x = (i: number) => 30 + (i * (W - 40)) / Math.max(1, points.length - 1)
  const y = (v: number) => H - 14 - (v / max) * (H - 28)
  const known = points.map((p, i) => ({ ...p, i })).filter((p) => p.medianReply != null)
  const path = known.map((p, n) => `${n ? 'L' : 'M'}${x(p.i)} ${y(p.medianReply!)}`).join(' ')
  const at = hover != null ? points[hover] : null
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Median first reply time per day"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect()
          const px = ((e.clientX - box.left) / box.width) * W
          setHover(Math.max(0, Math.min(points.length - 1, Math.round(((px - 30) / (W - 40)) * (points.length - 1)))))
        }}>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <path d={`M30 ${y(max * f)}H${W - 10}`} className="stroke-line" />
            <text x="0" y={y(max * f) + 4} className="fill-faint font-mono text-[11px]">{Math.round(max * f)}</text>
          </g>
        ))}
        <path d={`M30 ${y(target)}H${W - 10}`} className="stroke-danger" strokeDasharray="4 4" />
        <path d={path} fill="none" className="stroke-accent" strokeWidth="2" />
        {known.map((p) => <circle key={p.i} cx={x(p.i)} cy={y(p.medianReply!)} r={hover === p.i ? 5 : 2} className="fill-accent" />)}
        {hover != null && <path d={`M${x(hover)} 10V${H - 14}`} className="stroke-faint" />}
      </svg>
      <p className="num mt-1 h-4 text-muted">{at ? `${date(at.day)}: ${at.medianReply == null ? 'no replies' : `${at.medianReply.toFixed(1)}m`}, ${at.conversations} conversations` : ''}</p>
    </>
  )
}

function Heat({ heat }: { heat: number[][] }) {
  const hours = Array.from({ length: 14 }, (_, i) => i + 7)
  const max = Math.max(1, ...heat.flat())
  return (
    <div className="space-y-[3px]">
      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => (
        <div key={d} className="flex items-center gap-[3px]">
          <span className="num w-8 text-faint">{d}</span>
          {hours.map((h) => <span key={h} title={`${d} ${h}:00, ${heat[i][h]}`} className="h-5 flex-1 rounded-sm bg-accent" style={{ opacity: 0.07 + (heat[i][h] / max) * 0.93 }} />)}
        </div>
      ))}
      <div className="flex gap-[3px]"><span className="w-8" />{hours.map((h) => <span key={h} className="num flex-1 text-[10px] text-faint">{h}</span>)}</div>
    </div>
  )
}
