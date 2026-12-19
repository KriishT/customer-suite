'use client'
import { useParams } from 'next/navigation'
import { useState } from 'react'
import { Button, Notice } from '@/components/ui'
import { api } from '@/lib/client'

export default function UnsubscribePage() {
  const { id } = useParams<{ id: string }>()
  const [msg, setMsg] = useState<{ text: string; error?: boolean; done?: boolean }>({ text: '' })
  // Asking for a click stops mail scanners from unsubscribing people by opening links
  async function confirm() {
    try { await api(`/api/unsubscribe/${encodeURIComponent(id)}`, 'POST'); setMsg({ text: 'You are unsubscribed.', done: true }) }
    catch (e) { setMsg({ text: (e as Error).message, error: true }) }
  }
  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-3 text-center">
        <h1 className="text-xl font-semibold">Stop these emails?</h1>
        {!msg.done && <Button variant="primary" onClick={confirm}>Unsubscribe</Button>}
        <Notice error={msg.error}>{msg.text}</Notice>
      </div>
    </div>
  )
}
