'use client'
import { useEffect, useState } from 'react'
import { useMe } from '@/components/Shell'
import { Button, buttonClass, Chip, Field, Header, Modal, Notice, Panel } from '@/components/ui'
import { api } from '@/lib/client'
import { CHANNEL_LABEL, CHANNELS } from '@/lib/types'

export default function SettingsPage() {
  const { me, reload } = useMe()
  const ws = me.workspace
  const pick = () => ({ name: ws.name, support_email: ws.support_email, timezone: ws.timezone, greeting: ws.greeting, monthly_budget: Number(ws.monthly_budget), reply_targets: { ...ws.reply_targets } })
  const [f, setF] = useState(pick)
  const [origin, setOrigin] = useState('')
  const [areaCode, setAreaCode] = useState('716')
  const [buying, setBuying] = useState(false)
  const [msg, setMsg] = useState<{ text: string; error?: boolean }>({ text: '' })
  useEffect(() => setOrigin(window.location.origin), [])
  const snippet = `<script src="${origin}/widget.js"\n  data-workspace="${ws.id}"></script>`

  async function save() {
    try { await api('/api/settings', 'PUT', f); setMsg({ text: 'Saved.' }); reload() } catch (e) { setMsg({ text: (e as Error).message, error: true }) }
  }
  async function buy() {
    try {
      const r = await api<{ number: string; simulated: boolean }>('/api/settings/number', 'POST', { areaCode, confirm: true })
      setMsg({ text: r.simulated ? `Demo number ${r.number} assigned. It cannot take real calls.` : `${r.number} is ready.` }); reload()
    } catch (e) { setMsg({ text: (e as Error).message, error: true }) }
    setBuying(false)
  }

  return (
    <>
      <Header title="Settings" sub={`Workspace: ${ws.name}`}>
        <Button onClick={() => setF(pick())}>Discard</Button>
        <Button variant="primary" onClick={save}>Save changes</Button>
      </Header>
      <div className="space-y-4 p-4 md:p-6">
        <Notice error={msg.error}>{msg.text}</Notice>
        <div className="grid gap-4 xl:grid-cols-2">
          <div className="space-y-4">
            <Panel title="Workspace">
              <div className="space-y-3">
                <Field label="Name"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
                <Field label="Support email"><input className="input" type="email" value={f.support_email} onChange={(e) => setF({ ...f, support_email: e.target.value })} /></Field>
                <Field label="Time zone"><input className="input" value={f.timezone} onChange={(e) => setF({ ...f, timezone: e.target.value })} /></Field>
                <Field label="Monthly budget, USD"><input className="input" type="number" min={0} value={f.monthly_budget} onChange={(e) => setF({ ...f, monthly_budget: Number(e.target.value) })} /></Field>
              </div>
            </Panel>
            <Panel title="Reply targets, minutes" note="These drive the tide line">
              <div className="grid grid-cols-2 gap-3">
                {CHANNELS.map((c) => <Field key={c} label={CHANNEL_LABEL[c]}><input className="input" type="number" min={1} value={f.reply_targets[c]} onChange={(e) => setF({ ...f, reply_targets: { ...f.reply_targets, [c]: Number(e.target.value) } })} /></Field>)}
              </div>
            </Panel>
          </div>
          <div className="space-y-4">
            <Panel title="Chat widget" note="Paste before </body>">
              <pre className="overflow-x-auto rounded-lg bg-night p-3 font-mono text-xs text-night-text">{snippet}</pre>
              <div className="mt-2 flex gap-2">
                <Button onClick={() => navigator.clipboard.writeText(snippet).then(() => setMsg({ text: 'Snippet copied.' }))}>Copy snippet</Button>
                <a className="self-center text-accent underline" href={`/widget-demo.html?workspace=${encodeURIComponent(ws.id)}`} target="_blank" rel="noreferrer">Try it on a sample page</a>
              </div>
              <div className="mt-3"><Field label="Greeting"><input className="input" value={f.greeting} onChange={(e) => setF({ ...f, greeting: e.target.value })} /></Field></div>
            </Panel>
            <Panel title="Phone number" note="For SMS and the voice assistant">
              {ws.phone_number ? <p className="num">{ws.phone_number}</p> : (
                <div className="flex items-end gap-2">
                  <Field label="Area code"><input className="input !w-24" inputMode="numeric" maxLength={3} value={areaCode} onChange={(e) => setAreaCode(e.target.value)} /></Field>
                  <Button onClick={() => setBuying(true)}>Get a number</Button>
                </div>
              )}
            </Panel>
            <Panel title="Data export" note="CSV">
              <div className="flex gap-2">
                <a className={buttonClass()} href="/api/contacts?format=csv" download>Contacts</a>
                <a className={buttonClass()} href="/api/export" download>Conversations and messages</a>
              </div>
            </Panel>
            <Panel title="Connections" note="Keys live in environment variables">
              {([['Database', !me.mode.demo], ['Email sending', me.mode.email], ['SMS and voice', me.mode.sms], ['AI model', me.mode.ai]] as const).map(([n, ok]) => (
                <div key={n} className="flex justify-between py-1.5"><span>{n}</span><Chip tone={ok ? 'good' : 'warn'}>{ok ? 'Connected' : me.mode.demo ? 'Simulated' : 'Not set up'}</Chip></div>
              ))}
            </Panel>
          </div>
        </div>
      </div>
      {buying && (
        <Modal title="Get a phone number?" onClose={() => setBuying(false)}>
          <p className="text-muted">{me.mode.demo ? 'Demo mode: nothing is bought.' : 'This buys a number on your Twilio account and Twilio will charge you for it every month.'}</p>
          <div className="mt-4 flex justify-end gap-2"><Button onClick={() => setBuying(false)}>Cancel</Button><Button variant="primary" onClick={buy}>{me.mode.demo ? 'Assign demo number' : 'Buy number'}</Button></div>
        </Modal>
      )}
    </>
  )
}
