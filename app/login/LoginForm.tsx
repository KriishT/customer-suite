'use client'
import { useState } from 'react'
import { Mark } from '@/components/Shell'
import { Button, Field, Notice } from '@/components/ui'
import { api } from '@/lib/client'

export function LoginForm({ demo }: { demo: boolean }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState<{ text: string; error?: boolean }>({ text: '' })
  const [busy, setBusy] = useState(false)

  async function signIn(payload: object) {
    setBusy(true); setMsg({ text: '' })
    try { await api('/api/auth/login', 'POST', payload); window.location.assign('/') }
    catch (e) { setMsg({ text: (e as Error).message, error: true }); setBusy(false) }
  }
  async function reset() {
    try { setMsg({ text: (await api<{ message: string }>('/api/auth/reset', 'POST', { email })).message }) }
    catch (e) { setMsg({ text: (e as Error).message, error: true }) }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[43%_1fr]">
      <div className="hidden flex-col justify-between bg-night p-14 lg:flex">
        <span className="flex items-center gap-2 text-xl font-semibold text-white"><Mark /> Tideline</span>
        <div className="max-w-md">
          <p className="text-[28px] font-semibold leading-[34px] text-white">Know who has been waiting, and for how long.</p>
          <p className="mt-4 text-night-text">Chat, email, SMS and calls in one queue, ordered by time left to reply.</p>
          <div className="mt-8 space-y-3" aria-hidden="true">
            {[['Priya Raman', 100, 'bg-danger'], ['Devon Park', 70, 'bg-warn'], ['Hana Sato', 20, 'bg-accent']].map(([n, w, c]) => (
              <div key={n} className="flex items-center gap-3 text-xs text-night-text">
                <span className="w-24">{n}</span>
                <span className="h-1 w-64 bg-night-line"><span className={`block h-full ${c}`} style={{ width: `${w}%` }} /></span>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-night-text">Sample names. No real customers.</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-[340px] space-y-3.5">
          <h1 className="text-xl font-semibold">Sign in</h1>
          {demo ? (
            <>
              <p className="text-muted">This copy runs on sample data. Pick a role to look around.</p>
              <Button variant="primary" className="w-full" disabled={busy} onClick={() => signIn({ demoRole: 'admin' })}>Explore as admin</Button>
              <Button className="w-full" disabled={busy} onClick={() => signIn({ demoRole: 'member' })}>Explore as team member</Button>
            </>
          ) : (
            <form className="space-y-3.5" onSubmit={(e) => { e.preventDefault(); signIn({ email, password }) }}>
              <Field label="Email"><input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
              <Field label="Password"><input className="input" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
              <Button type="submit" variant="primary" className="w-full" disabled={busy}>Sign in</Button>
              <button type="button" className="text-xs text-accent underline" onClick={reset}>Forgot your password? Enter your email, then click here.</button>
            </form>
          )}
          <Notice error={msg.error}>{msg.text}</Notice>
        </div>
      </div>
    </div>
  )
}
