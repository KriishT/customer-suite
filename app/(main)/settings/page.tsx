'use client'

import { useState, useEffect, useRef } from 'react'
import { Save, Globe, Bell, Database, Palette, Upload, CheckCircle, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import Image from 'next/image'

export default function SettingsPage() {
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [workspaceName, setWorkspaceName] = useState('')
  const [primaryColor, setPrimaryColor] = useState('#6366f1')
  const [emailDomain, setEmailDomain] = useState('')
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [notifyNewConversation, setNotifyNewConversation] = useState(true)
  const [notifyAssigned, setNotifyAssigned] = useState(true)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const supabase = createClient()

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: userData } = await supabase
        .from('users')
        .select('workspace_id')
        .eq('id', user.id)
        .single()

      if (!userData?.workspace_id) { setLoading(false); return }
      setWorkspaceId(userData.workspace_id)

      const res = await fetch(`/api/settings?workspaceId=${userData.workspace_id}`)
      const { workspace } = await res.json()
      if (workspace) {
        setWorkspaceName(workspace.name || '')
        setPrimaryColor(workspace.primary_color || '#6366f1')
        setLogoUrl(workspace.logo_url || null)
      }
      setLoading(false)
    }
    load()
  }, [])

  async function handleSave() {
    if (!workspaceId) return
    setSaving(true)
    setSaved(false)
    setSaveError(null)
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workspaceId, name: workspaceName, primary_color: primaryColor }),
    })
    const json = await res.json()
    setSaving(false)
    if (res.ok) {
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } else {
      setSaveError(json.error ?? 'Save failed')
    }
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !workspaceId) return
    setUploading(true)
    setUploadError(null)

    const formData = new FormData()
    formData.append('file', file)
    formData.append('workspaceId', workspaceId)

    const res = await fetch('/api/settings/logo', { method: 'POST', body: formData })
    const json = await res.json()
    setUploading(false)
    if (res.ok) {
      setLogoUrl(json.url)
    } else {
      setUploadError(json.error ?? 'Upload failed')
    }
  }

  function handleExport(type: string) {
    if (!workspaceId) return
    window.open(`/api/settings/export?workspaceId=${workspaceId}&type=${type}`, '_blank')
  }

  if (loading) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="animate-pulse space-y-5">
          {[1, 2, 3].map(i => <div key={i} className="bg-gray-100 rounded-2xl h-40" />)}
        </div>
      </div>
    )
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
          <p className="text-sm text-gray-500 mt-1">Configure your workspace</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-60"
        >
          {saved ? <CheckCircle size={14} /> : saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Changes'}
        </button>
      </div>

      {saveError && (
        <div className="mb-4 px-4 py-2 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">{saveError}</div>
      )}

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
                <div className="w-8 h-8 rounded-lg border border-gray-100" style={{ backgroundColor: primaryColor }} />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Logo</label>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center overflow-hidden border border-gray-200">
                  {logoUrl ? (
                    <Image src={logoUrl} alt="Logo" width={48} height={48} className="object-contain" />
                  ) : (
                    <span className="text-gray-400 font-bold text-lg">{workspaceName?.[0] || 'W'}</span>
                  )}
                </div>
                <div>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
                  >
                    {uploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                    {uploading ? 'Uploading...' : 'Upload Logo'}
                  </button>
                  <p className="text-xs text-gray-400 mt-1">PNG, JPG up to 2MB</p>
                  {uploadError && <p className="text-xs text-red-500 mt-1">{uploadError}</p>}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Email Domain */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center">
              <Globe size={16} className="text-blue-500" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-900">Email Domain Settings</h2>
              <p className="text-xs text-gray-400">Configure your sending domain</p>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Email Sending Domain</label>
              <input
                type="text"
                value={emailDomain}
                onChange={(e) => setEmailDomain(e.target.value)}
                placeholder="mail.yourwebsite.com"
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300 placeholder-gray-400"
              />
              <p className="text-xs text-gray-400 mt-1.5">Must be verified in your Resend dashboard before use</p>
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
                  style={{ height: '22px', width: '40px', backgroundColor: item.value ? '#6366f1' : '#e5e7eb' }}
                  className="relative rounded-full transition-colors"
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
              <p className="text-xs text-gray-400">Download your workspace data as CSV</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { label: 'Export Contacts', type: 'contacts' },
              { label: 'Export Conversations', type: 'conversations' },
              { label: 'Export Usage Logs', type: 'usage' },
            ].map((item) => (
              <button
                key={item.type}
                onClick={() => handleExport(item.type)}
                className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition-colors"
              >
                <Database size={13} className="text-gray-400" />
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
