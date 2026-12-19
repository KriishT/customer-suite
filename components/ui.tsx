'use client'
import { useEffect, useRef } from 'react'
import { ago } from '@/lib/client'

type Tone = 'neutral' | 'accent' | 'warn' | 'danger' | 'good'
const TONES: Record<Tone, string> = {
  neutral: 'bg-sunken text-muted', accent: 'bg-accent-soft text-accent', warn: 'bg-warn-soft text-warn',
  danger: 'bg-danger-soft text-danger', good: 'bg-good-soft text-good',
}

export function Chip({ tone = 'neutral', children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${TONES[tone]}`}>{children}</span>
}

export function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`rounded px-2 py-1 text-[11px] font-medium whitespace-nowrap ${on ? 'bg-accent-soft text-accent' : 'bg-sunken text-muted hover:text-ink'}`}>
      {children}
    </button>
  )
}

const VARIANTS = {
  primary: 'bg-accent text-white border-accent hover:brightness-110',
  secondary: 'bg-surface border-line hover:bg-sunken',
  danger: 'bg-surface border-line text-danger hover:bg-danger-soft',
}
export const buttonClass = (variant: keyof typeof VARIANTS = 'secondary') =>
  `inline-flex items-center justify-center rounded-md border px-3 py-1.5 font-medium whitespace-nowrap disabled:opacity-50 ${VARIANTS[variant]}`

export function Button({ variant = 'secondary', className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS }) {
  return <button type="button" {...props} className={`${buttonClass(variant)} ${className}`} />
}

export function Header({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-4 py-4 md:px-6">
      <div>
        <h1 className="text-xl font-semibold leading-[26px]">{title}</h1>
        {sub && <p className="text-xs text-muted">{sub}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </header>
  )
}

export function Panel({ title, note, children, className = '' }: { title?: string; note?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-[10px] border border-line bg-surface p-4 ${className}`}>
      {title && (
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-semibold">{title}</h2>
          {note && <span className="text-right text-xs text-faint">{note}</span>}
        </div>
      )}
      {children}
    </section>
  )
}

export function Metric({ label, value, note, chip }: { label: string; value: React.ReactNode; note?: string; chip?: React.ReactNode }) {
  return (
    <Panel>
      <p className="text-[11px] font-medium text-muted">{label}</p>
      <p className="mt-1 flex items-center gap-2"><span className="font-mono text-[28px] font-medium leading-[34px]">{value}</span>{chip}</p>
      {note && <p className="mt-1 text-xs text-faint">{note}</p>}
    </Panel>
  )
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
    </label>
  )
}

/** The tide line: time waited against the reply target for that channel. */
export function Tide({ since, target, width = 'w-24', showTime = false }: { since: string; target: number; width?: string; showTime?: boolean }) {
  const ratio = (Date.now() - Date.parse(since)) / 60000 / target
  const colour = ratio >= 1 ? 'bg-danger' : ratio >= 0.6 ? 'bg-warn' : 'bg-accent'
  const label = `Waiting ${ago(since)}, target ${target}m${ratio >= 1 ? ', overdue' : ''}`
  return (
    <span className="inline-flex items-center gap-2" title={label}>
      <span role="img" aria-label={label} className={`inline-block h-1 overflow-hidden rounded-sm bg-sunken ${width}`}>
        <span className={`block h-full ${colour}`} style={{ width: `${Math.max(4, Math.min(1, ratio) * 100)}%` }} />
      </span>
      {showTime && <span className={`num ${ratio >= 1 ? 'text-danger' : 'text-muted'}`}>{ago(since)}</span>}
    </span>
  )
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title} className="m-auto w-[min(420px,92vw)] rounded-xl border border-line bg-surface p-6 text-ink backdrop:bg-night/50">
      <h2 className="mb-3 text-xl font-semibold">{title}</h2>
      {children}
    </dialog>
  )
}

export function Notice({ error, children }: { error?: boolean; children: React.ReactNode }) {
  if (!children) return null
  return <p role={error ? 'alert' : 'status'} className={`rounded-md px-3 py-2 ${error ? 'bg-danger-soft text-danger' : 'bg-good-soft text-good'}`}>{children}</p>
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="px-4 py-10 text-center">
      <p className="text-sm font-semibold">{title}</p>
      {children && <div className="mt-1 text-muted">{children}</div>}
    </div>
  )
}

export function Skeleton({ error, onRetry }: { error?: string; onRetry?: () => void }) {
  if (error)
    return (
      <div className="p-6">
        <Notice error>{error}</Notice>
        {onRetry && <Button className="mt-3" onClick={onRetry}>Try again</Button>}
      </div>
    )
  return (
    <div className="space-y-3 p-6" role="status" aria-label="Loading">
      {[40, 90, 70, 80, 55].map((w) => <div key={w} className="h-2.5 animate-pulse rounded bg-sunken" style={{ width: `${w}%` }} />)}
    </div>
  )
}
