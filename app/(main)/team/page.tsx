'use client'

import { useState } from 'react'
import { UserPlus, Mail, Shield, User } from 'lucide-react'

const mockTeam = [
  { id: '1', name: 'Kriish Tiwari', email: 'tester1@gmail.com', role: 'admin', status: 'active', joined: 'Mar 1, 2026' },
]

export default function TeamPage() {
  const [showInvite, setShowInvite] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState('agent')

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Team</h1>
          <p className="text-sm text-gray-500 mt-1">Manage agents and roles — no per-seat pricing</p>
        </div>
        <button
          onClick={() => setShowInvite(!showInvite)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors"
        >
          <UserPlus size={14} />
          Invite Agent
        </button>
      </div>

      {/* Invite form */}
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
            <button className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors">
              <Mail size={13} />
              Send Invite
            </button>
          </div>
        </div>
      )}

      {/* Team table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100">
          <h2 className="text-sm font-bold text-gray-900">Team Members</h2>
          <p className="text-xs text-gray-400 mt-0.5">{mockTeam.length} member{mockTeam.length !== 1 ? 's' : ''}</p>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="text-left text-xs font-bold text-gray-400 uppercase tracking-wider px-5 py-3">Member</th>
              <th className="text-left text-xs font-bold text-gray-400 uppercase tracking-wider px-5 py-3">Role</th>
              <th className="text-left text-xs font-bold text-gray-400 uppercase tracking-wider px-5 py-3">Status</th>
              <th className="text-left text-xs font-bold text-gray-400 uppercase tracking-wider px-5 py-3">Joined</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {mockTeam.map((member) => (
              <tr key={member.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                      <span className="text-indigo-600 text-sm font-bold">{member.name[0]}</span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{member.name}</p>
                      <p className="text-xs text-gray-400">{member.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <span className={`flex items-center gap-1.5 w-fit text-xs font-semibold px-2.5 py-1 rounded-lg ${
                    member.role === 'admin' ? 'bg-indigo-50 text-indigo-600' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {member.role === 'admin' ? <Shield size={11} /> : <User size={11} />}
                    {member.role === 'admin' ? 'Admin' : 'Agent'}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-green-600">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                    Active
                  </span>
                </td>
                <td className="px-5 py-4 text-xs text-gray-400">{member.joined}</td>
                <td className="px-5 py-4 text-right">
                  {member.role !== 'admin' && (
                    <button className="text-xs text-red-400 hover:text-red-600 font-medium transition-colors">
                      Remove
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Role explanation */}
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