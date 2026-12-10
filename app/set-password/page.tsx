'use client'
import { createBrowserClient } from '@supabase/ssr'
import { useEffect, useState } from 'react'
import { Button, Field, Notice } from '@/components/ui'
import { api } from '@/lib/client'

export default function SetPasswordPage() {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    // Invite emails put the session in the URL fragment; turn it into cookies, then remove it from the address bar
    const hash = new URLSearchParams(window.location.hash.slice(1))
    const access_token = hash.get('access_token')
    const refresh_token = hash.get('refresh_token')
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (!access_token || !refresh_token || !url) { setReady(true); return }
    createBrowserClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!).auth.setSession({ access_token, refresh_token }).then(({ error }) => {
      window.history.replaceState(null, '', window.location.pathname)
      if (error) setError('This link has expired. Ask for a new one.')
      setReady(true)
    })
  }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (password !== confirm) return setError('The passwords do not match')
    try { await api('/api/auth/password', 'POST', { password }); window.location.assign('/') }
    catch (err) { setError((err as Error).message) }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-[340px] space-y-3.5">
        <h1 className="text-xl font-semibold">Set your password</h1>
        <Field label="New password, at least 8 characters"><input className="input" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <Field label="Type it again"><input className="input" type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field>
        <Notice error>{error}</Notice>
        <Button type="submit" variant="primary" className="w-full" disabled={!ready}>Save password</Button>
      </form>
    </div>
  )
}
