'use client'
import { useEffect, useState } from 'react'

type Stats = { todayCount: number; weekCount: number; pendingCount: number; totalClients: number; monthRevenue: number }

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [pending, setPending] = useState<any[]>([])

  useEffect(() => {
    fetch('/api/admin/appointments').then(r => r.json()).then((appts: any[]) => {
      const now = new Date()
      const todayStr = now.toISOString().slice(0, 10)
      const weekFromNow = new Date(now.getTime() + 7 * 86400000)
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

      setStats({
        todayCount: appts.filter(a => a.startTime.slice(0, 10) === todayStr && a.status !== 'cancelled').length,
        weekCount: appts.filter(a => new Date(a.startTime) >= now && new Date(a.startTime) <= weekFromNow && a.status !== 'cancelled').length,
        pendingCount: appts.filter(a => a.status === 'pending').length,
        totalClients: new Set(appts.map(a => a.clientId)).size,
        monthRevenue: appts.filter(a => new Date(a.startTime) >= monthStart && a.status === 'completed').reduce((s, a) => s + a.totalPrice, 0),
      })
      setPending(appts.filter(a => a.status === 'pending').slice(0, 5))
    })
  }, [])

  const StatCard = ({ label, value }: { label: string; value: string | number }) => (
    <div className="bg-brand-secondary rounded-xl p-5 border border-gray-800">
      <p className="text-sm text-gray-400">{label}</p>
      <p className="text-2xl font-bold text-brand-gold mt-1">{value}</p>
    </div>
  )

  if (!stats) return <p className="text-gray-500">Loading...</p>

  return (
    <>
      <h2 className="text-2xl font-bold mb-6">Dashboard</h2>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <StatCard label="Today" value={stats.todayCount} />
        <StatCard label="This Week" value={stats.weekCount} />
        <StatCard label="Pending" value={stats.pendingCount} />
        <StatCard label="Total Clients" value={stats.totalClients} />
        <StatCard label="Revenue (Month)" value={`$${stats.monthRevenue}`} />
      </div>

      <h3 className="text-lg font-semibold mb-4">Recent Booking Requests</h3>
      {pending.length === 0 ? (
        <p className="text-gray-500">No pending bookings</p>
      ) : (
        <div className="space-y-2">
          {pending.map((a: any) => (
            <div key={a.id} className="bg-brand-secondary rounded-lg p-4 border border-gray-800 flex justify-between items-center">
              <div>
                <span className="font-medium">{a.client.name}</span>
                <span className="text-gray-400 mx-2">·</span>
                <span className="text-sm text-gray-400">{a.service.name}</span>
                <span className="text-gray-400 mx-2">·</span>
                <span className="text-sm text-gray-400">{new Date(a.startTime).toLocaleDateString()}</span>
              </div>
              <span className="text-xs px-2 py-1 bg-yellow-500/20 text-yellow-400 rounded-full">Pending</span>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
