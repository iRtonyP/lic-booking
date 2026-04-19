'use client'
import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'

const STATUS_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  active:   { bg: 'bg-green-500/15', text: 'text-green-400', label: 'Active' },
  depleted: { bg: 'bg-gray-500/15', text: 'text-gray-400', label: 'Depleted' },
  expired:  { bg: 'bg-red-500/15', text: 'text-red-400', label: 'Expired' },
  void:     { bg: 'bg-red-900/20', text: 'text-red-500', label: 'Void' },
  pending:  { bg: 'bg-yellow-500/15', text: 'text-yellow-400', label: 'Pending' },
}

function fmt(n: number) { return `$${n.toFixed(2)}` }
function fmtCard(n: string) { return `${n.slice(0,4)}-${n.slice(4,8)}-${n.slice(8,12)}-${n.slice(12,16)}` }

function CardDetailModal({ card, onClose, onRefresh }: { card: any; onClose: () => void; onRefresh: () => void }) {
  const [redeemAmount, setRedeemAmount] = useState('')
  const [redeemNote, setRedeemNote] = useState('')
  const [redeeming, setRedeeming] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const [currentCard, setCurrentCard] = useState(card)
  const [clearing, setClearing] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  const [deleteInput, setDeleteInput] = useState('')
  const [deleting, setDeleting] = useState(false)

  const inp = 'w-full bg-[#111] border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-brand-gold focus:outline-none'

  const refreshCard = async () => {
    const res = await fetch(`/api/gift-cards/lookup?card=${currentCard.cardNumber}`)
    if (res.ok) setCurrentCard(await res.json())
  }

  const handleRedeem = async () => {
    if (!redeemAmount || parseFloat(redeemAmount) <= 0) return
    setRedeeming(true); setError(''); setSuccess('')
    const res = await fetch('/api/gift-cards/redeem', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cardNumber: currentCard.cardNumber, amount: parseFloat(redeemAmount), note: redeemNote, redeemedBy: 'Admin' }),
    })
    const data = await res.json()
    if (res.ok) {
      setSuccess(`✓ Charged ${fmt(data.amountRedeemed)} · Remaining balance: ${fmt(data.remainingBalance)}`)
      setRedeemAmount(''); setRedeemNote('')
      await refreshCard(); onRefresh()
    } else {
      setError(data.error || 'Failed to process charge')
    }
    setRedeeming(false)
  }

  const handleClear = async () => {
    setClearing(true); setError('')
    const res = await fetch(`/api/admin/gift-cards/${currentCard.id}/void`, { method: 'POST' })
    const data = await res.json()
    if (res.ok) { await refreshCard(); onRefresh(); setConfirmClear(false) }
    else setError(data.error || 'Failed to void card')
    setClearing(false)
  }

  const handleDelete = async () => {
    if (deleteInput !== 'DELETE') return
    setDeleting(true)
    const res = await fetch(`/api/admin/gift-cards/${currentCard.id}`, { method: 'DELETE' })
    if (res.ok) { onRefresh(); onClose() }
    else { setError('Delete failed'); setDeleting(false) }
  }

  const pct = Math.round((currentCard.balance / currentCard.amount) * 100)
  const st = STATUS_STYLES[currentCard.status] || STATUS_STYLES.active

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-brand-secondary rounded-2xl border border-gray-700 w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-800">
          <div>
            <p className="font-mono text-lg font-bold text-white">{fmtCard(currentCard.cardNumber)}</p>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium mt-1 inline-block ${st.bg} ${st.text}`}>{st.label}</span>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white text-2xl leading-none">×</button>
        </div>

        <div className="p-5 space-y-5">
          {/* Balance display */}
          <div className="bg-[#111] rounded-xl p-4 text-center">
            <p className="text-xs text-gray-500 uppercase tracking-widest mb-1">Current Balance</p>
            <p className="text-4xl font-black text-brand-gold">{fmt(currentCard.balance)}</p>
            <p className="text-sm text-gray-500 mt-1">of {fmt(currentCard.amount)} original value</p>
            <div className="w-full bg-gray-800 rounded-full h-2 mt-3">
              <div className="bg-brand-gold rounded-full h-2 transition-all" style={{ width: `${pct}%` }} />
            </div>
            <p className="text-xs text-gray-600 mt-1">{pct}% remaining</p>
          </div>

          {/* Card info */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-gray-500 mb-0.5">Recipient</p>
              <p className="text-white font-medium">{currentCard.recipientName}</p>
              <p className="text-gray-400 text-xs">{currentCard.recipientEmail}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-0.5">Purchased By</p>
              <p className="text-white font-medium">{currentCard.purchaserName}</p>
              <p className="text-gray-400 text-xs">{new Date(currentCard.createdAt).toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-0.5">Expires</p>
              <p className="text-white">{new Date(currentCard.expiresAt).toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-0.5">Total Redeemed</p>
              <p className="text-white">{fmt(currentCard.amount - currentCard.balance)}</p>
            </div>
          </div>

          {/* Messages */}
          {success && <div className="bg-green-900/30 border border-green-500/30 rounded-lg p-3 text-green-400 text-sm">{success}</div>}
          {error && <div className="bg-red-900/30 border border-red-500/30 rounded-lg p-3 text-red-400 text-sm">{error}</div>}

          {/* Charge form */}
          {currentCard.status === 'active' && currentCard.balance > 0 && (
            <div className="border border-gray-700 rounded-xl p-4 space-y-3">
              <p className="text-sm font-bold text-white">💳 Charge Against Card</p>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Amount to Charge (max {fmt(currentCard.balance)})</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold">$</span>
                  <input className={inp + ' pl-7'} type="number" step="0.01" min="0.01" max={currentCard.balance}
                    placeholder="0.00" value={redeemAmount} onChange={e => setRedeemAmount(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Note (optional)</label>
                <input className={inp} placeholder="e.g. Full set acrylic, appointment #123..." value={redeemNote} onChange={e => setRedeemNote(e.target.value)} />
              </div>
              <div className="flex gap-2">
                {[25, 50, 75, 100].map(pct => {
                  const amt = ((currentCard.balance * pct) / 100).toFixed(2)
                  return <button key={pct} onClick={() => setRedeemAmount(amt)}
                    className="flex-1 text-xs border border-gray-700 py-1.5 rounded-lg text-gray-400 hover:text-white hover:border-gray-500 transition">{pct}%</button>
                })}
                <button onClick={() => setRedeemAmount(currentCard.balance.toFixed(2))}
                  className="flex-1 text-xs border border-brand-gold/40 py-1.5 rounded-lg text-brand-gold hover:bg-brand-gold/10 transition">Full</button>
              </div>
              <button onClick={handleRedeem} disabled={redeeming || !redeemAmount || parseFloat(redeemAmount) <= 0}
                className="w-full bg-green-700 hover:bg-green-600 text-white py-2.5 rounded-xl text-sm font-bold disabled:opacity-50 transition">
                {redeeming ? 'Processing...' : `Charge ${redeemAmount ? fmt(parseFloat(redeemAmount)) : ''}`}
              </button>
            </div>
          )}

          {/* Redemption history */}
          {currentCard.redemptions?.length > 0 && (
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-widest mb-2">Charge History</p>
              <div className="space-y-2">
                {currentCard.redemptions.map((r: any) => (
                  <div key={r.id} className="flex justify-between items-center text-sm bg-[#111] rounded-lg px-3 py-2">
                    <div>
                      <p className="text-gray-300">{r.note || 'No note'}</p>
                      <p className="text-xs text-gray-500">{new Date(r.createdAt).toLocaleDateString()} {r.redeemedBy ? `· ${r.redeemedBy}` : ''}</p>
                    </div>
                    <span className="text-red-400 font-bold">-{fmt(r.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Void / Clear */}
          {currentCard.status !== 'void' && currentCard.status !== 'depleted' && (
            <div className="border-t border-gray-800 pt-4">
              {!confirmClear ? (
                <button onClick={() => setConfirmClear(true)}
                  className="w-full border border-red-900/40 text-red-500 py-2 rounded-xl text-sm hover:bg-red-900/20 transition">
                  🚫 Clear / Void Card
                </button>
              ) : (
                <div className="bg-red-900/20 border border-red-500/30 rounded-xl p-4 text-center space-y-3">
                  <p className="text-red-400 text-sm font-medium">Void this card? This cannot be undone.</p>
                  <div className="flex gap-2">
                    <button onClick={() => setConfirmClear(false)} className="flex-1 border border-gray-700 text-gray-400 py-2 rounded-lg text-sm">Cancel</button>
                    <button onClick={handleClear} disabled={clearing}
                      className="flex-1 bg-red-700 text-white py-2 rounded-lg text-sm font-bold disabled:opacity-50">
                      {clearing ? 'Voiding...' : 'Yes, Void Card'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Delete */}
          <div className="border-t border-gray-800 pt-4">
            {!showDelete ? (
              <button onClick={() => setShowDelete(true)}
                className="w-full border border-red-950/50 text-red-700 py-2 rounded-xl text-xs hover:bg-red-950/20 transition">
                🗑 Delete from Database
              </button>
            ) : (
              <div className="bg-red-950/20 border border-red-700/30 rounded-xl p-4 space-y-3">
                <p className="text-red-400 text-sm font-medium text-center">⚠️ Permanently delete this card and all charge history?</p>
                <p className="text-gray-500 text-xs text-center">Type <span className="text-red-400 font-mono font-bold">DELETE</span> to confirm</p>
                <input
                  className="w-full bg-brand-bg border border-red-700/40 rounded-lg px-3 py-2 text-red-400 text-sm font-mono tracking-widest text-center focus:border-red-500 focus:outline-none"
                  placeholder="DELETE" value={deleteInput}
                  onChange={e => setDeleteInput(e.target.value.toUpperCase())} />
                <div className="flex gap-2">
                  <button onClick={() => { setShowDelete(false); setDeleteInput('') }}
                    className="flex-1 border border-gray-700 text-gray-400 py-2 rounded-lg text-sm">Cancel</button>
                  <button onClick={handleDelete} disabled={deleteInput !== 'DELETE' || deleting}
                    className="flex-1 bg-red-800 text-white py-2 rounded-lg text-sm font-bold disabled:opacity-40">
                    {deleting ? 'Deleting...' : 'Delete Forever'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function GiftCardsAdminPage() {
  const [cards, setCards] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [selectedCard, setSelectedCard] = useState<any>(null)

  const load = useCallback((q = '') => {
    setLoading(true)
    fetch(`/api/admin/gift-cards${q ? `?search=${encodeURIComponent(q)}` : ''}`)
      .then(r => r.json()).then(d => { setCards(Array.isArray(d) ? d : []); setLoading(false) })
  }, [])

  useEffect(() => { load() }, [load])
  useEffect(() => { const t = setTimeout(() => load(search), 300); return () => clearTimeout(t) }, [search, load])

  const openCard = async (c: any) => {
    const res = await fetch(`/api/gift-cards/lookup?card=${c.cardNumber}`)
    if (res.ok) setSelectedCard(await res.json())
  }

  const totalIssued = cards.reduce((s, c) => s + c.amount, 0)
  const totalBalance = cards.reduce((s, c) => s + c.balance, 0)
  const totalRedeemed = cards.reduce((s, c) => s + (c.amount - c.balance), 0)
  const activeCount = cards.filter(c => c.status === 'active').length

  return (
    <>
      {selectedCard && (
        <CardDetailModal card={selectedCard} onClose={() => setSelectedCard(null)} onRefresh={() => load(search)} />
      )}

      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Gift Cards</h2>
        <a href="/scan" target="_blank"
          className="border border-gray-700 text-gray-300 px-4 py-2 rounded-lg text-sm hover:border-brand-gold hover:text-brand-gold transition flex items-center gap-2">
          📷 Scanner
        </a>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Issued', value: fmt(totalIssued), sub: `${cards.length} cards` },
          { label: 'Outstanding Balance', value: fmt(totalBalance), sub: `${activeCount} active` },
          { label: 'Total Redeemed', value: fmt(totalRedeemed), sub: 'lifetime' },
          { label: 'Avg Card Value', value: cards.length ? fmt(totalIssued / cards.length) : '$0', sub: 'per card' },
        ].map(s => (
          <div key={s.label} className="bg-brand-secondary rounded-xl border border-gray-800 p-4">
            <p className="text-xs text-gray-500 mb-1">{s.label}</p>
            <p className="text-xl font-bold text-brand-gold">{s.value}</p>
            <p className="text-xs text-gray-600 mt-0.5">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Search + list */}
      <div className="relative mb-4">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">🔍</span>
        <input className="w-full bg-brand-secondary border border-gray-700 rounded-xl pl-9 pr-4 py-3 text-white text-sm focus:border-brand-gold focus:outline-none"
          placeholder="Search by card number, name, or email..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <div className="space-y-2">
        {loading ? <p className="text-gray-500 text-center py-8">Loading...</p> :
        cards.length === 0 ? <p className="text-gray-600 text-center py-8">No gift cards found</p> :
        cards.map(c => {
          const st = STATUS_STYLES[c.status] || STATUS_STYLES.active
          const pct = Math.round((c.balance / c.amount) * 100)
          return (
            <div key={c.id} onClick={() => openCard(c)}
              className="bg-brand-secondary rounded-xl border border-gray-800 p-4 cursor-pointer hover:border-brand-gold/40 hover:bg-[#181818] transition group">
              <div className="flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="font-mono text-sm font-bold text-white group-hover:text-brand-gold transition">{fmtCard(c.cardNumber)}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${st.bg} ${st.text}`}>{st.label}</span>
                  </div>
                  <p className="text-xs text-gray-500">{c.recipientName} · Purchased {new Date(c.createdAt).toLocaleDateString()} · Expires {new Date(c.expiresAt).toLocaleDateString()}</p>
                </div>
                <div className="text-right flex-shrink-0 flex items-center gap-3">
                  <div>
                    <p className="text-brand-gold font-bold">{fmt(c.balance)} <span className="text-gray-600 font-normal text-xs">/ {fmt(c.amount)}</span></p>
                    <p className="text-xs text-gray-500">{c.redemptions.length} charge{c.redemptions.length !== 1 ? 's' : ''}</p>
                  </div>
                  <span className="text-gray-600 group-hover:text-brand-gold transition">›</span>
                </div>
              </div>
              <div className="w-full bg-gray-800 rounded-full h-1 mt-3">
                <div className="bg-brand-gold rounded-full h-1" style={{ width: `${pct}%` }} />
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}
