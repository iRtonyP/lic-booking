'use client'
import { useState } from 'react'
import Link from 'next/link'

const AMOUNTS = [25, 50, 75, 100, 150, 200, 250, 500]

export default function GiftCardsPage() {
  const [step, setStep] = useState<'amount' | 'details'>('amount')
  const [amount, setAmount] = useState<number | null>(null)
  const [customAmount, setCustomAmount] = useState('')
  const [form, setForm] = useState({ purchaserName: '', purchaserEmail: '', recipientName: '', recipientEmail: '', message: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const selectedAmount = amount ?? (customAmount ? parseFloat(customAmount) : null)

  const handlePurchase = async () => {
    if (!selectedAmount || selectedAmount < 10) { setError('Minimum gift card amount is $10'); return }
    if (!form.purchaserName || !form.purchaserEmail || !form.recipientName || !form.recipientEmail) {
      setError('Please fill in all required fields'); return
    }
    setLoading(true); setError('')
    try {
      const res = await fetch('/api/gift-cards/create-checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: selectedAmount, ...form }),
      })
      const data = await res.json()
      if (data.url) window.location.href = data.url
      else setError(data.error || 'Failed to create checkout')
    } catch { setError('Something went wrong') }
    setLoading(false)
  }

  const inp = 'w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:border-brand-gold focus:outline-none placeholder-white/30'

  return (
    <div className="min-h-screen bg-brand-bg text-white">
      {/* Header */}
      <div className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <Link href="/" className="text-brand-gold font-black text-xl tracking-wider">LiC NAILS</Link>
        <Link href="/book" className="text-sm text-gray-400 hover:text-white transition">Book Appointment →</Link>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-12">
        {/* Hero */}
        <div className="text-center mb-12">
          <div className="text-5xl mb-4">🎁</div>
          <h1 className="text-3xl font-bold mb-3">Gift Cards</h1>
          <p className="text-gray-400 text-lg">Give the gift of luxury. Perfect for any occasion.</p>
          <p className="text-sm text-gray-600 mt-2">Valid for 3 years · Redeemable in-store · Partial redemptions allowed</p>
        </div>

        {step === 'amount' ? (
          <>
            {/* Amount selection */}
            <div className="mb-8">
              <h2 className="text-lg font-semibold mb-4">Select Amount</h2>
              <div className="grid grid-cols-4 gap-3 mb-4">
                {AMOUNTS.map(a => (
                  <button key={a} onClick={() => { setAmount(a); setCustomAmount('') }}
                    className={`py-4 rounded-xl text-lg font-bold border-2 transition ${amount === a && !customAmount ? 'bg-brand-gold text-black border-brand-gold' : 'bg-white/5 border-white/10 text-white hover:border-brand-gold/50'}`}>
                    ${a}
                  </button>
                ))}
              </div>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg">$</span>
                <input
                  type="number" min="10" max="2000"
                  className={inp + ' pl-8'}
                  placeholder="Custom amount (min $10)"
                  value={customAmount}
                  onChange={e => { setCustomAmount(e.target.value); setAmount(null) }}
                />
              </div>
            </div>

            {selectedAmount && selectedAmount >= 10 && (
              <div className="bg-brand-gold/10 border border-brand-gold/30 rounded-xl p-4 mb-6 flex items-center gap-3">
                <span className="text-brand-gold text-2xl font-bold">${selectedAmount}</span>
                <span className="text-gray-400 text-sm">gift card selected</span>
              </div>
            )}

            <button onClick={() => selectedAmount && selectedAmount >= 10 && setStep('details')}
              disabled={!selectedAmount || selectedAmount < 10}
              className="w-full bg-brand-gold text-black py-4 rounded-xl text-base font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-brand-gold/90 transition">
              Continue →
            </button>
          </>
        ) : (
          <>
            {/* Amount banner */}
            <div className="bg-brand-gold/10 border border-brand-gold/30 rounded-xl p-4 mb-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-brand-gold text-2xl font-bold">${selectedAmount}</span>
                <span className="text-gray-400 text-sm">gift card</span>
              </div>
              <button onClick={() => setStep('amount')} className="text-xs text-gray-500 hover:text-white">Change</button>
            </div>

            {/* Form */}
            <div className="space-y-6">
              <div>
                <h3 className="text-xs text-brand-gold uppercase tracking-widest mb-3">Your Details</h3>
                <div className="space-y-3">
                  <input className={inp} placeholder="Your Name *" value={form.purchaserName} onChange={e => setForm(p => ({...p, purchaserName: e.target.value}))} />
                  <input className={inp} type="email" placeholder="Your Email * (order confirmation)" value={form.purchaserEmail} onChange={e => setForm(p => ({...p, purchaserEmail: e.target.value}))} />
                </div>
              </div>
              <div>
                <h3 className="text-xs text-brand-gold uppercase tracking-widest mb-3">Recipient Details</h3>
                <div className="space-y-3">
                  <input className={inp} placeholder="Recipient's Name *" value={form.recipientName} onChange={e => setForm(p => ({...p, recipientName: e.target.value}))} />
                  <input className={inp} type="email" placeholder="Recipient's Email * (gift card delivered here)" value={form.recipientEmail} onChange={e => setForm(p => ({...p, recipientEmail: e.target.value}))} />
                </div>
              </div>
              <div>
                <h3 className="text-xs text-brand-gold uppercase tracking-widest mb-3">Personal Message (Optional)</h3>
                <textarea className={inp + ' resize-none'} rows={3} maxLength={200} placeholder="Add a personal message to include with the gift card..."
                  value={form.message} onChange={e => setForm(p => ({...p, message: e.target.value}))} />
                <p className="text-xs text-gray-600 mt-1 text-right">{form.message.length}/200</p>
              </div>
            </div>

            {error && <div className="bg-red-900/30 border border-red-500/40 rounded-xl p-3 text-red-400 text-sm mt-4">{error}</div>}

            <button onClick={handlePurchase} disabled={loading}
              className="w-full bg-brand-gold text-black py-4 rounded-xl text-base font-bold mt-6 disabled:opacity-50 hover:bg-brand-gold/90 transition">
              {loading ? 'Redirecting to checkout...' : `Pay $${selectedAmount} →`}
            </button>
            <p className="text-xs text-gray-600 text-center mt-3">Secured by Stripe · Your card details are never stored</p>
          </>
        )}

        {/* Info cards */}
        <div className="grid grid-cols-3 gap-4 mt-12">
          {[
            { icon: '📧', title: 'Instant Delivery', desc: 'Gift card emailed immediately after payment' },
            { icon: '💳', title: 'Partial Use', desc: 'Use any amount; remaining balance stays on card' },
            { icon: '⏳', title: '3-Year Validity', desc: 'Valid for 3 years from the date of purchase' },
          ].map(({ icon, title, desc }) => (
            <div key={title} className="text-center p-4 bg-white/3 rounded-xl border border-white/5">
              <div className="text-2xl mb-2">{icon}</div>
              <div className="text-xs font-semibold text-white mb-1">{title}</div>
              <div className="text-xs text-gray-500">{desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
