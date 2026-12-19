'use client'
import { useState } from 'react'
import { useMe } from '@/components/Shell'
import { Button, Chip, Field, Header, Modal, Notice, Panel, Skeleton } from '@/components/ui'
import { api, useApi } from '@/lib/client'
import type { Role } from '@/lib/types'

interface Row { id: string; name: string; email: string; role: Role; status: string; open: number; resolved: number }

export default function TeamPage() {
  const { me, reload: reloadMe } = useMe()
  const { data, error, reload } = useApi<Row[]>('/api/team')
  const [inviting, setInviting] = useState(false)
  const [removing, setRemoving] = useState<Row | null>(null)
  const [form, setForm] = useState({ name: '', email: '', role: 'member' as Role })
  const [msg, setMsg] = useState<{ text: string; error?: boolean }>({ text: '' })
  if (!data) return <Skeleton error={error} onRetry={reload} />
  const admin = me.user.role === 'admin'

  async function change(body: object) {
    try { await api('/api/team', 'PATCH', body); setMsg({ text: 'Updated.' }) } catch (e) { setMsg({ text: (e as Error).message, error: true }) }
    setRemoving(null); reload(); reloadMe()
  }
  async function invite(e: React.FormEvent) {
    e.preventDefault()
    try {
      const r = await api<{ simulated: boolean }>('/api/team', 'POST', form)
      setMsg({ text: r.simulated ? 'Added. Demo mode sends no invite email.' : `Invite sent to ${form.email}.` })
      setInviting(false); setForm({ name: '', email: '', role: 'member' }); reload(); reloadMe()
    } catch (err) { setMsg({ text: (err as Error).message, error: true }) }
  }

  return (
    <>
      <Header title="Team" sub={`${data.length} people. Admins manage broadcasts, billing, settings and invites.`}>
        {admin && <Button variant="primary" onClick={() => { setMsg({ text: '' }); setInviting(true) }}>Invite teammate</Button>}
      </Header>
      <div className="space-y-4 p-4 md:p-6">
        {!inviting && <Notice error={msg.error}>{msg.text}</Notice>}
        <Panel>
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Open now</th><th>Resolved, 7d</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {data.map((m) => (
                  <tr key={m.id}>
                    <td className="font-medium">{m.name}</td><td>{m.email}</td>
                    <td>
                      {admin && m.id !== me.user.id ? (
                        <select aria-label={`Role for ${m.name}`} className="input !w-auto !py-1" value={m.role} onChange={(e) => change({ userId: m.id, role: e.target.value })}>
                          <option value="admin">Admin</option><option value="member">Member</option>
                        </select>
                      ) : <span className="capitalize">{m.role}</span>}
                    </td>
                    <td><Chip tone={m.status === 'active' ? 'good' : 'neutral'}>{m.status === 'active' ? 'Active' : 'Invite sent'}</Chip></td>
                    <td className="num">{m.open}</td><td className="num">{m.resolved}</td>
                    <td className="text-right">{admin && m.id !== me.user.id && <Button variant="danger" onClick={() => setRemoving(m)}>Remove</Button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="What each role can do">
          <table className="table">
            <thead><tr><th>Permission</th><th>Admin</th><th>Member</th></tr></thead>
            <tbody>
              {[['Reply, tag and assign conversations', 'Yes'], ['Add and export contacts', 'Yes'], ['Send broadcasts', 'No'], ['Change assistant and settings', 'No'], ['See billing and invite people', 'No']].map(([p, m]) => <tr key={p}><td>{p}</td><td>Yes</td><td>{m}</td></tr>)}
            </tbody>
          </table>
        </Panel>
      </div>
      {inviting && (
        <Modal title="Invite teammate" onClose={() => setInviting(false)}>
          <form onSubmit={invite} className="space-y-3">
            <Field label="Name"><input className="input" required autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Email"><input className="input" required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Role"><select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}><option value="member">Member</option><option value="admin">Admin</option></select></Field>
            <Notice error={msg.error}>{msg.error ? msg.text : ''}</Notice>
            <div className="flex justify-end gap-2"><Button onClick={() => setInviting(false)}>Cancel</Button><Button type="submit" variant="primary">Send invite</Button></div>
          </form>
        </Modal>
      )}
      {removing && (
        <Modal title={`Remove ${removing.name}?`} onClose={() => setRemoving(null)}>
          <p className="text-muted">They lose access to this workspace. Their conversations become unassigned.</p>
          <div className="mt-4 flex justify-end gap-2"><Button onClick={() => setRemoving(null)}>Cancel</Button><Button variant="danger" onClick={() => change({ userId: removing.id, remove: true })}>Remove</Button></div>
        </Modal>
      )}
    </>
  )
}
