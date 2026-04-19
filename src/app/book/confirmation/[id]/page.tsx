'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { formatPrice } from '@/lib/utils'

type Appt = { id: string; startTime: string; status: string; totalPrice: number; notes: string | null; service: { name: string }; staff: { name: string }; client: { name: string } }

export default function ConfirmationPage() {
  const { id } = useParams()
  const [appt, setAppt] = useState<Appt | null>(null)

  useEffect(() => {
    fetch(`/api/appointments/${id}`).then(r => r.json()).then(setAppt)
  }, [id])

  if (!appt) return <p className="text-center text-gray-500 mt-20">Loading...</p>

  const dt = new Date(appt.startTime)

  return (
    <div className="max-w-lg mx-auto text-center mt-10">
      <div className="w-20 h-20 bg-brand-gold/20 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl">✓</div>
      <h2 className="text-3xl font-bold mb-2">Booking Request Received!</h2>
      <p className="text-gray-400 mb-8">We&apos;ll confirm your appointment shortly.</p>

      <div className="bg-brand-secondary rounded-xl p-6 border border-gray-800 text-left space-y-3 text-sm mb-8">
        <div className="flex justify-between"><span className="text-gray-400">Reference</span><span className="font-mono text-brand-gold">{appt.id.slice(-8).toUpperCase()}</span></div>
        <div className="flex justify-between"><span className="text-gray-400">Service</span><span>{appt.service.name}</span></div>
        <div className="flex justify-between"><span className="text-gray-400">Stylist</span><span>{appt.staff.name}</span></div>
        <div className="flex justify-between"><span className="text-gray-400">Date</span><span>{dt.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span></div>
        <div className="flex justify-between"><span className="text-gray-400">Time</span><span>{dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span></div>
        <hr className="border-gray-700" />
        <div className="flex justify-between font-bold"><span>Total</span><span className="text-brand-gold">{formatPrice(appt.totalPrice)}</span></div>
      </div>

      <p className="text-gray-400 text-sm mb-6">Questions? Call or text us at <span className="text-brand-gold">(555) 123-4567</span></p>

      <Link href="/book" className="text-brand-gold hover:underline text-sm">Book another appointment</Link>
    </div>
  )
}
