'use client'

import { useState, useEffect } from 'react'
import { UserPlus, Mail, Shield, User, Loader2, CheckCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface Member {
  id: string
  email: string
  full_name: string | null
  role: 'admin' | 'agent'
  is_active: boolean
  created_at: string
}

export default function TeamPage() {
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [showInvite, setShowInvite] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState('agent')
  const [inviting, setInviting] = useState(false)
  const [inviteSent, setInviteSent] = useState(false)
  const [inviteError, setInviteError] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const supabase = createClient()

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setCurrentUserId(user.id)

      const { data: userData } = await supabase
        .from('users')
        .select('workspace_id, role')
        .eq('id', user.id)
        .single()

      if (!userData?.workspace_id) { setLoading(false); return }
      setWorkspaceId(userData.workspace_id)
      setCurrentUserRole(userData.role)
      await loadMembers(userData.workspace_id)
    }
    init()
  }, [])

  async function loadMembers(wsId: string) {
    setLoading(true)
    const res = await fetch(`/api/team/members?workspaceId=${wsId}`)
    const json = await res.json()
    if (json.members) setMembers(json.members)
    setLoading(false)
  }

  async function handleInvite() {
    if (!inviteEmail || !workspaceId) return
    setInviting(true)
    setInviteError(null)
    const res = await fetch('/api/team/invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: inviteEmail, role: inviteRole, workspaceId }),
    })
    const json = await res.json()
    setInviting(false)
    if (res.ok) {
      setInviteSent(true)
      setInviteEmail('')
      setTimeout(() => { setInviteSent(false); setShowInvite(false) }, 2500)
    } else {
      setInviteError(json.error ?? 'Failed to send invite')
    }
  }

  async function handleRoleChange(memberId: string, newRole: string) {
    if (!workspaceId) return
    setActionLoading(memberId + '-role')
    await fetch('/api/team/members', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: memberId, role: newRole, workspaceId }),
    })
    setMembers(prev => prev.map(m => m.id === memberId ? { ...m, role: newRole as 'admin' | 'agent' } : m))
    setActionLoading(null)
  }

  async function handleRemove(memberId: string) {
    if (!workspaceId || !confirm('Remove this team member?')) return
    setActionLoading(memberId + '-remove')
    await fetch('/api/team/members', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: memberId, workspaceId }),
    })
    setMembers(prev => prev.filter(m => m.id !== memberId))
    setActionLoading(null)
  }

  const isAdmin = currentUserRole === 'admin'

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Team</h1>
          <p className="text-sm text-gray-500 mt-1">Manage agents and roles — no per-seat pricing</p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setShowInvite(!showInvite)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors"
          >
            <UserPlus size={14} />
            Invite Agent
          </button>
        )}
      </div>

      {showInvite && (
        <div className="bg-white rounded-2xl border border-indigo-100 shadow-sm p-6 mb-5">
          <h2 className="text-sm font-bold text-gray-900 mb-4">Invite a Team Member</h2>
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Email Address</label>
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="agent@company.com"
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300 placeholder-gray-400"
              />
            </div>
            <div className="w-36">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Role</label>
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300 bg-white"
              >
                <option value="agent">Agent</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button
              onClick={handleInvite}
              disabled={inviting || !inviteEmail}
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-60"
            >
              {inviting ? <Loader2 size={13} className="animate-spin" /> : inviteSent ? <CheckCircle size={13} /> : <Mail size={13} />}
              {inviting ? 'Sending...' : inviteSent ? 'Sent!' : 'Send Invite'}
            </button>
          </div>
          {inviteError && <p className="text-xs text-red-500 mt-2">{inviteError}</p>}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100">
          <h2 className="text-sm font-bold text-gray-900">Team Members</h2>
          <p className="text-xs text-gray-400 mt-0.5">{members.length} member{members.length !== 1 ? 's' : ''}</p>
        </div>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 size={20} className="animate-spin text-gray-300" />
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left text-xs font-bold text-gray-400 uppercase tracking-wider px-5 py-3">Member</th>
                <th className="text-left text-xs font-bold text-gray-400 uppercase tracking-wider px-5 py-3">Role</th>
                <th className="text-left text-xs font-bold text-gray-400 uppercase tracking-wider px-5 py-3">Joined</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                        <span className="text-indigo-600 text-sm font-bold">
                          {(member.full_name || member.email)[0].toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {member.full_name || '—'}
                          {member.id === currentUserId && (
                            <span className="ml-1.5 text-xs text-gray-400 font-normal">(you)</span>
                          )}
                        </p>
                        <p className="text-xs text-gray-400">{member.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    {isAdmin && member.id !== currentUserId ? (
                      <select
                        value={member.role}
                        onChange={(e) => handleRoleChange(member.id, e.target.value)}
                        disabled={actionLoading === member.id + '-role'}
                        className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-white focus:outline-none focus:border-indigo-300"
                      >
                        <option value="agent">Agent</option>
                        <option value="admin">Admin</option>
                      </select>
                    ) : (
                      <span className={`flex items-center gap-1.5 w-fit text-xs font-semibold px-2.5 py-1 rounded-lg ${
                        member.role === 'admin' ? 'bg-indigo-50 text-indigo-600' : 'bg-gray-100 text-gray-600'
                      }`}>
                        {member.role === 'admin' ? <Shield size={11} /> : <User size={11} />}
                        {member.role === 'admin' ? 'Admin' : 'Agent'}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-xs text-gray-400">
                    {new Date(member.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </td>
                  <td className="px-5 py-4 text-right">
                    {isAdmin && member.id !== currentUserId && (
                      <button
                        onClick={() => handleRemove(member.id)}
                        disabled={actionLoading === member.id + '-remove'}
                        className="text-xs text-red-400 hover:text-red-600 font-medium transition-colors disabled:opacity-50"
                      >
                        {actionLoading === member.id + '-remove' ? 'Removing...' : 'Remove'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {members.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-xs text-gray-400">
                    No team members yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-5">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-2">
            <Shield size={16} className="text-indigo-600" />
            <h3 className="text-sm font-bold text-gray-900">Admin</h3>
          </div>
          <p className="text-xs text-gray-500">Full access to all settings, billing, AI configuration, and team management.</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-2">
            <User size={16} className="text-gray-500" />
            <h3 className="text-sm font-bold text-gray-900">Agent</h3>
          </div>
          <p className="text-xs text-gray-500">Access to inbox and conversations only. Cannot change settings or billing.</p>
        </div>
      </div>
    </div>
  )
}
