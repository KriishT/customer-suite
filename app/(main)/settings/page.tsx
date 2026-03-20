'use client'

import { useState } from 'react'
import { Save, Globe, Bell, Database, Palette } from 'lucide-react'

export default function SettingsPage() {
  const [workspaceName, setWorkspaceName] = useState('Studio23')
  const [domain, setDomain] = useState('')
  const [emailDomain, setEmailDomain] = useState('')
  const [notifyNewConversation, setNotifyNewConversation] = useState(true)
  const [notifyAssigned, setNotifyAssigned] = useState(true)
  const [primaryColor, setPrimaryColor] = useState('#6366f1')

  return (
    <div className="p-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
          <p className="text-sm text-gray-500 mt-1">Configure your workspace</p>
        </div>
        <button className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors">
          <Save size={14} />
          Save Changes
        </button>
      </div>

      <div className="space-y-5">
        {/* Branding */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-8 h-8 rounded-xl bg-pink-50 flex items-center justify-center">
              <Palette size={16} className="text-pink-500" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-900">Branding</h2>
              <p className="text-xs text-gray-400">Customize your workspace appearance</p>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Workspace Name</label>
              <input
                type="text"
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Primary Color</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="w-10 h-10 rounded-lg border border-gray-200 cursor-pointer"
                />
                <input
                  type="text"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="w-32 px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300 font-mono"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Logo</label>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center">
                  <span className="text-white font-bold text-lg">S</span>
                </div>
                <button className="px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition-colors">
                  Upload Logo
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Domains */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center">
              <Globe size={16} className="text-blue-500" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-900">Domains</h2>
              <p className="text-xs text-gray-400">Configure your custom domains</p>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Widget Domain</label>
              <input
                type="text"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="yourwebsite.com"
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300 placeholder-gray-400"
              />
              <p className="text-xs text-gray-400 mt-1.5">The domain where your chat widget will be embedded</p>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Email Sending Domain</label>
              <input
                type="text"
                value={emailDomain}
                onChange={(e) => setEmailDomain(e.target.value)}
                placeholder="mail.yourwebsite.com"
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300 placeholder-gray-400"
              />
              <p className="text-xs text-gray-400 mt-1.5">Used for sending emails on behalf of your brand</p>
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-8 h-8 rounded-xl bg-yellow-50 flex items-center justify-center">
              <Bell size={16} className="text-yellow-500" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-900">Notifications</h2>
              <p className="text-xs text-gray-400">Control when you get notified</p>
            </div>
          </div>
          <div className="space-y-3">
            {[
              { label: 'New conversation', desc: 'When a new customer conversation starts', value: notifyNewConversation, set: setNotifyNewConversation },
              { label: 'Conversation assigned', desc: 'When a conversation is assigned to you', value: notifyAssigned, set: setNotifyAssigned },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-900">{item.label}</p>
                  <p className="text-xs text-gray-400">{item.desc}</p>
                </div>
                <button
                  onClick={() => item.set(!item.value)}
                  style={{ height: '22px', width: '40px' }}
                  className={`relative rounded-full transition-colors ${item.value ? 'bg-indigo-600' : 'bg-gray-200'}`}
                >
                  <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${item.value ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Data Export */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-8 h-8 rounded-xl bg-green-50 flex items-center justify-center">
              <Database size={16} className="text-green-500" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-900">Data Export</h2>
              <p className="text-xs text-gray-400">Download your workspace data</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {['Export Contacts (CSV)', 'Export Conversations', 'Export Usage Logs'].map((label) => (
              <button key={label} className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition-colors text-left">
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}