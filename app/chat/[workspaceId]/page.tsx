'use client'
import { useParams } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Button, Notice } from '@/components/ui'

interface Chat { token: string; hasEmail: boolean; needsHuman: boolean; messages: { id: string; mine: boolean; author: string | null; body: string }[] }
interface Info { name: string; greeting: string; target: number }

async function call(url: string, init?: RequestInit) {
  const res = await fetch(url, init)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.error ?? 'Could not connect'), { status: res.status })
  return data
}

export default function ChatWidgetPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>()
  const key = `tideline-chat:${workspaceId}`
  const [info, setInfo] = useState<Info | null>(null)
  const [chat, setChat] = useState<Chat | null>(null)
  const [text, setText] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null)

  const stored = () => { try { return localStorage.getItem(key) } catch { return null } }
  const remember = (t: string | null) => { try { if (t) localStorage.setItem(key, t); else localStorage.removeItem(key) } catch {} }

  const refresh = useCallback(async (token: string) => {
    try { setChat(await call('/api/chat', { headers: { 'x-chat-token': token } })) }
    catch (e) { if ((e as { status?: number }).status === 404) { remember(null); setChat(null) } }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    call(`/api/chat?workspace=${encodeURIComponent(workspaceId)}`).then(setInfo).catch((e) => setError(e.message))
    const t = stored()
    if (t) refresh(t)
  }, [workspaceId, refresh]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!chat?.token) return
    const t = setInterval(() => refresh(chat.token), 4000)
    return () => clearInterval(t)
  }, [chat?.token, refresh])
  useEffect(() => { end.current?.scrollIntoView() }, [chat?.messages.length])

  async function post(payload: object) {
    setBusy(true); setError('')
    try {
      const next: Chat = await call('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ workspace: workspaceId, token: chat?.token, ...payload }) })
      setChat(next); remember(next.token); setText('')
    } catch (e) { setError((e as Error).message) }
    setBusy(false)
  }

  return (
    <div className="flex h-dvh flex-col bg-paper">
      <header className="bg-night p-4">
        <h1 className="text-sm font-semibold text-white">{info?.name ?? 'Support'}</h1>
        {info && <p className="text-xs text-night-text">We aim to reply within {info.target} minutes</p>}
      </header>
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4" aria-live="polite">
        {info && <p className="mr-10 rounded-[10px] border border-line bg-surface px-3 py-2">{info.greeting}</p>}
        {chat?.messages.map((m) => (
          <div key={m.id} className={`flex flex-col ${m.mine ? 'items-end' : 'items-start'}`}>
            {m.author && <span className="text-[11px] text-faint">{m.author}</span>}
            <p className={`max-w-[85%] whitespace-pre-wrap break-words rounded-[10px] px-3 py-2 ${m.mine ? 'bg-accent-soft' : 'border border-line bg-surface'}`}>{m.body}</p>
          </div>
        ))}
        {chat && !chat.hasEmail && (
          <form onSubmit={(e) => { e.preventDefault(); post({ email }) }} className="space-y-2 rounded-[10px] border border-line bg-surface p-3">
            <label htmlFor="email" className="block font-medium">Where can we reach you if you leave?</label>
            <input id="email" className="input" type="email" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Button type="submit" variant="primary" disabled={busy}>Save email</Button>
          </form>
        )}
        <div ref={end} />
      </div>
      <div className="border-t border-line bg-surface p-3">
        <Notice error>{error}</Notice>
        <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) post({ text }) }} className="mt-1 flex gap-2">
          <input className="input" aria-label="Message" placeholder="Write a message" maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
          <Button type="submit" variant="primary" disabled={busy || !text.trim()}>Send</Button>
        </form>
      </div>
    </div>
  )
}
