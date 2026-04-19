'use client'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-500/20 text-yellow-400',
  confirmed: 'bg-green-500/20 text-green-400',
  completed: 'bg-blue-500/20 text-blue-400',
  cancelled: 'bg-red-500/20 text-red-400',
  no_show: 'bg-gray-500/20 text-gray-400',
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<any[]>([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    const q = filter !== 'all' ? `?status=${filter}` : ''
    fetch(`/api/admin/appointments${q}`).then(r => r.json()).then(d => { setAppointments(d); setLoading(false) })
  }

  useEffect(load, [filter])

  const updateStatus = async (id: string, status: string) => {
    await fetch(`/api/admin/appointments/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    load()
  }

  return (
    <>
      <h2 className="text-2xl font-bold mb-6">Appointments</h2>

      <div className="flex gap-2 mb-6">
        {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={cn(
              'px-3 py-1 rounded-full text-sm border transition capitalize',
              filter === s ? 'bg-brand-gold text-black border-brand-gold' : 'border-gray-600 text-gray-400'
            )}
          >
            {s}
          </button>
        ))}
      </div>

      {loading ? <p className="text-gray-500">Loading...</p> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 text-left text-gray-400">
                <th className="pb-3">Client</th>
                <th className="pb-3">Service</th>
                <th className="pb-3">Staff</th>
                <th className="pb-3">Date/Time</th>
                <th className="pb-3">Status</th>
                <th className="pb-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map(a => (
                <tr key={a.id} className="border-b border-gray-800/50">
                  <td className="py-3">{a.client.name}</td>
                  <td className="py-3">{a.service.name}</td>
                  <td className="py-3">{a.staff.name}</td>
                  <td className="py-3 text-gray-400">{new Date(a.startTime).toLocaleString()}</td>
                  <td className="py-3">
                    <span className={cn('text-xs px-2 py-1 rounded-full', statusColors[a.status])}>{a.status}</span>
                  </td>
                  <td className="py-3">
                    <div className="flex gap-1">
                      {a.status === 'pending' && <button onClick={() => updateStatus(a.id, 'confirmed')} className="text-xs text-green-400 hover:underline">Confirm</button>}
                      {a.status === 'confirmed' && <button onClick={() => updateStatus(a.id, 'completed')} className="text-xs text-blue-400 hover:underline">Complete</button>}
                      {['pending', 'confirmed'].includes(a.status) && <button onClick={() => updateStatus(a.id, 'cancelled')} className="text-xs text-red-400 hover:underline">Cancel</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {appointments.length === 0 && <p className="text-gray-500 text-center py-8">No appointments found</p>}
        </div>
      )}
    </>
  )
}
