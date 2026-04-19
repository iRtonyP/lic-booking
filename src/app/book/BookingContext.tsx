'use client'
import { createContext, useContext, useState, ReactNode } from 'react'

type BookingData = {
  serviceId?: string
  serviceName?: string
  serviceDuration?: number
  servicePrice?: number
  staffId?: string
  staffName?: string
  date?: string
  time?: string
  clientName?: string
  clientEmail?: string
  clientPhone?: string
  notes?: string
}

type Ctx = {
  data: BookingData
  update: (d: Partial<BookingData>) => void
  reset: () => void
}

const BookingContext = createContext<Ctx>({ data: {}, update: () => {}, reset: () => {} })

export function BookingProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<BookingData>({})
  const update = (d: Partial<BookingData>) => setData((p) => ({ ...p, ...d }))
  const reset = () => setData({})
  return <BookingContext.Provider value={{ data, update, reset }}>{children}</BookingContext.Provider>
}

export const useBooking = () => useContext(BookingContext)
