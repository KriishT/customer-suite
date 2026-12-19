'use client'
import { useCallback, useEffect, useRef, useState } from 'react'

export async function api<T = Record<string, unknown>>(url: string, method = 'GET', payload?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: payload ? { 'content-type': 'application/json' } : undefined,
    body: payload ? JSON.stringify(payload) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (res.status === 401 && !url.startsWith('/api/auth')) window.location.assign('/login')
  if (!res.ok) throw new Error(data?.error ?? 'Request failed. Check your connection and try again.')
  return data as T
}

/** Fetch JSON, refetch on demand or on an interval. */
export function useApi<T>(url: string | null, every?: number) {
  const [state, setState] = useState<{ url: string | null; data?: T; error?: string }>({ url })
  const latest = useRef(url)
  const reload = useCallback(async () => {
    if (!url) return
    try {
      const data = await api<T>(url)
      if (latest.current === url) setState({ url, data })
    } catch (e) {
      if (latest.current === url) setState((s) => ({ url, data: s.url === url ? s.data : undefined, error: (e as Error).message }))
    }
  }, [url])
  useEffect(() => {
    latest.current = url
    reload()
    if (!every) return
    const t = setInterval(reload, every)
    return () => clearInterval(t)
  }, [url, every, reload])
  // While a new URL loads, keep showing the previous result rather than flashing empty
  return { data: state.data, error: state.error, loading: state.url !== url || (!state.data && !state.error), reload }
}

export function ago(iso: string, now = Date.now()) {
  const m = Math.max(0, Math.floor((now - Date.parse(iso)) / 60000))
  if (m < 1) return 'now'
  if (m < 60) return `${m}m`
  if (m < 1440) return `${Math.floor(m / 60)}h ${m % 60}m`
  return `${Math.floor(m / 1440)}d`
}
export const duration = (seconds: number | null | undefined) => {
  if (seconds == null) return '—'
  if (seconds < 60) return `${Math.round(seconds)}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${String(Math.round(seconds % 60)).padStart(2, '0')}s`
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`
}
export const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
// A bare YYYY-MM-DD is a calendar day, so format it in UTC to stop it slipping back a day
export const date = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(iso.length === 10 && { timeZone: 'UTC' }) })
