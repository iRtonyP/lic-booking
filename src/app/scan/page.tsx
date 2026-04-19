'use client'
export const dynamic = "force-dynamic"
import { SessionProvider } from 'next-auth/react'
import { useEffect, useRef, useState, useCallback } from 'react'
import { useSession, signIn } from 'next-auth/react'

function fmt(n: number) { return `$${n.toFixed(2)}` }
function fmtCard(n: string) { return n.length === 16 ? `${n.slice(0,4)}-${n.slice(4,8)}-${n.slice(8,12)}-${n.slice(12,16)}` : n }

const STATUS_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  active:   { bg: '#14532d', text: '#4ade80', label: 'Active' },
  depleted: { bg: '#1f2937', text: '#9ca3af', label: 'Depleted' },
  expired:  { bg: '#450a0a', text: '#f87171', label: 'Expired' },
  void:     { bg: '#1c0606', text: '#ef4444', label: 'Void' },
}

// ---------- Login ----------
function LoginScreen() {
  const [email, setEmail] = useState('admin@licnails.com')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const inp = 'w-full bg-[#111] border border-gray-700 rounded-xl px-4 py-3.5 text-white text-base focus:border-[#C9A96E] focus:outline-none'

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError('')
    const res = await signIn('credentials', { email, password, redirect: false })
    if (res?.error) { setError('Invalid credentials'); setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-black text-[#C9A96E] tracking-widest">LiC NAILS</h1>
          <p className="text-gray-500 text-sm mt-2">Gift Card Scanner</p>
        </div>
        <form onSubmit={handleLogin} className="space-y-4">
          <input className={inp} type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} autoCapitalize="none" autoCorrect="off" />
          <input className={inp} type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
          {error && <p className="text-red-400 text-sm text-center">{error}</p>}
          <button type="submit" disabled={loading}
            className="w-full bg-[#C9A96E] text-black font-bold py-4 rounded-xl text-base disabled:opacity-50 mt-2">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  )
}

