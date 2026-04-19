'use client'
import { useEffect, useState, useCallback } from 'react'

const STATUS_COLORS: Record<string, string> = { pending: '#7B2D8B', confirmed: '#1a7a4a', completed: '#C9A96E', cancelled: '#555', no_show: '#8B2020' }

type Client = { id: string; name: string; email: string | null; phone: string | null; notes: string | null; createdAt: string; _count: { appointments: number }; appointments: { totalPrice: number }[] }
type ClientDetail = { id: string; name: string; email: string | null; phone: string | null; notes: string | null; createdAt: string; totalSpend: number; lastVisit: string | null; appointments: { id: string; startTime: string; status: string; totalPrice: number; service: { name: string }; staff: { name: string } }[] }

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<ClientDetail | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [addForm, setAddForm] = useState({ name: '', phone: '', email: '', notes: '' })
  const [addSaving, setAddSaving] = useState(false)

  const load = useCallback((q = '') => {
    setLoading(true)
    fetch(`/api/admin/clients${q ? `?search=${encodeURIComponent(q)}` : ''}`)
      .then(r => r.json()).then(d => { setClients(d); setLoading(false) })
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    const t = setTimeout(() => load(search), 300)
    return () => clearTimeout(t)
  }, [search, load])

  const saveNewClient = async () => {
    if (!addForm.name) return
    setAddSaving(true)
    await fetch('/api/admin/clients', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: addForm.name, phone: addForm.phone || null, email: addForm.email || null, notes: addForm.notes || null }),
    })
    setAddSaving(false)
    setShowAdd(false)
    setAddForm({ name: '', phone: '', email: '', notes: '' })
    load(search)
  }

  const deleteClient = async (id: string) => {
    setDeleting(true)
    await fetch(`/api/admin/clients/${id}`, { method: 'DELETE' })
    setDeleting(false)
    setSelected(null)
    setConfirmDelete(false)
    load(search)
  }

  const openClient = (id: string) => {
    setLoadingDetail(true)
    setConfirmDelete(false)
    fetch(`/api/admin/clients/${id}`).then(r => r.json()).then(d => { setSelected(d); setLoadingDetail(false) })
  }

  const totalSpend = (c: Client) => c.appointments.reduce((s, a) => s + a.totalPrice, 0)

  const inputCls = 'w-full bg-brand-bg border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-brand-gold focus:outline-none'

  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Clients <span className="text-gray-500 text-lg font-normal">({clients.length})</span></h2>
        <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 bg-brand-gold text-black px-4 py-2 rounded-lg text-sm font-bold hover:bg-brand-gold/90 transition">
          + Add Client
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">🔍</span>
        <input
          className="w-full bg-brand-secondary border border-gray-700 rounded-xl pl-9 pr-4 py-3 text-white text-sm focus:border-brand-gold focus:outline-none"
          placeholder="Search by name, phone, or email..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        {search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white">×</button>}
      </div>

      {loading ? (
        <p className="text-gray-500 text-center py-10">Loading clients...</p>
      ) : clients.length === 0 ? (
        <div className="text-center py-16 text-gray-600">
          <p className="text-4xl mb-3">👤</p>
          <p className="text-lg">{search ? 'No clients found' : 'No clients yet'}</p>
          <p className="text-sm mt-1">{search ? 'Try a different name or number' : 'Clients appear here after their first booking'}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {clients.map(c => (
            <button
              key={c.id}
              onClick={() => openClient(c.id)}
              className="w-full bg-brand-secondary rounded-xl border border-gray-800 p-4 flex items-center gap-4 hover:border-brand-gold transition text-left"
            >
              {/* Avatar */}
              <div className="w-11 h-11 rounded-full bg-brand-gold/20 border border-brand-gold/30 flex items-center justify-center text-brand-gold font-bold text-sm flex-shrink-0">
                {c.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)}
              </div>
              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-white">{c.name}</p>
                <p className="text-xs text-gray-400 truncate">{c.phone || c.email || 'No contact info'}</p>
              </div>
              {/* Stats */}
              <div className="text-right flex-shrink-0">
                <p className="text-brand-gold font-bold text-sm">${totalSpend(c).toFixed(0)}</p>
                <p className="text-xs text-gray-500">{c._count.appointments} visit{c._count.appointments !== 1 ? 's' : ''}</p>
              </div>
              <span className="text-gray-600 flex-shrink-0">›</span>
            </button>
          ))}
        </div>
      )}

      {/* Add Client Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setShowAdd(false)}>
          <div className="bg-[#111] rounded-2xl border border-gray-800 w-full max-w-sm" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center p-5 border-b border-gray-800">
              <h3 className="font-bold text-lg">👤 New Client</h3>
              <button onClick={() => setShowAdd(false)} className="text-gray-500 hover:text-white text-2xl">×</button>
            </div>
            <div className="p-5 space-y-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Full Name *</label>
                <input className={inputCls} placeholder="Jane Smith" value={addForm.name} onChange={e => setAddForm(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Phone</label>
                <input className={inputCls} placeholder="(555) 000-0000" value={addForm.phone} onChange={e => setAddForm(p => ({ ...p, phone: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Email</label>
                <input className={inputCls} placeholder="jane@email.com" value={addForm.email} onChange={e => setAddForm(p => ({ ...p, email: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Notes</label>
                <textarea className={inputCls + ' resize-none'} rows={2} placeholder="Allergies, preferences..." value={addForm.notes} onChange={e => setAddForm(p => ({ ...p, notes: e.target.value }))} />
              </div>
            </div>
            <div className="p-5 pt-0 flex gap-2">
              <button onClick={saveNewClient} disabled={addSaving || !addForm.name} className="flex-1 bg-brand-gold text-black py-2.5 rounded-lg text-sm font-bold disabled:opacity-50">
                {addSaving ? 'Saving...' : 'Save Client'}
              </button>
              <button onClick={() => setShowAdd(false)} className="border border-gray-700 px-4 py-2.5 rounded-lg text-sm text-gray-400">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Client Detail Modal */}
      {(selected || loadingDetail) && (
        <div className="fixed inset-0 bg-black/70 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4" onClick={() => setSelected(null)}>
          <div className="bg-[#111] rounded-t-2xl sm:rounded-2xl border border-gray-800 w-full sm:max-w-lg max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
            {loadingDetail ? (
              <div className="p-10 text-center text-gray-500">Loading...</div>
            ) : selected && (
              <>
                {/* Header */}
                <div className="p-5 border-b border-gray-800 flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-brand-gold/20 border border-brand-gold/40 flex items-center justify-center text-brand-gold font-bold text-lg flex-shrink-0">
                    {selected.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-xl">{selected.name}</h3>
                    <p className="text-sm text-gray-400">{selected.phone || ''}{selected.phone && selected.email ? ' · ' : ''}{selected.email || ''}</p>
                  </div>
                  <button onClick={() => setSelected(null)} className="text-gray-500 hover:text-white text-2xl self-start">×</button>
                </div>

                {/* Stats row */}
                <div className="grid grid-cols-3 gap-0 border-b border-gray-800">
                  <div className="p-4 text-center border-r border-gray-800">
                    <p className="text-brand-gold font-bold text-xl">${selected.totalSpend.toFixed(0)}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Total Spend</p>
                  </div>
                  <div className="p-4 text-center border-r border-gray-800">
                    <p className="text-white font-bold text-xl">{selected.appointments.length}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Appointments</p>
                  </div>
                  <div className="p-4 text-center">
                    <p className="text-white font-bold text-sm">{selected.lastVisit ? new Date(selected.lastVisit).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Last Visit</p>
                  </div>
                </div>

                {/* Appointment history */}
                <div className="overflow-y-auto flex-1">
                  <p className="text-xs text-gray-500 uppercase tracking-widest px-5 py-3">Appointment History</p>
                  {selected.appointments.length === 0 ? (
                    <p className="text-gray-600 text-sm text-center py-8">No appointments yet</p>
                  ) : (
                    <div className="space-y-0 divide-y divide-gray-800/60">
                      {selected.appointments.map(a => (
                        <div key={a.id} className="px-5 py-3 flex items-center gap-3">
                          <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: STATUS_COLORS[a.status] || '#555' }} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-white">{a.service.name}</p>
                            <p className="text-xs text-gray-500">
                              {new Date(a.startTime).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                              {' · '}{a.staff.name}
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-sm font-semibold text-brand-gold">${a.totalPrice}</p>
                            <p className="text-xs capitalize" style={{ color: STATUS_COLORS[a.status] || '#555' }}>{a.status}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Notes */}
                {selected.notes && (
                  <div className="px-5 py-3 border-t border-gray-800">
                    <p className="text-xs text-gray-500 mb-1">Notes</p>
                    <p className="text-sm text-gray-300">{selected.notes}</p>
                  </div>
                )}

                <div className="p-4 border-t border-gray-800 flex items-center justify-between">
                  <p className="text-xs text-gray-600">Client since {new Date(selected.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>
                  {!confirmDelete ? (
                    <button onClick={() => setConfirmDelete(true)} className="text-xs text-red-500 hover:text-red-400 border border-red-500/30 px-3 py-1 rounded-lg transition">
                      🗑 Delete
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-red-400">Are you sure?</span>
                      <button onClick={() => deleteClient(selected.id)} disabled={deleting} className="text-xs bg-red-700 text-white px-3 py-1 rounded-lg disabled:opacity-50">
                        {deleting ? '...' : 'Yes, delete'}
                      </button>
                      <button onClick={() => setConfirmDelete(false)} className="text-xs text-gray-500 hover:text-white px-2 py-1">Cancel</button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
