'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useBooking } from '../BookingContext'
import StepIndicator from '../StepIndicator'
import { formatPrice, formatDuration } from '@/lib/utils'

export default function DetailsPage() {
  const { data, update } = useBooking()
  const router = useRouter()
  const [name, setName] = useState(data.clientName || '')
  const [email, setEmail] = useState(data.clientEmail || '')
  const [phone, setPhone] = useState(data.clientPhone || '')
  const [notes, setNotes] = useState(data.notes || '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    if (!name || !email || !phone) { setError('Please fill in all required fields'); return }
    if (!data.serviceId || !data.staffId || !data.date || !data.time) { router.replace('/book/service'); return }

    setSubmitting(true)
    setError('')
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: data.serviceId,
          staffId: data.staffId,
          date: data.date,
          time: data.time,
          clientName: name,
          clientEmail: email,
          clientPhone: phone,
          notes,
        }),
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error || 'Booking failed')
      router.push(`/book/confirmation/${result.id}`)
    } catch (e: any) {
      setError(e.message)
      setSubmitting(false)
    }
  }

  const inputClass = 'w-full bg-brand-secondary border border-gray-700 rounded-lg px-4 py-3 text-white focus:border-brand-gold focus:outline-none transition'

  return (
    <>
      <StepIndicator current={4} />
      <h2 className="text-2xl font-bold mb-6 text-center">Your Details</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Name *</label>
            <input className={inputClass} value={name} onChange={e => setName(e.target.value)} placeholder="Your name" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Email *</label>
            <input className={inputClass} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Phone *</label>
            <input className={inputClass} type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="(555) 123-4567" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Special Requests</label>
            <textarea className={inputClass} value={notes} onChange={e => setNotes(e.target.value)} rows={3} placeholder="Any special requests..." />
          </div>
        </div>

        <div className="bg-brand-secondary rounded-xl p-6 border border-gray-800 h-fit">
          <h3 className="font-semibold text-lg mb-4 text-brand-gold">Booking Summary</h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-gray-400">Service</span><span>{data.serviceName}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Duration</span><span>{data.serviceDuration ? formatDuration(data.serviceDuration) : '-'}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Stylist</span><span>{data.staffName}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Date</span><span>{data.date}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Time</span><span>{data.time}</span></div>
            <hr className="border-gray-700" />
            <div className="flex justify-between font-bold text-lg"><span>Total</span><span className="text-brand-gold">{data.servicePrice ? formatPrice(data.servicePrice) : '-'}</span></div>
          </div>

          {error && <p className="text-red-400 text-sm mt-4">{error}</p>}

          <button
            onClick={submit}
            disabled={submitting}
            className="w-full mt-6 bg-brand-gold text-black font-semibold py-3 rounded-lg hover:bg-brand-gold/90 transition disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Request Appointment'}
          </button>
        </div>
      </div>
    </>
  )
}
