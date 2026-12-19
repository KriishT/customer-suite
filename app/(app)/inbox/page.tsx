'use client'
import { useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'
import type { Row } from '../page'
import { useMe } from '@/components/Shell'
import { Button, Chip, Empty, Notice, Skeleton, Tide, Toggle } from '@/components/ui'
import { ago, api, date, useApi } from '@/lib/client'
import { CHANNEL_LABEL, type Contact, type Conversation, type Message } from '@/lib/types'

interface Detail { conversation: Conversation; contact: Contact; messages: Message[]; history: { id: string; title: string; status: string; created_at: string }[] }
type View = 'waiting' | 'mine' | 'unassigned' | 'all' | 'resolved'

function Inbox() {
  const { me, reload: reloadMe } = useMe()
  const params = useSearchParams()
  const [view, setView] = useState<View>('waiting')
  const [search, setSearch] = useState('')
  const [picked, setPicked] = useState<string | null>(params.get('c'))
  const { data: rows, error, reload } = useApi<Row[]>('/api/conversations', 5000)
  useEffect(() => { if (params.get('c')) setPicked(params.get('c')) }, [params])

  if (!rows) return <Skeleton error={error} onRetry={reload} />
  const tests: Record<View, (r: Row) => boolean> = {
    waiting: (r) => r.status !== 'resolved' && !!r.waiting_since,
    mine: (r) => r.status !== 'resolved' && r.assigned_to === me.user.id,
    unassigned: (r) => r.status !== 'resolved' && !r.assigned_to,
    all: (r) => r.status !== 'resolved',
    resolved: (r) => r.status === 'resolved',
  }
  const labels: Record<View, string> = { waiting: 'Needs reply', mine: 'Mine', unassigned: 'Unassigned', all: 'All open', resolved: 'Resolved' }
  const q = search.toLowerCase()
  const shown = rows.filter((r) => (q ? `${r.name} ${r.email} ${r.preview} ${r.tags.join(' ')}`.toLowerCase().includes(q) : tests[view](r)))
  // Keep the open conversation open even after it leaves the current filter
  const selected = picked ?? shown[0]?.id ?? null
  const changed = () => { reload(); reloadMe() }

  return (
    <div className="flex min-h-0 flex-1">
      <section aria-label="Conversations" className={`${picked ? 'hidden md:flex' : 'flex'} w-full shrink-0 flex-col border-r border-line bg-surface md:w-80`}>
        <div className="space-y-2.5 border-b border-line p-4">
          <h1 className="text-xl font-semibold">Inbox</h1>
          <input className="input !bg-sunken" placeholder="Search name, email, tag or message" aria-label="Search conversations" value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(labels) as View[]).map((v) => (
              <Toggle key={v} on={view === v && !q} onClick={() => { setView(v); setSearch(''); setPicked(null) }}>
                {labels[v]}{v !== 'all' && v !== 'resolved' ? ` ${rows.filter(tests[v]).length}` : ''}
              </Toggle>
            ))}
          </div>
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {shown.length === 0 && <Empty title={q ? 'No matches' : view === 'waiting' ? 'Nobody is waiting' : 'Nothing here'}>{!q && view === 'waiting' && 'New messages appear here, most urgent first.'}</Empty>}
          {shown.map((r) => (
            <li key={r.id}>
              <button onClick={() => setPicked(r.id)} aria-current={selected === r.id} className={`block w-full border-b border-line px-4 py-3 text-left ${selected === r.id ? 'bg-accent-soft' : 'hover:bg-paper'}`}>
                <span className="flex justify-between gap-2">
                  <span className="truncate font-medium">{r.name}</span>
                  <span className="num shrink-0 text-muted">{ago(r.waiting_since ?? r.last_message_at)}</span>
                </span>
                <span className="block truncate text-xs text-muted">{r.preview}</span>
                <span className="mt-1.5 flex flex-wrap items-center gap-2">
                  <Chip>{CHANNEL_LABEL[r.channel]}</Chip>
                  {r.tags.slice(0, 2).map((t) => <Chip key={t}>{t}</Chip>)}
                  {r.needs_human && <Chip tone="warn">Needs a person</Chip>}
                  {r.waiting_since && <Tide since={r.waiting_since} target={me.workspace.reply_targets[r.channel]} />}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      {selected ? <Thread key={selected} id={selected} onBack={() => setPicked(null)} onChange={changed} visible={!!picked} />
        : <div className="hidden flex-1 md:block"><Empty title="No conversation selected" /></div>}
    </div>
  )
}

function Thread({ id, onBack, onChange, visible }: { id: string; onBack: () => void; onChange: () => void; visible: boolean }) {
  const { me, reload: reloadMe } = useMe()
  const { data, error, reload } = useApi<Detail>(`/api/conversations/${id}`, 4000)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [suggestion, setSuggestion] = useState<{ reply: string | null; source: string | null } | null>(null)
  const [newTag, setNewTag] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const count = data?.messages.length
  const last = data?.messages[data.messages.length - 1]

  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [count])
  useEffect(() => {
    setSuggestion(null)
    if (last?.sender === 'customer' || data?.conversation.needs_human)
      api<{ reply: string | null; source: string | null }>(`/api/conversations/${id}/suggest`).then(setSuggestion).catch(() => {})
    // Only ask again when a new message arrives
  }, [id, last?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!data) return <div className="flex-1"><Skeleton error={error} onRetry={reload} /></div>
  const { conversation: c, contact, messages } = data
  const target = me.workspace.reply_targets[c.channel]

  async function act(fn: () => Promise<unknown>) {
    setBusy(true); setProblem('')
    try { await fn(); await reload(); onChange() } catch (e) { setProblem((e as Error).message) }
    setBusy(false)
  }
  const patch = (body: object) => act(() => api(`/api/conversations/${id}`, 'PATCH', body))
  const send = (note: boolean) => act(async () => {
    const r = await api<{ delivery: string }>(`/api/conversations/${id}/messages`, 'POST', { text, note })
    if (r.delivery === 'failed') setProblem('That reply was not delivered. Use Retry on the message.')
    setText('')
  })
  const addTag = (e: React.FormEvent) => {
    e.preventDefault()
    const t = newTag.trim()
    if (t && !c.tags.includes(t)) patch({ tags: [...c.tags, t] }).then(reloadMe)
    setNewTag('')
  }

  return (
    <div className={`${visible ? 'flex' : 'hidden md:flex'} min-w-0 flex-1`}>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-3">
          <div className="min-w-0">
            <button onClick={onBack} className="mb-1 text-xs text-accent md:hidden">Back to list</button>
            <h2 className="truncate text-xl font-semibold">{contact.full_name}</h2>
            <p className="truncate text-xs text-muted">{CHANNEL_LABEL[c.channel]}{c.subject ? `. ${c.subject}` : ''}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Assign to" className="input !w-auto !py-1.5" value={c.assigned_to ?? ''} disabled={busy} onChange={(e) => patch({ assigned_to: e.target.value || null })}>
              <option value="">Unassigned</option>
              {me.members.filter((m) => m.status === 'active').map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
            <select aria-label="Add tag" className="input !w-auto !py-1.5" value="" disabled={busy} onChange={(e) => e.target.value && patch({ tags: [...c.tags, e.target.value] })}>
              <option value="">Add tag</option>
              {me.tags.filter((t) => !c.tags.includes(t)).map((t) => <option key={t}>{t}</option>)}
            </select>
            {c.status !== 'resolved' ? (
              <>
                <Button disabled={busy} onClick={() => patch({ status: c.status === 'pending' ? 'open' : 'pending' })}>{c.status === 'pending' ? 'Reopen' : 'Set pending'}</Button>
                <Button variant="primary" disabled={busy} onClick={() => patch({ status: 'resolved' })}>Resolve</Button>
              </>
            ) : <Button disabled={busy} onClick={() => patch({ status: 'open' })}>Reopen</Button>}
          </div>
        </header>

        <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto p-5">
          {messages.map((m) => {
            const mine = m.sender !== 'customer'
            return (
              <div key={m.id} className={`flex flex-col gap-1 ${mine ? 'items-end' : 'items-start'}`}>
                <span className="text-xs text-faint">
                  {m.sender === 'customer' ? contact.full_name : m.author}{m.sender === 'note' ? ' · internal note' : ''} · {ago(m.created_at)} ago
                </span>
                <div className={`max-w-[85%] whitespace-pre-wrap break-words rounded-[10px] px-3.5 py-2.5 ${m.sender === 'customer' ? 'border border-line bg-surface' : m.sender === 'note' ? 'bg-warn-soft' : 'bg-accent-soft'}`}>{m.body}</div>
                {m.delivery === 'failed' && (
                  <span className="text-xs text-danger">Not delivered. <button className="underline" onClick={() => act(() => api(`/api/conversations/${id}/messages`, 'POST', { retry: m.id }))}>Retry</button></span>
                )}
              </div>
            )
          })}
          {c.needs_human && <p className="text-center text-[11px] font-medium text-warn">Handed to a person: {c.needs_human.toLowerCase()}</p>}
          <div ref={end} />
        </div>

        <div className="space-y-2.5 border-t border-line bg-surface p-4">
          {suggestion?.reply && !text && (
            <div className="rounded-lg bg-accent-soft p-3">
              <p className="text-[11px] font-medium text-accent">Suggested reply{suggestion.source ? ` · from: ${suggestion.source}` : ''}</p>
              <p className="mt-1">{suggestion.reply}</p>
              <button className="mt-1 text-xs font-medium text-accent underline" onClick={() => setText(suggestion.reply!)}>Use and edit</button>
            </div>
          )}
          <Notice error>{problem}</Notice>
          <textarea className="input h-20 resize-y" aria-label="Reply" placeholder="Write a reply. Ctrl or ⌘ + Enter sends." value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && text.trim() && !busy) send(false) }} />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted">{c.channel === 'voice' ? 'Replying by text message' : `Replying by ${CHANNEL_LABEL[c.channel].toLowerCase()}`}</span>
            <div className="flex gap-2">
              <Button disabled={busy || !text.trim()} onClick={() => send(true)}>Internal note</Button>
              <Button variant="primary" disabled={busy || !text.trim()} onClick={() => send(false)}>Send reply</Button>
            </div>
          </div>
        </div>
      </div>

      <aside className="hidden w-64 shrink-0 space-y-4 overflow-y-auto border-l border-line bg-surface p-4 xl:block">
        <Facts title="Customer" rows={[['Email', contact.email ?? '—'], ['Phone', contact.phone ?? '—'], ['Customer since', date(contact.created_at)], ['Contact tags', contact.tags.join(', ') || '—']]} />
        <Facts title="This conversation" rows={[['Status', c.status], ['Reply target', `${target}m`], ['Waiting', c.waiting_since ? ago(c.waiting_since) : 'No']]} />
        <div>
          <h3 className="mb-2 text-sm font-semibold">Tags</h3>
          <div className="flex flex-wrap gap-1.5">
            {c.tags.map((t) => <button key={t} onClick={() => patch({ tags: c.tags.filter((x) => x !== t) })} aria-label={`Remove tag ${t}`}><Chip>{t} ×</Chip></button>)}
          </div>
          <form onSubmit={addTag} className="mt-2"><input className="input" placeholder="New tag, then Enter" aria-label="New tag" maxLength={30} value={newTag} onChange={(e) => setNewTag(e.target.value)} /></form>
        </div>
        {data.history.length > 0 && <Facts title="Recent history" rows={data.history.map((h) => [h.title, `${h.status}, ${date(h.created_at)}`])} />}
      </aside>
    </div>
  )
}

function Facts({ title, rows }: { title: string; rows: string[][] }) {
  return (
    <div className="border-b border-line pb-4 last:border-0">
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      <dl className="space-y-1.5 text-xs">
        {rows.map(([k, v], i) => <div key={i} className="flex justify-between gap-3"><dt className="text-faint">{k}</dt><dd className="min-w-0 break-words text-right">{v}</dd></div>)}
      </dl>
    </div>
  )
}

export default function InboxPage() {
  return <Suspense fallback={<Skeleton />}><Inbox /></Suspense>
}
