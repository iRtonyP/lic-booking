'use client'
import { BookingProvider } from './BookingContext'

export default function BookLayout({ children }: { children: React.ReactNode }) {
  return (
    <BookingProvider>
      <div className="min-h-screen bg-brand-bg">
        <header className="border-b border-gray-800 py-4 px-6">
          <h1 className="text-xl font-bold">
            <span className="text-brand-gold">LiC</span> Nails
          </h1>
        </header>
        <main className="max-w-4xl mx-auto px-4 py-8">{children}</main>
      </div>
    </BookingProvider>
  )
}
