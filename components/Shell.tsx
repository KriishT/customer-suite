'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { createContext, useContext, useState } from 'react'
import { ago, api, useApi } from '@/lib/client'
import type { Notification, Role, Workspace } from '@/lib/types'
import { Skeleton } from './ui'

export interface Me {
  user: { id: string; name: string; email: string; role: Role }
  workspace: Workspace
  workspaces: { id: string; name: string }[]
  members: { id: string; name: string; status: string }[]
  tags: string[]
  waiting: number
  notifications: Notification[]
  mode: { demo: boolean; email: boolean; sms: boolean; ai: boolean }
}

const MeContext = createContext<{ me: Me; reload: () => void } | null>(null)
export const useMe = () => useContext(MeContext)!

const NAV: { href: string; label: string; admin?: boolean }[] = [
  { href: '/', label: 'Overview' }, { href: '/inbox', label: 'Inbox' }, { href: '/contacts', label: 'Contacts' },
  { href: '/broadcasts', label: 'Broadcasts', admin: true }, { href: '/assistant', label: 'Assistant', admin: true },
  { href: '/analytics', label: 'Analytics' }, { href: '/billing', label: 'Billing', admin: true },
  { href: '/team', label: 'Team' }, { href: '/settings', label: 'Settings', admin: true },
]

export function Mark() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <rect width="22" height="22" rx="6" fill="#0b6e69" />
      <path d="M4 9c2.3-2 4.7-2 7 0s4.7 2 7 0M4 14c2.3-2 4.7-2 7 0s4.7 2 7 0" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  )
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  const { data: me, error, reload } = useApi<Me>('/api/me', 8000)
  const [menu, setMenu] = useState(false)
  const [bell, setBell] = useState(false)
  if (!me) return <Skeleton error={error} onRetry={reload} />
  const unread = me.notifications.filter((n) => !n.read).length
  const admin = me.user.role === 'admin'
  const blocked = !admin && NAV.some((n) => n.admin && n.href === path)

  async function switchTo(workspaceId: string) {
    await api('/api/me', 'PATCH', { workspaceId })
    window.location.assign('/')
  }
  async function toggleBell() {
    setBell(!bell)
    if (!bell && unread) { await api('/api/me', 'PATCH', { readNotifications: true }); setTimeout(reload, 4000) }
  }
  async function signOut() {
    await api('/api/auth/logout', 'POST')
    window.location.assign('/login')
  }

  return (
    <MeContext.Provider value={{ me, reload }}>
      <div className="flex h-dvh flex-col md:flex-row">
        <div className="flex items-center justify-between bg-night px-4 py-3 text-white md:hidden">
          <span className="flex items-center gap-2 font-semibold"><Mark /> Tideline</span>
          <button onClick={() => setMenu(!menu)} aria-expanded={menu} className="rounded border border-night-line px-3 py-1">Menu</button>
        </div>
        <nav aria-label="Main" className={`${menu ? 'flex' : 'hidden'} shrink-0 flex-col gap-1 overflow-y-auto bg-night p-3 text-night-text md:flex md:w-[216px]`}>
          <div className="hidden items-center justify-between px-2 py-2 md:flex">
            <span className="flex items-center gap-2 text-sm font-semibold text-white"><Mark /> Tideline</span>
            <button onClick={toggleBell} aria-label={`Notifications, ${unread} unread`} aria-expanded={bell} className="relative rounded p-1 hover:bg-night-line">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4" /></svg>
              {unread > 0 && <span className="absolute -right-0.5 -top-0.5 min-w-3.5 rounded-full bg-danger px-1 text-[9px] leading-[14px] text-white">{unread}</span>}
            </button>
          </div>
          {bell && (
            <div className="fixed left-2 top-14 z-30 max-h-[70vh] w-80 overflow-y-auto rounded-[10px] border border-line bg-surface p-2 text-ink shadow-xl md:left-[210px] md:top-3">
              {me.notifications.length === 0 && <p className="p-3 text-muted">No notifications yet.</p>}
              {me.notifications.map((n) => (
                <Link key={n.id} href={n.href} onClick={() => setBell(false)} className="block rounded-md p-2 hover:bg-sunken">
                  <span className={n.read ? 'text-muted' : 'font-medium'}>{n.text}</span>
                  <span className="block text-xs text-faint">{ago(n.created_at)} ago</span>
                </Link>
              ))}
            </div>
          )}
          {NAV.filter((n) => admin || !n.admin).map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setMenu(false)} aria-current={path === n.href ? 'page' : undefined}
              className={`flex justify-between rounded-md px-3 py-1.5 font-medium ${path === n.href ? 'bg-night-line text-white' : 'hover:text-white'}`}>
              {n.label}
              {n.href === '/inbox' && me.waiting > 0 && <span className="num">{me.waiting}</span>}
            </Link>
          ))}
          <div className="mt-auto space-y-2 border-t border-night-line pt-3">
            <label className="block px-1">
              <span className="sr-only">Workspace</span>
              <select value={me.workspace.id} onChange={(e) => switchTo(e.target.value)} className="w-full rounded-md border border-night-line bg-night px-2 py-1 font-semibold text-white">
                {me.workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </label>
            <p className="px-2 text-xs">{me.user.name}, {me.user.role}</p>
            <button onClick={signOut} className="px-2 text-xs underline hover:text-white">Sign out</button>
            {me.mode.demo && <p className="px-2 text-[11px]">Demo data. Nothing is really sent.</p>}
          </div>
        </nav>
        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">
          {blocked ? <p className="p-6 text-muted">Only admins can open this page.</p> : children}
        </main>
      </div>
    </MeContext.Provider>
  )
}
