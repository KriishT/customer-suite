'use client'
import { useState } from 'react'
import { useMe } from '@/components/Shell'
import { Button, buttonClass, Chip, Empty, Field, Header, Modal, Notice, Panel, Skeleton, Toggle } from '@/components/ui'
import { ago, api, useApi } from '@/lib/client'
import { CHANNEL_LABEL, type Contact } from '@/lib/types'

interface Data { total: number; matched: number; addedThisWeek: number; counts: Record<string, number>; contacts: Contact[] }

export default function ContactsPage() {
  const { me } = useMe()
  const [q, setQ] = useState('')
  const [tag, setTag] = useState('')
  const [adding, setAdding] = useState(false)
  const [writing, setWriting] = useState<Contact | null>(null)
  const [note, setNote] = useState('')
  const query = new URLSearchParams({ ...(q && { q }), ...(tag && { tag }) }).toString()
  const { data, error, reload } = useApi<Data>(`/api/contacts?${query}`)
  if (!data) return <Skeleton error={error} onRetry={reload} />

  return (
    <>
      <Header title="Contacts" sub={`${data.total.toLocaleString()} people. ${data.addedThisWeek} added this week. Duplicates are merged by email and phone.`}>
        <a className={buttonClass()} href={`/api/contacts?${query}&format=csv`} download>Export CSV</a>
        <Button variant="primary" onClick={() => setAdding(true)}>Add contact</Button>
      </Header>
      <div className="space-y-4 p-4 md:p-6">
        <Notice>{note}</Notice>
        <div className="flex flex-wrap items-center gap-2">
          <input className="input !w-72" placeholder="Search contacts" aria-label="Search contacts" value={q} onChange={(e) => setQ(e.target.value)} />
          <Toggle on={!tag} onClick={() => setTag('')}>All {data.total}</Toggle>
          {me.tags.filter((t) => data.counts[t]).map((t) => <Toggle key={t} on={tag === t} onClick={() => setTag(tag === t ? '' : t)}>{t} {data.counts[t]}</Toggle>)}
        </div>
        <Panel>
          {data.contacts.length === 0 ? <Empty title="No contacts match" /> : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Tags</th><th>Source</th><th>Last contact</th><th><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>
                  {data.contacts.map((c) => (
                    <tr key={c.id}>
                      <td className="font-medium">{c.full_name}</td>
                      <td>{c.email ?? '—'} {c.unsubscribed && <Chip tone="warn">Unsubscribed</Chip>}</td>
                      <td className="num whitespace-nowrap">{c.phone ?? '—'}</td>
                      <td><span className="flex gap-1">{c.tags.map((t) => <Chip key={t}>{t}</Chip>)}</span></td>
                      <td>{c.source === 'manual' ? 'Manual' : CHANNEL_LABEL[c.source]}</td>
                      <td className="num whitespace-nowrap">{ago(c.last_contact_at)}</td>
                      <td className="text-right">{c.email && <Button onClick={() => { setNote(''); setWriting(c) }} aria-label={`Email ${c.full_name}`}>Email</Button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {data.matched > data.contacts.length && <p className="mt-3 text-xs text-faint">Showing the 100 most recent of {data.matched}. Search or export to see the rest.</p>}
        </Panel>
      </div>
      {writing && <WriteEmail contact={writing} onClose={() => setWriting(null)} onSent={(text) => { setWriting(null); setNote(text); reload() }} />}
      {adding && <AddContact onClose={() => setAdding(false)} onSaved={(created) => { setAdding(false); setNote(created ? 'Contact added.' : 'That person already existed, so the details were merged.'); reload() }} />}
    </>
  )
}

function AddContact({ onClose, onSaved }: { onClose: () => void; onSaved: (created: boolean) => void }) {
  const { me } = useMe()
  const [f, setF] = useState({ full_name: '', email: '', phone: '', tags: [] as string[] })
  const [error, setError] = useState('')
  async function save(e: React.FormEvent) {
    e.preventDefault()
    try { onSaved((await api<{ created: boolean }>('/api/contacts', 'POST', f)).created) } catch (err) { setError((err as Error).message) }
  }
  return (
    <Modal title="Add contact" onClose={onClose}>
      <form onSubmit={save} className="space-y-3">
        <Field label="Name"><input className="input" autoFocus value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></Field>
        <Field label="Email"><input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Phone"><input className="input" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <div className="flex flex-wrap gap-1.5">
          {me.tags.map((t) => <Toggle key={t} on={f.tags.includes(t)} onClick={() => setF({ ...f, tags: f.tags.includes(t) ? f.tags.filter((x) => x !== t) : [...f.tags, t] })}>{t}</Toggle>)}
        </div>
        <Notice error>{error}</Notice>
        <div className="flex justify-end gap-2"><Button onClick={onClose}>Cancel</Button><Button type="submit" variant="primary">Save contact</Button></div>
      </form>
    </Modal>
  )
}

function WriteEmail({ contact, onClose, onSent }: { contact: Contact; onClose: () => void; onSent: (note: string) => void }) {
  const [subject, setSubject] = useState('')
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function send(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const r = await api<{ delivery: string }>('/api/contacts/email', 'POST', { contactId: contact.id, subject, text })
      onSent(r.delivery === 'failed' ? 'Not delivered. Open the inbox to retry.' : r.delivery === 'sent' ? 'Email sent.' : 'Demo mode: the email was simulated and saved to the inbox.')
    } catch (err) { setError((err as Error).message); setBusy(false) }
  }
  return (
    <Modal title={`Email ${contact.full_name}`} onClose={onClose}>
      <form onSubmit={send} className="space-y-3">
        <Field label="Subject"><input className="input" required maxLength={200} autoFocus value={subject} onChange={(e) => setSubject(e.target.value)} /></Field>
        <Field label="Message"><textarea className="input h-32" required maxLength={5000} value={text} onChange={(e) => setText(e.target.value)} /></Field>
        <Notice error>{error}</Notice>
        <div className="flex justify-end gap-2"><Button onClick={onClose}>Cancel</Button><Button type="submit" variant="primary" disabled={busy}>Send email</Button></div>
      </form>
    </Modal>
  )
}
