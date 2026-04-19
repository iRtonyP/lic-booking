'use client'
import { useEffect, useState } from 'react'
import { formatPrice, formatDuration } from '@/lib/utils'

export default function ServicesPage() {
  const [services, setServices] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', duration: 30, price: 0, category: '', description: '' })
  const [editId, setEditId] = useState<string | null>(null)

  const load = () => { fetch('/api/admin/services').then(r => r.json()).then(d => { setServices(d); setLoading(false) }) }
  useEffect(load, [])

  const save = async () => {
    const url = editId ? `/api/admin/services/${editId}` : '/api/admin/services'
    const method = editId ? 'PATCH' : 'POST'
    await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    setShowForm(false)
    setEditId(null)
    setForm({ name: '', duration: 30, price: 0, category: '', description: '' })
    load()
  }

  const toggleActive = async (id: string, isActive: boolean) => {
    await fetch(`/api/admin/services/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !isActive }),
    })
    load()
  }

  const edit = (s: any) => {
    setForm({ name: s.name, duration: s.duration, price: s.price, category: s.category || '', description: s.description || '' })
    setEditId(s.id)
    setShowForm(true)
  }

  const inputClass = 'w-full bg-brand-bg border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-brand-gold focus:outline-none'

  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Services</h2>
        <button onClick={() => { setShowForm(true); setEditId(null); setForm({ name: '', duration: 30, price: 0, category: '', description: '' }) }} className="bg-brand-gold text-black px-4 py-2 rounded-lg text-sm font-semibold">+ Add Service</button>
      </div>

      {showForm && (
        <div className="bg-brand-secondary rounded-xl border border-gray-800 p-4 mb-6 grid grid-cols-2 gap-3">
          <input className={inputClass} placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          <input className={inputClass} placeholder="Category" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} />
          <input className={inputClass} type="number" placeholder="Duration (min)" value={form.duration} onChange={e => setForm({ ...form, duration: +e.target.value })} />
          <input className={inputClass} type="number" placeholder="Price" value={form.price} onChange={e => setForm({ ...form, price: +e.target.value })} />
          <textarea className={`${inputClass} col-span-2`} placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          <div className="col-span-2 flex gap-2">
            <button onClick={save} className="bg-brand-gold text-black px-4 py-2 rounded-lg text-sm font-semibold">{editId ? 'Update' : 'Create'}</button>
            <button onClick={() => setShowForm(false)} className="border border-gray-600 px-4 py-2 rounded-lg text-sm text-gray-400">Cancel</button>
          </div>
        </div>
      )}

      {loading ? <p className="text-gray-500">Loading...</p> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-gray-800 text-left text-gray-400">
              <th className="pb-3">Name</th><th className="pb-3">Category</th><th className="pb-3">Duration</th><th className="pb-3">Price</th><th className="pb-3">Active</th><th className="pb-3">Actions</th>
            </tr></thead>
            <tbody>
              {services.map(s => (
                <tr key={s.id} className="border-b border-gray-800/50">
                  <td className="py-3 font-medium">{s.name}</td>
                  <td className="py-3 text-gray-400">{s.category || '-'}</td>
                  <td className="py-3 text-gray-400">{formatDuration(s.duration)}</td>
                  <td className="py-3 text-brand-gold">{formatPrice(s.price)}</td>
                  <td className="py-3">
                    <button onClick={() => toggleActive(s.id, s.isActive)} className={`text-xs px-2 py-1 rounded-full ${s.isActive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                      {s.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="py-3"><button onClick={() => edit(s)} className="text-xs text-brand-gold hover:underline">Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
