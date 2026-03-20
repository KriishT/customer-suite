'use client'

import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { Bell, LogOut } from 'lucide-react'
import type { User } from '@supabase/supabase-js'

export default function TopHeader({ user }: { user: User }) {
  const router = useRouter()
  const supabase = createClient()

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0">
      <div className="text-sm text-gray-500">
        {/* Page title injected by child pages later */}
      </div>

      <div className="flex items-center gap-3">
        {/* Notifications */}
        <button className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-500 relative">
          <Bell size={16} />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-indigo-500 rounded-full" />
        </button>

        {/* User */}
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span className="hidden md:block">{user.email}</span>
        </div>

        {/* Sign out */}
        <button
          onClick={handleSignOut}
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-500"
        >
          <LogOut size={16} />
        </button>
      </div>
    </header>
  )
}