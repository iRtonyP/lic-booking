'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useBooking } from '../BookingContext'
import StepIndicator from '../StepIndicator'
import { cn } from '@/lib/utils'
import { format, addDays, isBefore, startOfDay, startOfMonth, endOfMonth, eachDayOfInterval, getDay, addMonths, subMonths } from 'date-fns'

export default function DateTimePage() {
  const { data, update } = useBooking()
  const router = useRouter()
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [slots, setSlots] = useState<string[]>([])
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [currentMonth, setCurrentMonth] = useState(new Date())

  useEffect(() => {
    if (!data.serviceId || !data.staffId) { router.replace('/book/service'); return }
  }, [data, router])

  useEffect(() => {
    if (!selectedDate || !data.serviceId || !data.staffId) return
    setLoadingSlots(true)
    fetch(`/api/availability?serviceId=${data.serviceId}&staffId=${data.staffId}&date=${selectedDate}`)
      .then(r => r.json())
      .then(d => { setSlots(d.slots || []); setLoadingSlots(false) })
  }, [selectedDate, data.serviceId, data.staffId])

  const today = startOfDay(new Date())
  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd })
  const startPad = getDay(monthStart)

  const selectSlot = (time: string) => {
    update({ date: selectedDate!, time })
    router.push('/book/details')
  }

  return (
    <>
      <StepIndicator current={3} />
      <h2 className="text-2xl font-bold mb-6 text-center">Pick a Date & Time</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Calendar */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="text-gray-400 hover:text-white p-2">←</button>
            <span className="font-semibold">{format(currentMonth, 'MMMM yyyy')}</span>
            <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="text-gray-400 hover:text-white p-2">→</button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-sm mb-2">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
              <div key={d} className="text-gray-500 py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: startPad }).map((_, i) => <div key={`pad-${i}`} />)}
            {days.map(day => {
              const dateStr = format(day, 'yyyy-MM-dd')
              const isPast = isBefore(day, today)
              const isSunday = getDay(day) === 0
              const disabled = isPast || isSunday
              return (
                <button
                  key={dateStr}
                  disabled={disabled}
                  onClick={() => setSelectedDate(dateStr)}
                  className={cn(
                    'py-2 rounded-lg text-sm transition',
                    disabled && 'text-gray-700 cursor-not-allowed',
                    !disabled && 'hover:bg-brand-gold/20',
                    selectedDate === dateStr && 'bg-brand-gold text-black font-bold'
                  )}
                >
                  {format(day, 'd')}
                </button>
              )
            })}
          </div>
        </div>

        {/* Time slots */}
        <div>
          {!selectedDate ? (
            <p className="text-gray-500 text-center mt-10">Select a date to see available times</p>
          ) : loadingSlots ? (
            <p className="text-gray-500 text-center mt-10">Loading times...</p>
          ) : slots.length === 0 ? (
            <p className="text-gray-500 text-center mt-10">No available times on this date</p>
          ) : (
            <>
              <h3 className="font-semibold mb-4">Available Times</h3>
              <div className="grid grid-cols-3 gap-2">
                {slots.map(slot => (
                  <button
                    key={slot}
                    onClick={() => selectSlot(slot)}
                    className={cn(
                      'py-3 rounded-lg text-sm font-medium border transition',
                      data.time === slot && data.date === selectedDate
                        ? 'bg-brand-gold text-black border-brand-gold'
                        : 'border-gray-700 hover:border-brand-gold text-gray-300'
                    )}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  )
}
