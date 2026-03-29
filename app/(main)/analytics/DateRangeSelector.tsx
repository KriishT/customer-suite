'use client'

import { useRouter } from 'next/navigation'

export default function DateRangeSelector({ current }: { current: string }) {
  const router = useRouter()
  return (
    <select
      defaultValue={current}
      onChange={e => router.push(`/analytics?range=${e.target.value}`)}
      className="text-sm border border-gray-200 rounded-xl px-3 py-2 bg-white text-gray-600 focus:outline-none focus:border-indigo-300"
    >
      <option value="30d">Last 30 days</option>
      <option value="7d">Last 7 days</option>
      <option value="month">This month</option>
      <option value="all">All time</option>
    </select>
  )
}
