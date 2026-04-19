'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useBooking } from '../BookingContext'
import StepIndicator from '../StepIndicator'
import { cn } from '@/lib/utils'

type Staff = { id: string; name: string }

export default function StaffPage() {
  const [staff, setStaff] = useState<Staff[]>([])
  const [loading, setLoading] = useState(true)
  const { data, update } = useBooking()
  const router = useRouter()

  useEffect(() => {
    if (!data.serviceId) { router.replace('/book/service'); return }
    fetch('/api/staff').then(r => r.json()).then(d => { setStaff(d); setLoading(false) })
  }, [data.serviceId, router])

  const select = (id: string, name: string) => {
    update({ staffId: id, staffName: name })
    router.push('/book/datetime')
  }

  return (
    <>
      <StepIndicator current={2} />
      <h2 className="text-2xl font-bold mb-6 text-center">Choose Your Stylist</h2>

      {loading ? (
        <p className="text-center text-gray-500">Loading...</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-2xl mx-auto">
          <button
            onClick={() => select('any', 'No Preference')}
            className={cn(
              'p-6 rounded-xl border text-center transition hover:border-brand-gold',
              data.staffId === 'any' ? 'border-brand-gold bg-brand-secondary' : 'border-gray-800 bg-brand-secondary/50'
            )}
          >
            <div className="w-16 h-16 rounded-full bg-brand-gold/20 mx-auto mb-3 flex items-center justify-center text-2xl">✨</div>
            <h3 className="font-semibold">No Preference</h3>
            <p className="text-sm text-gray-400 mt-1">First available</p>
          </button>

          {staff.map(s => (
            <button
              key={s.id}
              onClick={() => select(s.id, s.name)}
              className={cn(
                'p-6 rounded-xl border text-center transition hover:border-brand-gold',
                data.staffId === s.id ? 'border-brand-gold bg-brand-secondary' : 'border-gray-800 bg-brand-secondary/50'
              )}
            >
              <div className="w-16 h-16 rounded-full bg-brand-purple/30 mx-auto mb-3 flex items-center justify-center text-2xl font-bold text-brand-gold">
                {s.name[0]}
              </div>
              <h3 className="font-semibold">{s.name}</h3>
            </button>
          ))}
        </div>
      )}
    </>
  )
}