// ---------- Card Detail ----------
function CardDetail({ card, onBack, onCharged, onDeleted }: { card: any; onBack: () => void; onCharged: (u: any) => void; onDeleted: () => void }) {
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const [currentCard, setCurrentCard] = useState(card)
  const [confirmVoid, setConfirmVoid] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  const [deleteInput, setDeleteInput] = useState('')
  const [deleting, setDeleting] = useState(false)

  const st = STATUS_STYLES[currentCard.status] || STATUS_STYLES.active
  const pct = Math.round((currentCard.balance / currentCard.amount) * 100)
  const inp = 'w-full bg-[#111] border border-gray-700 rounded-xl px-4 py-3.5 text-white text-base focus:border-[#C9A96E] focus:outline-none'

  const refreshCard = async () => {
    const res = await fetch(`/api/gift-cards/lookup?card=${currentCard.cardNumber}`)
    if (res.ok) { const u = await res.json(); setCurrentCard(u); onCharged(u) }
  }

  const handleCharge = async () => {
    const amt = parseFloat(amount)
    if (!amt || amt <= 0) return
    setLoading(true); setError(''); setSuccess('')
    const res = await fetch('/api/gift-cards/redeem', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cardNumber: currentCard.cardNumber, amount: amt, note, redeemedBy: 'Scanner' }),
    })
    const data = await res.json()
    if (res.ok) { setSuccess(`✓ Charged ${fmt(data.amountRedeemed)} · New balance: ${fmt(data.remainingBalance)}`); setAmount(''); setNote(''); await refreshCard() }
    else setError(data.error || 'Charge failed')
    setLoading(false)
  }

  const handleVoid = async () => {
    const res = await fetch(`/api/admin/gift-cards/${currentCard.id}/void`, { method: 'POST' })
    if (res.ok) { await refreshCard(); setConfirmVoid(false) }
  }

  const handleDelete = async () => {
    if (deleteInput !== 'DELETE') return
    setDeleting(true)
    const res = await fetch(`/api/admin/gift-cards/${currentCard.id}`, { method: 'DELETE' })
    if (res.ok) onDeleted()
    else { setError('Delete failed'); setDeleting(false) }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white pb-12">
      <div className="flex items-center gap-3 px-4 pt-12 pb-4">
        <button onClick={onBack} className="text-gray-400 text-3xl leading-none">‹</button>
        <div>
          <p className="font-mono text-lg font-bold">{fmtCard(currentCard.cardNumber)}</p>
          <span style={{ background: st.bg, color: st.text }} className="text-xs px-2 py-0.5 rounded-full font-medium inline-block mt-0.5">{st.label}</span>
        </div>
      </div>

      {/* Balance */}
      <div className="mx-4 bg-[#111] rounded-2xl p-6 text-center mb-4 border border-gray-800">
        <p className="text-xs text-gray-500 uppercase tracking-widest mb-1">Balance</p>
        <p className="text-5xl font-black text-[#C9A96E]">{fmt(currentCard.balance)}</p>
        <p className="text-sm text-gray-500 mt-1">of {fmt(currentCard.amount)} original</p>
        <div className="w-full bg-gray-800 rounded-full h-2 mt-4">
          <div className="bg-[#C9A96E] rounded-full h-2 transition-all" style={{ width: `${pct}%` }} />
        </div>
        <p className="text-xs text-gray-600 mt-1">{pct}% remaining</p>
      </div>

      {/* Info */}
      <div className="mx-4 bg-[#111] rounded-2xl p-4 mb-4 border border-gray-800 grid grid-cols-2 gap-3 text-sm">
        {[['Recipient', currentCard.recipientName], ['Purchased By', currentCard.purchaserName],
          ['Expires', new Date(currentCard.expiresAt).toLocaleDateString()],
          ['Total Charged', fmt(currentCard.amount - currentCard.balance)]].map(([k, v]) => (
          <div key={k}><p className="text-gray-500 text-xs">{k}</p><p className="text-white font-medium">{v}</p></div>
        ))}
      </div>

      {success && <div className="mx-4 mb-4 bg-green-900/30 border border-green-500/30 rounded-xl p-4 text-green-400 text-sm">{success}</div>}
      {error && <div className="mx-4 mb-4 bg-red-900/30 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">{error}</div>}

      {/* Charge */}
      {currentCard.status === 'active' && currentCard.balance > 0 && (
        <div className="mx-4 bg-[#111] rounded-2xl p-5 mb-4 border border-gray-800 space-y-4">
          <p className="font-bold">💳 Charge Card</p>
          <div className="grid grid-cols-5 gap-2">
            {[25, 50, 75, 100].map(p => (
              <button key={p} onClick={() => setAmount(((currentCard.balance * p) / 100).toFixed(2))}
                className="py-2.5 rounded-xl text-sm border border-gray-700 text-gray-400 hover:border-[#C9A96E] hover:text-[#C9A96E] transition col-span-1">{p}%</button>
            ))}
            <button onClick={() => setAmount(currentCard.balance.toFixed(2))}
              className="py-2.5 rounded-xl text-sm border border-[#C9A96E]/40 text-[#C9A96E] hover:bg-[#C9A96E]/10 transition col-span-1">Full</button>
          </div>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xl">$</span>
            <input className={inp + ' pl-8 text-2xl font-bold'} type="number" step="0.01" min="0.01" max={currentCard.balance}
              inputMode="decimal" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} />
          </div>
          <input className={inp} placeholder="Note (optional)" value={note} onChange={e => setNote(e.target.value)} />
          <button onClick={handleCharge} disabled={loading || !amount || parseFloat(amount) <= 0}
            className="w-full bg-green-700 hover:bg-green-600 text-white py-4 rounded-xl font-bold text-lg disabled:opacity-50 transition">
            {loading ? 'Processing...' : `Charge ${amount ? fmt(parseFloat(amount)) : ''}`}
          </button>
        </div>
      )}

      {/* History */}
      {currentCard.redemptions?.length > 0 && (
        <div className="mx-4 bg-[#111] rounded-2xl p-4 mb-4 border border-gray-800">
          <p className="text-xs text-gray-500 uppercase tracking-widest mb-3">Charge History</p>
          <div className="space-y-2">
            {currentCard.redemptions.map((r: any) => (
              <div key={r.id} className="flex justify-between items-center text-sm">
                <div>
                  <p className="text-gray-300">{r.note || 'No note'}</p>
                  <p className="text-xs text-gray-600">{new Date(r.createdAt).toLocaleDateString()}</p>
                </div>
                <span className="text-red-400 font-bold">-{fmt(r.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Void */}
      {currentCard.status !== 'void' && (
        <div className="mx-4 mb-3">
          {!confirmVoid ? (
            <button onClick={() => setConfirmVoid(true)} className="w-full border border-red-900/40 text-red-500 py-3 rounded-xl text-sm hover:bg-red-900/20 transition">
              🚫 Void This Card
            </button>
          ) : (
            <div className="bg-red-900/20 border border-red-500/30 rounded-xl p-4 text-center space-y-3">
              <p className="text-red-400 text-sm">Void this card? Cannot be undone.</p>
              <div className="flex gap-3">
                <button onClick={() => setConfirmVoid(false)} className="flex-1 border border-gray-700 text-gray-400 py-2.5 rounded-xl text-sm">Cancel</button>
                <button onClick={handleVoid} className="flex-1 bg-red-700 text-white py-2.5 rounded-xl font-bold text-sm">Void Card</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Delete */}
      <div className="mx-4">
        {!showDelete ? (
          <button onClick={() => setShowDelete(true)} className="w-full border border-red-950/60 text-red-700 py-3 rounded-xl text-xs hover:bg-red-950/30 transition">
            🗑 Delete from Database
          </button>
        ) : (
          <div className="bg-red-950/30 border border-red-700/30 rounded-xl p-4 space-y-3">
            <p className="text-red-400 text-sm font-medium text-center">⚠️ Permanently delete this card and all charge history?</p>
            <p className="text-gray-500 text-xs text-center">Type <span className="text-red-400 font-mono font-bold">DELETE</span> to confirm</p>
            <input className={inp + ' text-center font-mono tracking-widest font-bold'} placeholder="DELETE"
              value={deleteInput} onChange={e => setDeleteInput(e.target.value.toUpperCase())} autoCapitalize="characters" />
            <div className="flex gap-3">
              <button onClick={() => { setShowDelete(false); setDeleteInput('') }} className="flex-1 border border-gray-700 text-gray-400 py-2.5 rounded-xl text-sm">Cancel</button>
              <button onClick={handleDelete} disabled={deleteInput !== 'DELETE' || deleting}
                className="flex-1 bg-red-800 text-white py-2.5 rounded-xl font-bold text-sm disabled:opacity-40">
                {deleting ? 'Deleting...' : 'Delete Forever'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ---------- Scanner ----------
function Scanner({ onCardFound }: { onCardFound: (card: any) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number>(0)
  const [scanning, setScanning] = useState(false)
  const [manualInput, setManualInput] = useState('')
  const [looking, setLooking] = useState(false)
  const [error, setError] = useState('')
  const [scanError, setScanError] = useState('')
  const [scanStatus, setScanStatus] = useState('')

  const lookupCard = useCallback(async (num: string) => {
    const clean = num.replace(/-/g, '').trim()
    if (clean.length < 10) return
    setLooking(true); setError('')
    const res = await fetch(`/api/gift-cards/lookup?card=${clean}`)
    const data = await res.json()
    if (res.ok) onCardFound(data)
    else setError(data.error || 'Card not found')
    setLooking(false)
  }, [onCardFound])

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setScanning(false); setScanStatus('')
  }, [])

  const startCamera = useCallback(async () => {
    setScanError(''); setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setScanning(true)
      setScanStatus('Scanning...')

      // Load jsQR dynamically
      const jsQR = (await import('jsqr')).default

      const tick = () => {
        const video = videoRef.current
        const canvas = canvasRef.current
        if (!video || !canvas || video.readyState < 2) { rafRef.current = requestAnimationFrame(tick); return }

        const ctx = canvas.getContext('2d')!
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'dontInvert' })

        if (code?.data) {
          const digits = code.data.replace(/[^0-9]/g, '')
          if (digits.length === 16) {
            stopCamera()
            lookupCard(digits)
            return
          }
        }

        // Also try BarcodeDetector if available (Android Chrome)
        if ('BarcodeDetector' in window) {
          const detector = new (window as any).BarcodeDetector({ formats: ['qr_code', 'code_128', 'code_39', 'ean_13'] })
          detector.detect(video).then((codes: any[]) => {
            for (const c of codes) {
              const digits = c.rawValue.replace(/[^0-9]/g, '')
              if (digits.length === 16) { stopCamera(); lookupCard(digits); return }
            }
          }).catch(() => {})
        }

        rafRef.current = requestAnimationFrame(tick)
      }
      rafRef.current = requestAnimationFrame(tick)
    } catch (err: any) {
      const msg = err?.message || ''
      setScanError(
        msg.includes('NotAllowed') || msg.includes('Permission')
          ? 'Camera permission denied. Go to Settings → Safari → Camera and allow access.'
          : msg.includes('NotFound')
          ? 'No camera found on this device.'
          : 'Camera unavailable. Enter card number manually below.'
      )
    }
  }, [lookupCard, stopCamera])

  useEffect(() => () => { stopCamera() }, [stopCamera])

  const inp = 'w-full bg-[#111] border border-gray-700 rounded-xl px-4 py-4 text-white text-lg font-mono tracking-widest focus:border-[#C9A96E] focus:outline-none text-center'

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <div className="text-center pt-14 pb-6 px-4">
        <h1 className="text-3xl font-black text-[#C9A96E] tracking-widest">LiC NAILS</h1>
        <p className="text-gray-400 text-sm mt-1">Gift Card Scanner</p>
      </div>

      {/* Camera area */}
      <div className="mx-4 mb-6">
        <div className={`rounded-2xl overflow-hidden border border-gray-700 relative bg-black ${scanning ? 'block' : 'hidden'}`}
          style={{ aspectRatio: '4/3' }}>
          <video ref={videoRef} className="w-full h-full object-cover" playsInline muted autoPlay />
          <canvas ref={canvasRef} className="hidden" />
          {/* Scan overlay */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="relative w-52 h-52">
              {/* Corner brackets */}
              {[['top-0 left-0 border-t-2 border-l-2','rounded-tl-lg'],
                ['top-0 right-0 border-t-2 border-r-2','rounded-tr-lg'],
                ['bottom-0 left-0 border-b-2 border-l-2','rounded-bl-lg'],
                ['bottom-0 right-0 border-b-2 border-r-2','rounded-br-lg']].map(([pos, r], i) => (
                <div key={i} className={`absolute w-8 h-8 border-[#C9A96E] ${pos} ${r}`} />
              ))}
            </div>
          </div>
          {scanStatus && <p className="absolute bottom-3 left-0 right-0 text-center text-xs text-gray-300 bg-black/40 py-1">{scanStatus}</p>}
          <button onClick={stopCamera}
            className="absolute top-3 right-3 bg-black/70 text-white rounded-full w-9 h-9 flex items-center justify-center z-10">✕</button>
        </div>

        {!scanning && (
          <button onClick={startCamera}
            className="w-full bg-[#111] border-2 border-dashed border-gray-700 rounded-2xl py-14 flex flex-col items-center gap-3 hover:border-[#C9A96E]/50 transition active:scale-95">
            <span className="text-5xl">📷</span>
            <span className="text-gray-300 text-base font-medium">Tap to scan</span>
            <span className="text-gray-600 text-xs">QR code or barcode</span>
          </button>
        )}
        {scanError && <p className="text-yellow-400 text-sm text-center mt-3 px-2">{scanError}</p>}
      </div>

      {/* Divider */}
      <div className="flex items-center gap-3 mx-4 mb-5">
        <div className="flex-1 h-px bg-gray-800" />
        <span className="text-gray-600 text-xs uppercase tracking-widest">or enter manually</span>
        <div className="flex-1 h-px bg-gray-800" />
      </div>

      {/* Manual */}
      <div className="mx-4 space-y-4">
        <input className={inp} type="text" placeholder="XXXX-XXXX-XXXX-XXXX" maxLength={19}
          value={manualInput} inputMode="numeric"
          onChange={e => {
            const digits = e.target.value.replace(/[^0-9]/g, '').slice(0, 16)
            setManualInput(digits.replace(/(\d{4})(?=\d)/g, '$1-'))
          }}
          onKeyDown={e => e.key === 'Enter' && lookupCard(manualInput)} />
        {error && <div className="bg-red-900/30 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm text-center">{error}</div>}
        <button onClick={() => lookupCard(manualInput)} disabled={looking || manualInput.replace(/-/g,'').length < 16}
          className="w-full bg-[#C9A96E] text-black font-bold py-4 rounded-xl text-base disabled:opacity-40 transition active:scale-95">
          {looking ? 'Looking up...' : 'Look Up Card'}
        </button>
      </div>
    </div>
  )
}

// ---------- Main ----------
function ScanPageInner() {
  const { data: session, status } = useSession()
  const [foundCard, setFoundCard] = useState<any>(null)

  if (status === 'loading') return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
      <div className="text-[#C9A96E] text-lg animate-pulse">Loading...</div>
    </div>
  )
  if (!session) return <LoginScreen />
  if (foundCard) return <CardDetail card={foundCard} onBack={() => setFoundCard(null)} onCharged={setFoundCard} onDeleted={() => setFoundCard(null)} />
  return <Scanner onCardFound={setFoundCard} />
}

export default function ScanPage() {
  return <SessionProvider><ScanPageInner /></SessionProvider>
}
