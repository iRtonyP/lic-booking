'use client'
import { useEffect, useState } from 'react'

const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export default function StaffPage() {
  const [staff, setStaff] = useState<any[]>([])
  const [services, setServices] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'active' | 'inactive'>('active')
  const [showForm, setShowForm] = useState(false)
  const [editingServices, setEditingServices] = useState<string | null>(null)
  const [editingHours, setEditingHours] = useState<string | null>(null)
  const [confirmDeactivate, setConfirmDeactivate] = useState<string | null>(null)
  const [pendingServices, setPendingServices] = useState<string[]>([])
  const [pendingHours, setPendingHours] = useState<any[]>([])
  const [form, setForm] = useState({ name: '', email: '', phone: '' })

  const load = () => {
    Promise.all([
      fetch('/api/admin/staff').then(r => r.json()),
      fetch('/api/services').then(r => r.json()),
    ]).then(([staffData, svcData]) => {
      setStaff(staffData)
      setServices(svcData)
      setLoading(false)
    })
  }
  useEffect(load, [])

  const save = async () => {
    await fetch('/api/admin/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        workingHours: Array.from({ length: 7 }, (_, i) => ({
          dayOfWeek: i, startTime: '10:00', endTime: '19:00', isOff: i === 0,
        })),
      }),
    })
    setShowForm(false)
    setForm({ name: '', email: '', phone: '' })
    load()
  }

  const startEditServices = (s: any) => {
    setEditingServices(s.id)
    setEditingHours(null)
    setPendingServices(s.staffServices.map((ss: any) => ss.service.id))
  }

  const toggleActive = async (s: any) => {
    await fetch(`/api/admin/staff/${s.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !s.isActive }),
    })
    setConfirmDeactivate(null)
    load()
  }

  const startEditHours = (s: any) => {
    setEditingHours(s.id)
    setEditingServices(null)
    setPendingHours(s.workingHours.map((wh: any) => ({ ...wh })).sort((a: any, b: any) => a.dayOfWeek - b.dayOfWeek))
  }

  const updateHour = (dayOfWeek: number, field: string, value: any) => {
    setPendingHours(prev => prev.map(wh => wh.dayOfWeek === dayOfWeek ? { ...wh, [field]: value } : wh))
  }

  const saveHours = async (staffId: string) => {
    await fetch(`/api/admin/staff/${staffId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workingHours: pendingHours }),
    })
    setEditingHours(null)
    load()
  }

  const toggleService = (svcId: string) => {
    setPendingServices(prev =>
      prev.includes(svcId) ? prev.filter(id => id !== svcId) : [...prev, svcId]
    )
  }

  const selectAll = () => setPendingServices(services.map(s => s.id))
  const clearAll = () => setPendingServices([])

  const saveServices = async (staffId: string) => {
    await fetch(`/api/admin/staff/${staffId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ serviceIds: pendingServices }),
    })
    setEditingServices(null)
    load()
  }

  const inputClass = 'w-full bg-brand-bg border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-brand-gold focus:outline-none'

  // Group services by category for the editor
  const CATEGORY_ORDER = ['Acrylic', 'Gel', 'Manicure', 'Pedicure', 'Add-On']
  const grouped = CATEGORY_ORDER.map(cat => ({
    category: cat,
    items: services.filter(s => s.category === cat),
  })).filter(g => g.items.length > 0)

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold">Staff</h2>
        <button onClick={() => setShowForm(true)} className="bg-brand-gold text-black px-4 py-2 rounded-lg text-sm font-semibold">+ Add Staff</button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-brand-secondary rounded-xl p-1 mb-6 w-fit border border-gray-800">
        {(['active', 'inactive'] as const).map(tab => {
          const count = staff.filter(s => tab === 'active' ? s.isActive : !s.isActive).length
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition capitalize flex items-center gap-2 ${activeTab === tab ? 'bg-brand-gold text-black' : 'text-gray-400 hover:text-white'}`}
            >
              {tab}
              <span className={`text-xs rounded-full px-1.5 py-0.5 font-bold ${activeTab === tab ? 'bg-black/20 text-black' : 'bg-gray-700 text-gray-300'}`}>{count}</span>
            </button>
          )
        })}
      </div>

      {showForm && (
        <div className="bg-brand-secondary rounded-xl border border-gray-800 p-4 mb-6 space-y-3">
          <input className={inputClass} placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          <input className={inputClass} placeholder="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
          <input className={inputClass} placeholder="Phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
          <div className="flex gap-2">
            <button onClick={save} className="bg-brand-gold text-black px-4 py-2 rounded-lg text-sm font-semibold">Create</button>
            <button onClick={() => setShowForm(false)} className="border border-gray-600 px-4 py-2 rounded-lg text-sm text-gray-400">Cancel</button>
          </div>
        </div>
      )}

      {loading ? <p className="text-gray-500">Loading...</p> : (
        <div className="grid gap-4">
          {staff.filter(s => activeTab === 'active' ? s.isActive : !s.isActive).map(s => (
            <div key={s.id} className="bg-brand-secondary rounded-xl border border-gray-800 p-5">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-bold text-lg">{s.name}</h3>
                  <p className="text-sm text-gray-400">{s.email || 'No email'} · {s.phone || 'No phone'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-1 rounded-full ${s.isActive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                    {s.isActive ? 'Active' : 'Inactive'}
                  </span>
                  {confirmDeactivate === s.id ? (
                    <div className="flex items-center gap-1.5 bg-brand-bg border border-gray-700 rounded-lg px-2 py-1">
                      <span className="text-xs text-gray-400">{s.isActive ? 'Remove staff?' : 'Reactivate?'}</span>
                      <button onClick={() => toggleActive(s)} className={`text-xs px-2 py-0.5 rounded font-semibold ${s.isActive ? 'bg-red-700 text-white' : 'bg-green-700 text-white'}`}>
                        {s.isActive ? 'Yes, remove' : 'Yes, reactivate'}
                      </button>
                      <button onClick={() => setConfirmDeactivate(null)} className="text-xs text-gray-500 hover:text-white px-1">✕</button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDeactivate(s.id)}
                      className={`text-xs border px-2 py-1 rounded-lg transition ${s.isActive ? 'border-red-500/30 text-red-400 hover:bg-red-500/10' : 'border-green-500/30 text-green-400 hover:bg-green-500/10'}`}
                    >
                      {s.isActive ? 'Remove' : 'Reactivate'}
                    </button>
                  )}
                </div>
              </div>

              {/* Services section */}
              <div className="mb-4">
                <div className="flex justify-between items-center">
                  <p className="text-sm text-gray-400">
                    Services — <span className="text-white font-semibold">{s.staffServices.length}</span>
                  </p>
                  <button
                    onClick={() => editingServices === s.id ? setEditingServices(null) : startEditServices(s)}
                    className="text-xs text-brand-gold border border-brand-gold/40 px-2 py-1 rounded hover:bg-brand-gold/10 transition"
                  >
                    {editingServices === s.id ? 'Cancel' : '✏️ Edit Services'}
                  </button>
                </div>

                {editingServices === s.id && (
                  <div className="border border-gray-700 rounded-lg p-4 bg-brand-bg space-y-4 mt-3">
                    <div className="flex gap-2 mb-2">
                      <button onClick={selectAll} className="text-xs text-brand-gold border border-brand-gold/30 px-2 py-1 rounded hover:bg-brand-gold/10">Select All</button>
                      <button onClick={clearAll} className="text-xs text-gray-400 border border-gray-700 px-2 py-1 rounded hover:bg-gray-800">Clear All</button>
                      <span className="text-xs text-gray-500 ml-auto self-center">{pendingServices.length} selected</span>
                    </div>
                    {grouped.map(({ category, items }) => (
                      <div key={category}>
                        <p className="text-xs text-brand-gold uppercase tracking-widest mb-2">{category}</p>
                        <div className="grid grid-cols-2 gap-1">
                          {items.map(svc => (
                            <label key={svc.id} className="flex items-center gap-2 cursor-pointer group">
                              <input type="checkbox" checked={pendingServices.includes(svc.id)} onChange={() => toggleService(svc.id)} className="accent-brand-gold" />
                              <span className="text-xs text-gray-300 group-hover:text-white transition">{svc.name} <span className="text-gray-500">${svc.price}</span></span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                    <button onClick={() => saveServices(s.id)} className="w-full bg-brand-gold text-black py-2 rounded-lg text-sm font-semibold mt-2">Save Services</button>
                  </div>
                )}
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <p className="text-sm text-gray-400">Working Hours</p>
                  <button
                    onClick={() => editingHours === s.id ? setEditingHours(null) : startEditHours(s)}
                    className="text-xs text-brand-gold border border-brand-gold/40 px-2 py-1 rounded hover:bg-brand-gold/10 transition"
                  >
                    {editingHours === s.id ? 'Cancel' : '✏️ Edit Hours'}
                  </button>
                </div>

                {editingHours === s.id ? (
                  <div className="border border-gray-700 rounded-lg p-4 bg-brand-bg space-y-2">
                    {pendingHours.map(wh => (
                      <div key={wh.dayOfWeek} className="flex items-center gap-3">
                        <span className="text-xs text-gray-400 w-8">{dayNames[wh.dayOfWeek].slice(0, 3)}</span>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={wh.isOff}
                            onChange={e => updateHour(wh.dayOfWeek, 'isOff', e.target.checked)}
                            className="accent-red-500"
                          />
                          <span className="text-xs text-gray-500">Off</span>
                        </label>
                        {!wh.isOff && (
                          <>
                            <input
                              type="time"
                              value={wh.startTime}
                              onChange={e => updateHour(wh.dayOfWeek, 'startTime', e.target.value)}
                              className="bg-brand-secondary border border-gray-700 rounded px-2 py-1 text-xs text-white focus:border-brand-gold focus:outline-none"
                            />
                            <span className="text-gray-600 text-xs">to</span>
                            <input
                              type="time"
                              value={wh.endTime}
                              onChange={e => updateHour(wh.dayOfWeek, 'endTime', e.target.value)}
                              className="bg-brand-secondary border border-gray-700 rounded px-2 py-1 text-xs text-white focus:border-brand-gold focus:outline-none"
                            />
                          </>
                        )}
                        {wh.isOff && <span className="text-xs text-red-400">Day Off</span>}
                      </div>
                    ))}
                    <button
                      onClick={() => saveHours(s.id)}
                      className="w-full bg-brand-gold text-black py-2 rounded-lg text-sm font-semibold mt-3"
                    >
                      Save Hours
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-7 gap-1 text-xs">
                    {s.workingHours.sort((a: any, b: any) => a.dayOfWeek - b.dayOfWeek).map((wh: any) => (
                      <div key={wh.id} className="text-center">
                        <div className="text-gray-500">{dayNames[wh.dayOfWeek].slice(0, 3)}</div>
                        <div className={wh.isOff ? 'text-red-400' : 'text-green-400 text-[10px]'}>
                          {wh.isOff ? 'Off' : `${wh.startTime}–${wh.endTime}`}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
