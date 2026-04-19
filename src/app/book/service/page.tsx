'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useBooking } from '../BookingContext'
import StepIndicator from '../StepIndicator'
import { formatPrice, formatDuration, cn } from '@/lib/utils'

type Service = { id: string; name: string; duration: number; price: number; category: string | null; color: string | null }

const CATEGORY_ORDER = ['Acrylic', 'Gel', 'Manicure', 'Pedicure', 'Add-On']
const FILTER_TABS = ['All', ...CATEGORY_ORDER]

export default function ServicePage() {
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('All')
  const { data, update } = useBooking()
  const router = useRouter()

  useEffect(() => {
    fetch('/api/services').then(r => r.json()).then(d => { setServices(d); setLoading(false) })
  }, [])

  const select = (s: Service) => {
    update({ serviceId: s.id, serviceName: s.name, serviceDuration: s.duration, servicePrice: s.price })
    router.push('/book/staff')
  }

  // Group services by category in defined order
  const grouped: { category: string; items: Service[] }[] = CATEGORY_ORDER.map(cat => ({
    category: cat,
    items: services.filter(s => s.category === cat),
  })).filter(g => g.items.length > 0)

  // For single-category filter: flat list
  const singleFiltered = services.filter(s => s.category === filter)

  return (
    <>
      <StepIndicator current={1} />
      <h2 className="text-2xl font-bold mb-6 text-center">Choose a Service</h2>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2 justify-center mb-8">
        {FILTER_TABS.map(c => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            className={cn(
              'px-4 py-2 rounded-full text-sm border transition',
              filter === c
                ? 'bg-brand-gold text-black border-brand-gold'
                : 'border-gray-600 text-gray-400 hover:border-brand-gold'
            )}
          >
            {c}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-center text-gray-500">Loading services...</p>
      ) : filter === 'All' ? (
        /* Grouped view — category sections */
        <div className="space-y-10">
          {grouped.map(({ category, items }) => (
            <div key={category}>
              {/* Section header */}
              <div className="flex items-center gap-3 mb-4">
                <h3 className="text-brand-gold font-semibold text-sm uppercase tracking-widest">{category}</h3>
                <div className="flex-1 h-px bg-gray-800" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {items.map(s => (
                  <ServiceCard key={s.id} s={s} selected={data.serviceId === s.id} onSelect={select} />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Single category flat grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {singleFiltered.map(s => (
            <ServiceCard key={s.id} s={s} selected={data.serviceId === s.id} onSelect={select} />
          ))}
        </div>
      )}
    </>
  )
}

function ServiceCard({ s, selected, onSelect }: { s: Service; selected: boolean; onSelect: (s: Service) => void }) {
  return (
    <button
      onClick={() => onSelect(s)}
      className={cn(
        'p-5 rounded-xl border text-left transition hover:border-brand-gold hover:bg-brand-secondary w-full',
        selected ? 'border-brand-gold bg-brand-secondary' : 'border-gray-800 bg-brand-secondary/50'
      )}
    >
      <div className="flex justify-between items-start mb-1">
        <h3 className="font-semibold text-sm leading-snug pr-2">{s.name}</h3>
        <span className="text-brand-gold font-bold text-sm whitespace-nowrap">{formatPrice(s.price)}</span>
      </div>
      <p className="text-xs text-gray-500">{formatDuration(s.duration)}</p>
    </button>
  )
}
