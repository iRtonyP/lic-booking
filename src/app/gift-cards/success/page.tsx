'use client'
export const dynamic = "force-dynamic"
import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'

function GiftCardSuccessInner() {
  const params = useSearchParams()
  const sessionId = params.get('session_id')
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')

  useEffect(() => {
    if (sessionId) setStatus('success')
    else setStatus('error')
  }, [sessionId])

  if (status === 'loading') return <div className="min-h-screen bg-brand-bg flex items-center justify-center text-gray-400">Processing...</div>
  return (
    <div className="min-h-screen bg-brand-bg text-white flex items-center justify-center px-6">
      <div className="max-w-lg w-full text-center">
        <div className="text-6xl mb-6">🎉</div>
        <h1 className="text-3xl font-bold mb-4">Gift Card Sent!</h1>
        <p className="text-gray-400 text-lg mb-2">
          Your gift card is on its way. The recipient will receive an email with their card number, QR code, and barcode.
        </p>
        <p className="text-gray-500 text-sm mb-8">
          You'll also receive a confirmation email with the order details.
        </p>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-8">
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <div className="text-gray-500 mb-1">QR Code</div>
              <div className="text-green-400">✓ Included</div>
            </div>
            <div>
              <div className="text-gray-500 mb-1">Barcode</div>
              <div className="text-green-400">✓ Included</div>
            </div>
            <div>
              <div className="text-gray-500 mb-1">Card Number</div>
              <div className="text-green-400">✓ Included</div>
            </div>
          </div>
        </div>

        <div className="flex gap-3 justify-center">
          <Link href="/gift-cards" className="bg-brand-gold text-black px-6 py-3 rounded-xl font-bold hover:bg-brand-gold/90 transition">
            Buy Another
          </Link>
          <Link href="/book" className="border border-gray-700 text-gray-400 px-6 py-3 rounded-xl hover:text-white transition">
            Book Appointment
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function GiftCardSuccess() {
  return <Suspense fallback={<div className="min-h-screen bg-brand-bg flex items-center justify-center text-gray-400">Loading...</div>}><GiftCardSuccessInner /></Suspense>
}
