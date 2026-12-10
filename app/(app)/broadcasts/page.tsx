'use client'
import { useState } from 'react'
import { useMe } from '@/components/Shell'
import { Button, Chip, Empty, Field, Header, Modal, Notice, Panel, Skeleton, Toggle } from '@/components/ui'
import { api, date, money, useApi } from '@/lib/client'

interface Data {
  audience: { count: number; excluded: number; cost: number; batches: number }
  broadcasts: { id: string; subject: string; status: string; created_at: string; total: number; delivered: number; opened: number; failed: number }[]
}

export default function BroadcastsPage() {
  const { me } = useMe()
  const [tags, setTags] = useState<string[]>(['Newsletter'])
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('Hi {{first_name}},\n\n')
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ text: string; error?: boolean }>({ text: '' })
  const query = tags.map((t) => `tag=${encodeURIComponent(t)}`).join('&')
  const { data, error, loading, reload } = useApi<Data>(`/api/broadcasts?${query}`)
  if (!data) return <Skeleton error={error} onRetry={reload} />
  const ready = subject.trim() && body.trim() && data.audience.count > 0 && !loading

  async function run(payload: object, success: (r: { delivery?: string; recipients?: number }) => string) {
    setBusy(true); setMsg({ text: '' })
    try { setMsg({ text: success(await api('/api/broadcasts', 'POST', payload)) }); await reload() }
    catch (e) { setMsg({ text: (e as Error).message, error: true }); await reload() }
    setBusy(false); setConfirm(false)
  }
  const send = () => run({ action: 'send', subject, body, tags, expected: data.audience.count }, (r) => {
    setSubject(''); setBody('Hi {{first_name}},\n\n')
    return `${me.mode.email ? 'Sent' : 'Simulated sending'} to ${r.recipients} people.`
  })

  return (
    <>
      <Header title="New broadcast" sub="Nothing is sent until you confirm.">
        <Button disabled={busy || !subject.trim() || !body.trim()} onClick={() => run({ action: 'test', subject, body }, (r) => (r.delivery === 'sent' ? `Test sent to ${me.user.email}.` : 'Demo mode: the test was simulated.'))}>Send test to me</Button>
        <Button variant="primary" disabled={busy || !ready} onClick={() => setConfirm(true)}>Review and send</Button>
      </Header>
      <div className="space-y-4 p-4 md:p-6">
        <Notice error={msg.error}>{msg.text}</Notice>
        <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
          <Panel title="1. Audience">
            <p className="label">Include people tagged (any of)</p>
            <div className="flex flex-wrap gap-1.5">
              {me.tags.map((t) => <Toggle key={t} on={tags.includes(t)} onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}>{t}</Toggle>)}
            </div>
            {!tags.length && <p className="mt-2 text-xs text-warn">No tag selected: this goes to everyone.</p>}
            <div className="mt-4 border-t border-line pt-3">
              <p className="font-mono text-[28px] font-medium" aria-live="polite">{loading ? '…' : data.audience.count.toLocaleString()}</p>
              <p className="text-xs text-muted">recipients. {data.audience.excluded} left out: no email, duplicate or unsubscribed.</p>
            </div>
            <dl className="mt-3 space-y-1 border-t border-line pt-3 text-xs">
              <div className="flex justify-between"><dt>Estimated cost</dt><dd className="num">{money(data.audience.cost)}</dd></div>
              <div className="flex justify-between"><dt>Batches of 100</dt><dd className="num">{data.audience.batches}</dd></div>
            </dl>
          </Panel>
          <Panel title="2. Message">
            <div className="space-y-3">
              <Field label="Subject"><input className="input" maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Holiday shipping cut-off is Friday" /></Field>
              <Field label="Body. {{first_name}} is replaced for each person; an unsubscribe link is added."><textarea className="input h-64" value={body} onChange={(e) => setBody(e.target.value)} /></Field>
            </div>
          </Panel>
        </div>
        <Panel title="Recent broadcasts" note="Opens come from a tracking pixel, so read them as approximate">
          {data.broadcasts.length === 0 ? <Empty title="Nothing sent yet" /> : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>Subject</th><th>Date</th><th>Recipients</th><th>Delivered</th><th>Opened</th><th>Failed</th><th>Status</th></tr></thead>
                <tbody>
                  {data.broadcasts.map((b) => (
                    <tr key={b.id}>
                      <td>{b.subject}</td><td className="num whitespace-nowrap">{date(b.created_at)}</td><td className="num">{b.total}</td><td className="num">{b.delivered}</td>
                      <td className="num">{b.delivered ? `${Math.round((b.opened / b.delivered) * 100)}%` : '—'}</td><td className="num">{b.failed}</td>
                      <td className="whitespace-nowrap">
                        {b.failed ? <Button disabled={busy} onClick={() => run({ action: 'retry', id: b.id }, () => 'Retried the failed emails.')}>Retry failed</Button> : <Chip tone={b.status === 'sending' ? 'warn' : 'good'}>{b.status}</Chip>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
      {confirm && (
        <Modal title={`Send to ${data.audience.count.toLocaleString()} people?`} onClose={() => setConfirm(false)}>
          <p className="text-muted">“{subject}”</p>
          <p className="mt-2 text-xs text-muted">This cannot be undone. Estimated cost {money(data.audience.cost)}.{!me.mode.email && ' Demo mode: no real email is sent.'}</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button onClick={() => setConfirm(false)}>Keep editing</Button>
            <Button variant="primary" disabled={busy} onClick={send}>{busy ? 'Sending…' : `Send ${data.audience.count.toLocaleString()} emails`}</Button>
          </div>
        </Modal>
      )}
    </>
  )
}
