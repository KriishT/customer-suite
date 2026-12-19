'use client'
import { useEffect, useState } from 'react'
import { useMe } from '@/components/Shell'
import { Button, Chip, Field, Header, Notice, Panel, Skeleton } from '@/components/ui'
import { api, useApi } from '@/lib/client'
import type { Answer } from '@/lib/services/assistant'
import { CHANNEL_LABEL, CHANNELS, type AiConfig } from '@/lib/types'

export default function AssistantPage() {
  const { me } = useMe()
  const { data, error, reload } = useApi<AiConfig>('/api/assistant')
  const [form, setForm] = useState<AiConfig | null>(null)
  const [question, setQuestion] = useState('')
  const [asked, setAsked] = useState<{ q: string; a: Answer } | null>(null)
  const [msg, setMsg] = useState<{ text: string; error?: boolean }>({ text: '' })
  useEffect(() => { if (data) setForm(data) }, [data])
  if (!form) return <Skeleton error={error} onRetry={reload} />

  const settings = () => ({ business: form.business, policies: form.policies, tone: form.tone, rules: form.rules, channels: form.channels, handoff: form.handoff })
  async function save() {
    try { await api('/api/assistant', 'PUT', settings()); setMsg({ text: 'Saved.' }); reload() }
    catch (e) { setMsg({ text: (e as Error).message, error: true }) }
  }
  async function test(e: React.FormEvent) {
    e.preventDefault()
    if (!question.trim()) return
    try { setAsked({ q: question, a: await api<Answer>('/api/assistant', 'POST', { question, config: settings() }) }); setQuestion('') }
    catch (err) { setMsg({ text: (err as Error).message, error: true }) }
  }
  const ready = { chat: true, email: me.mode.email, sms: me.mode.sms, voice: me.mode.sms && !!me.workspace.phone_number }
  const rules = [['asks_human', 'The customer asks for a person'], ['money', 'A refund or charge dispute comes up'], ['missed_promise', 'An order is late or damaged']] as const

  return (
    <>
      <Header title="Assistant" sub="Answers from your policies. Hands off to a person when it can't.">
        <Button onClick={() => data && setForm(data)}>Discard</Button>
        <Button variant="primary" onClick={save}>Save changes</Button>
      </Header>
      <div className="space-y-4 p-4 md:p-6">
        <Notice error={msg.error}>{msg.text}</Notice>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_440px]">
          <div className="space-y-4">
            <Panel title="What it knows" note="Used in every reply">
              <div className="space-y-3">
                <Field label="Business description"><textarea className="input h-16" value={form.business} onChange={(e) => setForm({ ...form, business: e.target.value })} /></Field>
                <Field label="Policies and FAQs, one fact per line"><textarea className="input h-40" value={form.policies} onChange={(e) => setForm({ ...form, policies: e.target.value })} /></Field>
                <Field label="Tone"><input className="input" value={form.tone} onChange={(e) => setForm({ ...form, tone: e.target.value })} /></Field>
                <Field label="Rules: what it may do, must never do, and when to escalate (used with a model key)"><textarea className="input h-20" value={form.rules} onChange={(e) => setForm({ ...form, rules: e.target.value })} /></Field>
              </div>
            </Panel>
            <Panel title="Hand off to a person when" note="Anything not covered by your policies is always handed off">
              {rules.map(([key, label]) => (
                <label key={key} className="flex items-center justify-between py-1.5">
                  {label}
                  <input type="checkbox" className="size-4 accent-accent" checked={form.handoff[key]} onChange={(e) => setForm({ ...form, handoff: { ...form.handoff, [key]: e.target.checked } })} />
                </label>
              ))}
            </Panel>
          </div>
          <div className="space-y-4">
            <Panel title="Channels" note="Reply automatically">
              {CHANNELS.map((c) => (
                <label key={c} className="flex items-center justify-between py-1.5">
                  <span className="flex items-center gap-2">{CHANNEL_LABEL[c]} {!ready[c] && <Chip tone="warn">{me.mode.demo ? 'Simulated' : 'Not connected'}</Chip>}</span>
                  <input type="checkbox" className="size-4 accent-accent" checked={form.channels[c]} onChange={(e) => setForm({ ...form, channels: { ...form.channels, [c]: e.target.checked } })} />
                </label>
              ))}
            </Panel>
            <Panel title="Test it" note="Nothing is sent to customers">
              {asked && (
                <div className="mb-3 space-y-2" aria-live="polite">
                  <p className="inline-block rounded-lg bg-sunken px-3 py-2.5">{asked.q}</p>
                  <div className="rounded-lg bg-accent-soft px-3 py-2.5">
                    <p>{asked.a.reply}</p>
                    <p className={`mt-1 text-xs ${asked.a.handoff ? 'text-warn' : 'text-accent'}`}>{asked.a.handoff ? `Hands off: ${asked.a.handoff.toLowerCase()}` : `Based on: ${asked.a.source}`}</p>
                  </div>
                </div>
              )}
              <form onSubmit={test} className="flex gap-2">
                <input className="input" aria-label="Test question" placeholder="Type a customer question" value={question} onChange={(e) => setQuestion(e.target.value)} />
                <Button type="submit">Ask</Button>
              </form>
              {!me.mode.ai && <p className="mt-2 text-xs text-faint">No model key set, so answers quote the closest policy line.</p>}
            </Panel>
          </div>
        </div>
      </div>
    </>
  )
}
