'use client'
import { useEffect, useRef, useState, useCallback, useMemo } from 'react'

// ─── Constants ───────────────────────────────────────────────────────────────
const SLOT_H = 24        // px per 15-min slot (4 slots/hour = 96px/hour)
const TIME_W = 48        // px width of the time column
const COL_MIN_W = 110    // minimum staff column width (shows ~3 on iPhone)
const HEADER_H = 72      // px height of staff header row
const START_HOUR = 7
const END_HOUR = 23

// Build time slots 7:00 → 23:00 in 15-min steps
const SLOTS: { hour: number; min: number; label: string }[] = []
for (let h = START_HOUR; h < END_HOUR; h++) {
  const label = h === 12 ? '12pm' : h > 12 ? `${h - 12}pm` : `${h}am`
  SLOTS.push({ hour: h, min: 0,  label })
  SLOTS.push({ hour: h, min: 15, label: '' })
  SLOTS.push({ hour: h, min: 30, label: '' })
  SLOTS.push({ hour: h, min: 45, label: '' })
}
const GRID_H = SLOTS.length * SLOT_H

// ─── Helpers ─────────────────────────────────────────────────────────────────
const STATUS_COLORS: Record<string, string> = {
  pending: '#7B2D8B', confirmed: '#1a7a4a', completed: '#1a5c9c',
  cancelled: '#555', no_show: '#8B2020',
}
const AVATAR_COLORS = ['#7B2D8B','#E91E8C','#C9A96E','#1a7a4a','#1a5c9c','#c45c00','#2d7b7b']
function avatarColor(name: string) {
  let h = 0; for (const c of name) h = c.charCodeAt(0) + ((h << 5) - h)
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length]
}
function initials(name: string) { return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) }
function addMins(time: string, mins: number) {
  const [h, m] = time.split(':').map(Number)
  const t = h * 60 + m + mins
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}
function toDateStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
function timeToTop(dt: Date) {
  return ((dt.getHours() - START_HOUR) * 60 + dt.getMinutes()) / 15 * SLOT_H
}
function snapTo15(dt: Date): Date {
  const mins = dt.getMinutes()
  const snapped = Math.round(mins / 15) * 15
  const out = new Date(dt)
  if (snapped === 60) { out.setHours(out.getHours() + 1); out.setMinutes(0) }
  else out.setMinutes(snapped)
  out.setSeconds(0); out.setMilliseconds(0)
  return out
}
function fmtDate(d: Date) {
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' })
}
function fmtSlotTime(hour: number, min: number) {
  const suffix = hour >= 12 ? 'pm' : 'am'
  const h = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour
  return `${h}:${String(min).padStart(2, '0')}${suffix}`
}

// ─── Types ───────────────────────────────────────────────────────────────────
type WorkingHours = { dayOfWeek: number; startTime: string; endTime: string; isOff: boolean }
type Appt = { id: string; startTime: string; endTime: string; status: string; notes: string | null; totalPrice: number; service: { name: string; color: string | null }; staff: { id: string; name: string }; client: { name: string } }
type Staff = { id: string; name: string; workingHours: WorkingHours[]; staffServices: { service: { id: string; name: string; duration: number; price: number } }[] }
type Service = { id: string; name: string; duration: number; price: number; category: string }

// Parse "HH:MM" → total minutes
function timeToMins(t: string) { const [h, m] = t.split(':').map(Number); return h * 60 + m }
// Is a slot (hour, min) within working hours for a staff member on a given day?
function slotStatus(wh: WorkingHours | undefined, hour: number, min: number): 'off-day' | 'off-hours' | 'working' {
  if (!wh || wh.isOff) return 'off-day'
  const slotMins = hour * 60 + min
  const startMins = timeToMins(wh.startTime)
  const endMins = timeToMins(wh.endTime)
  if (slotMins < startMins || slotMins >= endMins) return 'off-hours'
  return 'working'
}

// ─── Date Picker Modal ───────────────────────────────────────────────────────
function DatePickerModal({ current, onSelect, onClose }: { current: Date; onSelect: (d: Date) => void; onClose: () => void }) {
  const today = new Date()
  const [viewYear, setViewYear] = useState(current.getFullYear())
  const [viewMonth, setViewMonth] = useState(current.getMonth()) // 0-indexed

  const prevMonth = () => { if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1) } else setViewMonth(m => m - 1) }
  const nextMonth = () => { if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1) } else setViewMonth(m => m + 1) }

  // Build calendar grid for a given month
  function buildGrid(year: number, month: number) {
    const first = new Date(year, month, 1)
    const last = new Date(year, month + 1, 0)
    const startDay = first.getDay() // 0=Sun
    const days: (Date | null)[] = []
    for (let i = 0; i < startDay; i++) days.push(null)
    for (let d = 1; d <= last.getDate(); d++) days.push(new Date(year, month, d))
    while (days.length % 7 !== 0) days.push(null)
    return days
  }

  // Show 2 months: current view month + next
  const month1 = { year: viewYear, month: viewMonth }
  const month2 = viewMonth === 11 ? { year: viewYear + 1, month: 0 } : { year: viewYear, month: viewMonth + 1 }
  const grid1 = buildGrid(month1.year, month1.month)
  const grid2 = buildGrid(month2.year, month2.month)

  const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December']
  const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']

  function isSame(a: Date | null, b: Date) { return a ? a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate() : false }
  function isToday(d: Date | null) { return isSame(d, today) }
  function isSelected(d: Date | null) { return isSame(d, current) }

  const quickJumps = [
    { label: 'In 1 week', days: 7 }, { label: 'In 2 weeks', days: 14 },
    { label: 'In 3 weeks', days: 21 }, { label: 'In 4 weeks', days: 28 },
    { label: 'In 5 weeks', days: 35 },
  ]

  function MonthGrid({ year, month, grid }: { year: number; month: number; grid: (Date | null)[] }) {
    return (
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-center text-white mb-3">{MONTH_NAMES[month]} {year}</p>
        <div className="grid grid-cols-7 gap-0">
          {DAY_NAMES.map(d => (
            <div key={d} className="text-center text-[10px] text-gray-600 pb-1 font-medium">{d}</div>
          ))}
          {grid.map((day, i) => {
            if (!day) return <div key={`e${i}`} />
            const sel = isSelected(day)
            const tod = isToday(day)
            return (
              <button key={i} onClick={() => { onSelect(day); onClose() }}
                className={`aspect-square flex items-center justify-center text-sm rounded-full mx-auto w-8 h-8 transition font-medium
                  ${sel ? 'bg-gradient-to-br from-purple-600 to-pink-500 text-white font-bold' :
                  tod ? 'bg-brand-gold/20 text-brand-gold border border-brand-gold/40' :
                  'text-gray-300 hover:bg-white/10'}`}
              >
                {day.getDate()}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-start justify-center z-50 pt-20 px-4" onClick={onClose}>
      <div className="bg-[#161616] border border-gray-700 rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden" onClick={e => e.stopPropagation()}>
        {/* Month navigation header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <button onClick={prevMonth} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-white hover:bg-white/10 text-lg">‹</button>
          <span className="text-xs text-gray-500">{MONTH_NAMES[viewMonth]} {viewYear} – {MONTH_NAMES[month2.month]} {month2.year}</span>
          <button onClick={nextMonth} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-white hover:bg-white/10 text-lg">›</button>
        </div>

        {/* Two-month grid */}
        <div className="flex gap-4 px-4 pb-4">
          <MonthGrid year={month1.year} month={month1.month} grid={grid1} />
          <div className="w-px bg-gray-800 flex-shrink-0" />
          <MonthGrid year={month2.year} month={month2.month} grid={grid2} />
        </div>

        {/* Quick jump chips */}
        <div className="border-t border-gray-800 px-4 py-3 flex flex-wrap gap-2">
          {quickJumps.map(({ label, days }) => {
            const target = new Date(today)
            target.setDate(target.getDate() + days)
            return (
              <button key={label} onClick={() => { onSelect(target); onClose() }}
                className="px-3 py-1.5 text-xs border border-gray-700 rounded-full text-gray-400 hover:text-white hover:border-gray-500 transition">
                {label}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ─── Input style ─────────────────────────────────────────────────────────────
const inp = 'w-full bg-brand-bg border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-brand-gold focus:outline-none'

// ─── Component ───────────────────────────────────────────────────────────────
export default function CalendarPage() {
  const [appointments, setAppointments] = useState<Appt[]>([])
  const [staffList, setStaffList] = useState<Staff[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [now, setNow] = useState(new Date())
  const [selected, setSelected] = useState<Appt | null>(null)
  const [modal, setModal] = useState<'appointment' | 'block' | null>(null)
  const [showAddMenu, setShowAddMenu] = useState(false)
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [hoveredSlot, setHoveredSlot] = useState<{ staffId: string; slotIdx: number } | null>(null)
  const [dragOver, setDragOver] = useState<{ staffId: string; slotIdx: number } | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [editingAppt, setEditingAppt] = useState<Appt | null>(null)
  const [editForm, setEditForm] = useState({ startTime: '', durationMins: 60, staffId: '', notes: '' })
  const [resizing, setResizing] = useState<{ apptId: string; startY: number; origEnd: Date; origStart: Date; liveEnd: Date } | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Appointment form
  const [apptForm, setApptForm] = useState({ clientName: '', clientPhone: '', clientEmail: '', serviceId: '', staffId: '', date: '', startTime: '', notes: '' })
  const [clientSearch, setClientSearch] = useState('')
  const [clientResults, setClientResults] = useState<any[]>([])
  const [selectedClient, setSelectedClient] = useState<any>(null)
  const [blockForm, setBlockForm] = useState({ staffId: '', date: '', startTime: '', endTime: '', reason: '' })
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    Promise.all([
      fetch('/api/admin/appointments').then(r => r.json()),
      fetch('/api/admin/staff').then(r => r.json()),
      fetch('/api/services').then(r => r.json()),
    ]).then(([appts, staff, svcs]) => {
      if (Array.isArray(appts)) setAppointments(appts)
      if (Array.isArray(staff)) setStaffList(staff.filter((s: any) => s.isActive))
      if (Array.isArray(svcs)) setServices(svcs)
    }).catch(err => console.error('Calendar load error:', err))
  }, [])
  useEffect(load, [load])

  // Keep 'now' updated
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t) }, [])

  // Resize drag effect
  useEffect(() => {
    if (!resizing) return
    const onMove = (e: MouseEvent) => {
      const dy = e.clientY - resizing.startY
      const deltaMins = Math.round(dy / SLOT_H) * 15
      const origDurMs = resizing.origEnd.getTime() - resizing.origStart.getTime()
      const newDurMins = Math.max(15, Math.round((origDurMs / 60000 + deltaMins) / 15) * 15)
      const liveEnd = new Date(resizing.origStart.getTime() + newDurMins * 60000)
      setResizing(r => r ? { ...r, liveEnd } : null)
    }
    const onUp = async () => {
      if (!resizing) return
      const r = resizing; setResizing(null)
      await fetch(`/api/admin/appointments/${r.apptId}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endTime: r.liveEnd.toISOString() }),
      })
      load()
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
    return () => { document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp) }
  }, [resizing])

  // Client search
  useEffect(() => {
    if (clientSearch.length < 2) { setClientResults([]); return }
    const t = setTimeout(() => fetch(`/api/admin/clients?search=${encodeURIComponent(clientSearch)}`).then(r => r.json()).then(setClientResults), 300)
    return () => clearTimeout(t)
  }, [clientSearch])

  // Filter appointments to selected date
  const dateStr = toDateStr(selectedDate)
  const dayOfWeek = selectedDate.getDay() // 0=Sun
  const dayAppts = appointments.filter(a => a.startTime.startsWith(dateStr) && a.status !== 'cancelled')

  // Filter out staff who are off today; get their working hours for today
  const activeStaff = staffList.filter(s => {
    const wh = (s.workingHours || []).find(w => w.dayOfWeek === dayOfWeek)
    return wh && !wh.isOff
  })
  const staffWH = (s: Staff) => (s.workingHours || []).find(w => w.dayOfWeek === dayOfWeek)

  // Group by staff
  const apptsByStaff: Record<string, Appt[]> = {}
  for (const a of dayAppts) {
    if (!apptsByStaff[a.staff.id]) apptsByStaff[a.staff.id] = []
    apptsByStaff[a.staff.id].push(a)
  }

  // Now indicator
  const isToday = toDateStr(now) === dateStr
  const nowTop = isToday && now.getHours() >= START_HOUR && now.getHours() < END_HOUR
    ? timeToTop(now) : -1

  // Date nav
  const prevDay = () => { const d = new Date(selectedDate); d.setDate(d.getDate() - 1); setSelectedDate(d) }
  const nextDay = () => { const d = new Date(selectedDate); d.setDate(d.getDate() + 1); setSelectedDate(d) }

  // Open modals
  const openAppt = (staffId = '', time = '') => {
    setApptForm({ clientName: '', clientPhone: '', clientEmail: '', serviceId: '', staffId, date: dateStr, startTime: time, notes: '' })
    setSelectedClient(null); setClientSearch(''); setClientResults([])
    setModal('appointment'); setShowAddMenu(false)
  }
  const openBlock = (staffId = '', time = '') => {
    setBlockForm({ staffId, date: dateStr, startTime: time, endTime: time ? addMins(time, 60) : '', reason: '' })
    setModal('block'); setShowAddMenu(false)
  }

  // Service helpers
  const CATS = ['Acrylic','Gel','Manicure','Pedicure','Add-On']
  const grouped = CATS.map(cat => ({ cat, items: services.filter(s => s.category === cat) })).filter(g => g.items.length)
  const staffForService = apptForm.serviceId ? staffList.filter(s => s.staffServices.some(ss => ss.service.id === apptForm.serviceId)) : staffList
  const selectedService = services.find(s => s.id === apptForm.serviceId)

  const pickClient = (c: any) => {
    setSelectedClient(c)
    setApptForm(p => ({ ...p, clientName: c.name, clientPhone: c.phone || '', clientEmail: c.email || '' }))
    setClientSearch(''); setClientResults([])
  }

  const saveAppt = async () => {
    if (!apptForm.clientName || !apptForm.serviceId || !apptForm.staffId || !apptForm.startTime) return
    setSaving(true)
    const svc = services.find(s => s.id === apptForm.serviceId)!
    const endTime = addMins(apptForm.startTime, svc.duration)
    const startDT = new Date(`${apptForm.date}T${apptForm.startTime}:00`)
    const endDT = new Date(`${apptForm.date}T${endTime}:00`)
    let client = selectedClient
    if (!client) {
      if (apptForm.clientPhone || apptForm.clientEmail) {
        const res = await fetch(`/api/admin/clients?search=${encodeURIComponent(apptForm.clientPhone || apptForm.clientEmail)}`).then(r => r.json())
        client = res.find((c: any) => c.phone === apptForm.clientPhone || c.email === apptForm.clientEmail) || null
      }
      if (!client) client = await fetch('/api/admin/clients', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: apptForm.clientName, phone: apptForm.clientPhone || null, email: apptForm.clientEmail || null }) }).then(r => r.json())
    }
    await fetch('/api/admin/appointments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clientId: client.id, staffId: apptForm.staffId, serviceId: apptForm.serviceId, startTime: startDT.toISOString(), endTime: endDT.toISOString(), status: 'confirmed', totalPrice: svc.price, notes: apptForm.notes }) })
    setSaving(false); setModal(null); load()
  }

  const saveBlock = async () => {
    if (!blockForm.staffId || !blockForm.startTime || !blockForm.endTime) return
    setSaving(true)
    await fetch('/api/admin/blocked-times', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ staffId: blockForm.staffId, date: new Date(`${blockForm.date}T00:00:00`).toISOString(), startTime: blockForm.startTime, endTime: blockForm.endTime, reason: blockForm.reason }) })
    setSaving(false); setModal(null); load()
  }

  const updateStatus = async (id: string, status: string) => {
    await fetch(`/api/admin/appointments/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) })
    load(); setSelected(null)
  }

  const openEdit = (a: Appt) => {
    const start = new Date(a.startTime)
    const end = new Date(a.endTime)
    const durationMins = Math.round((end.getTime() - start.getTime()) / 60000)
    const startTime = `${String(start.getHours()).padStart(2,'0')}:${String(start.getMinutes()).padStart(2,'0')}`
    setEditForm({ startTime, durationMins, staffId: a.staff.id, notes: a.notes || '' })
    setEditingAppt(a)
    setSelected(null)
  }

  const saveEdit = async () => {
    if (!editingAppt) return
    setSaving(true)
    const appt = editingAppt
    const dateBase = appt.startTime.split('T')[0]
    const startDT = new Date(`${dateBase}T${editForm.startTime}:00`)
    const endDT = new Date(startDT.getTime() + editForm.durationMins * 60000)
    await fetch(`/api/admin/appointments/${appt.id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ startTime: startDT.toISOString(), endTime: endDT.toISOString(), staffId: editForm.staffId, notes: editForm.notes }),
    })
    setSaving(false); setEditingAppt(null); load()
  }

  // Drag and drop
  const handleDragStart = (e: React.DragEvent, apptId: string) => {
    setDraggingId(apptId)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDrop = async (e: React.DragEvent, staffId: string, slotIdx: number) => {
    e.preventDefault()
    setDragOver(null)
    if (!draggingId) return
    const slot = SLOTS[slotIdx]
    if (!slot) return
    const appt = appointments.find(a => a.id === draggingId)
    if (!appt) return
    const durationMs = new Date(appt.endTime).getTime() - new Date(appt.startTime).getTime()
    const dateBase = toDateStr(selectedDate)
    const rawStart = new Date(`${dateBase}T${String(slot.hour).padStart(2,'0')}:${String(slot.min).padStart(2,'0')}:00`)
    const newStart = snapTo15(rawStart)
    const newEnd = new Date(newStart.getTime() + durationMs)
    setDraggingId(null)
    await fetch(`/api/admin/appointments/${draggingId}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ startTime: newStart.toISOString(), endTime: newEnd.toISOString(), staffId }),
    })
    load()
  }

  return (
    <div className="flex flex-col h-[calc(100vh-48px)]" onClick={() => setShowAddMenu(false)}>

      {/* ── Top Bar ─────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-2 mb-3 flex-shrink-0">
        {/* Date nav */}
        <div className="flex items-center gap-1">
          <button onClick={prevDay} className="w-8 h-8 flex items-center justify-center rounded-lg bg-brand-secondary border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600">‹</button>
          <button onClick={() => setSelectedDate(new Date())} className="px-3 h-8 text-xs font-semibold rounded-lg bg-brand-gold text-black">Today</button>
          <button onClick={nextDay} className="w-8 h-8 flex items-center justify-center rounded-lg bg-brand-secondary border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600">›</button>
        </div>
        <button onClick={e => { e.stopPropagation(); setShowDatePicker(v => !v) }} className="flex-1 text-center group">
          <p className="text-sm font-semibold text-brand-gold hidden sm:block group-hover:underline underline-offset-2">{fmtDate(selectedDate)}</p>
          <p className="text-xs font-semibold text-brand-gold sm:hidden group-hover:underline underline-offset-2">
            {selectedDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
          </p>
        </button>
        {/* Add button */}
        <div className="relative flex-shrink-0">
          <button onClick={e => { e.stopPropagation(); setShowAddMenu(v => !v) }} className="flex items-center gap-1.5 bg-brand-gold text-black px-3 h-8 rounded-lg text-sm font-bold">
            + Add
            <svg className={`w-3 h-3 transition-transform ${showAddMenu ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/></svg>
          </button>
          {showAddMenu && (
            <div className="absolute right-0 top-full mt-1 w-48 bg-[#1a1a1a] border border-gray-700 rounded-xl shadow-2xl z-50 overflow-hidden" onClick={e => e.stopPropagation()}>
              <button onClick={() => openAppt()} className="w-full flex items-center gap-3 px-4 py-3 text-sm text-white hover:bg-gray-800 text-left">📅 Appointment</button>
              <div className="border-t border-gray-800"/>
              <button onClick={() => openBlock()} className="w-full flex items-center gap-3 px-4 py-3 text-sm text-white hover:bg-gray-800 text-left">🚫 Block Time</button>
            </div>
          )}
        </div>
      </div>

      {/* ── Status legend ───────────────────────────────────────────────── */}
      <div className="flex gap-3 mb-2 flex-wrap flex-shrink-0">
        {Object.entries(STATUS_COLORS).map(([s, c]) => (
          <div key={s} className="flex items-center gap-1 text-[10px] text-gray-500">
            <div className="w-2 h-2 rounded-sm" style={{ backgroundColor: c }}/>
            <span className="capitalize">{s.replace('_', ' ')}</span>
          </div>
        ))}
      </div>

      {/* ── Calendar Grid ────────────────────────────────────────────────── */}
      {/*
        ONE scroll container — staff headers + time grid scroll together.
        Time column: position sticky left.
        Staff headers: position sticky top (inside the same scroll parent).
      */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-auto rounded-xl border border-gray-300"
        style={{ background: '#ffffff', WebkitOverflowScrolling: 'touch' } as any}
      >
        <div style={{ display: 'flex', minWidth: activeStaff.length * COL_MIN_W + TIME_W }}>

          {/* ── Time column (sticky left) ─────────────────────────────── */}
          <div style={{ width: TIME_W, flexShrink: 0, position: 'sticky', left: 0, zIndex: 30, background: '#fff' }}>
            {/* Corner spacer (sticky top + left) */}
            <div style={{ height: HEADER_H, position: 'sticky', top: 0, background: '#111', borderBottom: '1px solid #e0e0e0', zIndex: 40 }}/>
            {/* Time labels */}
            {SLOTS.map((slot, i) => (
              <div key={i} style={{ height: SLOT_H, display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end', paddingRight: 6, paddingTop: 2, borderTop: `1px solid ${slot.min === 0 ? '#d0d0d0' : slot.min === 30 ? '#e8e8e8' : 'transparent'}`, background: '#fff' }}>
                {slot.label && <span style={{ fontSize: 10, color: '#999', fontVariantNumeric: 'tabular-nums' }}>{slot.label}</span>}
              </div>
            ))}
          </div>

          {/* ── Staff columns ─────────────────────────────────────────── */}
          {activeStaff.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f9f9f9', color: '#999', fontSize: 14, padding: 40 }}>
              No staff scheduled for this day
            </div>
          ) : activeStaff.map((s) => {
            const wh = staffWH(s)
            return (
            <div key={s.id} style={{ flex: `1 0 ${COL_MIN_W}px`, minWidth: COL_MIN_W, borderLeft: '1px solid #d8d8d8' }}>

              {/* Staff header (sticky top) */}
              <div style={{ height: HEADER_H, position: 'sticky', top: 0, background: '#111', borderBottom: '1px solid #d8d8d8', zIndex: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, cursor: 'pointer' }}
                onClick={() => openAppt(s.id)}
              >
                <div style={{ width: 34, height: 34, borderRadius: '50%', background: avatarColor(s.name), display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#fff' }}>
                  {initials(s.name)}
                </div>
                <span style={{ fontSize: 11, color: '#ccc', fontWeight: 500, maxWidth: COL_MIN_W - 8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'center' }}>{s.name}</span>
              </div>

              {/* Appointment grid */}
              <div style={{ position: 'relative', height: GRID_H }}>

                {/* Slot backgrounds + click targets */}
                {SLOTS.map((slot, i) => {
                  const status = slotStatus(wh, slot.hour, slot.min)
                  const isWorking = status === 'working'
                  const isHovered = isWorking && hoveredSlot?.staffId === s.id && hoveredSlot?.slotIdx === i
                  return (
                  <div key={i}
                    style={{
                      position: 'absolute', top: i * SLOT_H, left: 0, right: 0, height: SLOT_H,
                      borderTop: `1px solid ${slot.min === 0 ? '#d0d0d0' : slot.min === 30 ? '#e0e0e0' : '#efefef'}`,
                      background: dragOver?.staffId === s.id && dragOver?.slotIdx === i
                        ? 'rgba(107,33,168,0.10)'
                        : isHovered ? 'rgba(180, 180, 180, 0.20)' : isWorking ? '#ffffff' : '#f2f2f2',
                      cursor: isWorking ? 'pointer' : 'default',
                      boxSizing: 'border-box',
                      display: 'flex', alignItems: 'center', paddingLeft: 6,
                      transition: 'background 0.08s',
                      outline: dragOver?.staffId === s.id && dragOver?.slotIdx === i ? '2px dashed #9B59B6' : 'none',
                      outlineOffset: '-2px',
                    }}
                    onMouseEnter={() => isWorking && setHoveredSlot({ staffId: s.id, slotIdx: i })}
                    onMouseLeave={() => setHoveredSlot(null)}
                    onClick={() => isWorking && openAppt(s.id, `${String(slot.hour).padStart(2,'0')}:${String(slot.min).padStart(2,'0')}`)}
                    onDragOver={e => { if (isWorking) { e.preventDefault(); setDragOver({ staffId: s.id, slotIdx: i }) } }}
                    onDragLeave={() => setDragOver(null)}
                    onDrop={e => isWorking && handleDrop(e, s.id, i)}
                  >
                    {isHovered && !draggingId && (
                      <span style={{ fontSize: 11, fontWeight: 500, color: '#888', pointerEvents: 'none', userSelect: 'none' }}>
                        {fmtSlotTime(slot.hour, slot.min)}
                      </span>
                    )}
                  </div>
                  )
                })}

                {/* Appointments */}
                {(apptsByStaff[s.id] || []).map(a => {
                  const start = new Date(a.startTime)
                  const liveEnd = resizing?.apptId === a.id ? resizing.liveEnd : new Date(a.endTime)
                  const top = timeToTop(start)
                  const h = timeToTop(liveEnd) - top
                  const isResizingThis = resizing?.apptId === a.id
                  return (
                    <div key={a.id}
                      draggable={!isResizingThis}
                      onDragStart={e => handleDragStart(e, a.id)}
                      onDragEnd={() => setDraggingId(null)}
                      onClick={e => { if (!isResizingThis) { e.stopPropagation(); setSelected(a) } }}
                      style={{
                        position: 'absolute', top: top + 1, left: 3, right: 3, height: Math.max(h - 2, 22),
                        background: STATUS_COLORS[a.status] || '#C9A96E', borderRadius: 6, padding: '3px 5px',
                        cursor: isResizingThis ? 'ns-resize' : 'grab', zIndex: isResizingThis ? 30 : 10, overflow: 'hidden',
                        opacity: draggingId === a.id ? 0.4 : 1,
                        boxShadow: isResizingThis ? '0 4px 16px rgba(0,0,0,0.35)' : '0 2px 6px rgba(0,0,0,0.2)',
                        userSelect: 'none',
                      }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#fff', lineHeight: 1.3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.client.name}</div>
                      {h > 28 && <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.75)', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.service.name}</div>}
                      {isResizingThis && h > 36 && (
                        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.9)', marginTop: 2 }}>
                          {Math.round((liveEnd.getTime() - start.getTime()) / 60000)} min
                        </div>
                      )}
                      {/* Resize handle */}
                      <div
                        onMouseDown={e => { e.stopPropagation(); e.preventDefault(); setResizing({ apptId: a.id, startY: e.clientY, origEnd: new Date(a.endTime), origStart: start, liveEnd: new Date(a.endTime) }) }}
                        style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 10, cursor: 'ns-resize', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <div style={{ width: 24, height: 3, borderRadius: 2, background: 'rgba(255,255,255,0.5)' }} />
                      </div>
                    </div>
                  )
                })}

                {/* Now indicator */}
                {nowTop >= 0 && (
                  <div style={{ position: 'absolute', top: nowTop, left: 0, right: 0, height: 2, background: '#E91E8C', zIndex: 20, pointerEvents: 'none' }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#E91E8C', position: 'absolute', left: -4, top: -3 }}/>
                  </div>
                )}
              </div>
            </div>
            )
          })}
        </div>
      </div>

      {/* ── Add Appointment Modal ────────────────────────────────────────── */}
      {modal === 'appointment' && (
        <div className="fixed inset-0 bg-black/70 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4" onClick={() => setModal(null)}>
          <div className="bg-[#111] rounded-t-2xl sm:rounded-2xl border border-gray-800 w-full sm:max-w-md max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center p-5 border-b border-gray-800">
              <h3 className="font-bold text-lg">📅 New Appointment</h3>
              <button onClick={() => setModal(null)} className="text-gray-500 hover:text-white text-xl">×</button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <p className="text-xs text-brand-gold uppercase tracking-widest mb-2">Client</p>
                {selectedClient ? (
                  <div className="flex items-center gap-3 bg-brand-bg border border-brand-gold/30 rounded-lg px-3 py-2.5">
                    <div className="w-8 h-8 rounded-full bg-brand-gold/20 flex items-center justify-center text-brand-gold text-xs font-bold flex-shrink-0">{selectedClient.name.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0,2)}</div>
                    <div className="flex-1 min-w-0"><p className="text-sm font-semibold">{selectedClient.name}</p><p className="text-xs text-gray-400">{selectedClient.phone || selectedClient.email || 'Existing client'}</p></div>
                    <button onClick={() => { setSelectedClient(null); setApptForm(p => ({ ...p, clientName: '', clientPhone: '', clientEmail: '' })) }} className="text-gray-500 hover:text-white text-lg">×</button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="relative">
                      <input className={inp} placeholder="Search existing client..." value={clientSearch} onChange={e => setClientSearch(e.target.value)} />
                      {clientResults.length > 0 && (
                        <div className="absolute top-full left-0 right-0 bg-[#1a1a1a] border border-gray-700 rounded-lg mt-1 z-10 overflow-hidden shadow-2xl">
                          {clientResults.slice(0, 5).map(c => (
                            <button key={c.id} onClick={() => pickClient(c)} className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-gray-800 text-left">
                              <div className="w-7 h-7 rounded-full bg-brand-gold/20 flex items-center justify-center text-brand-gold text-xs font-bold flex-shrink-0">{c.name.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0,2)}</div>
                              <div className="flex-1 min-w-0"><p className="text-sm text-white font-medium">{c.name}</p><p className="text-xs text-gray-500">{c.phone || c.email}</p></div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-gray-600">— or new client —</p>
                    <input className={inp} placeholder="Full Name *" value={apptForm.clientName} onChange={e => setApptForm(p => ({ ...p, clientName: e.target.value }))} />
                    <div className="grid grid-cols-2 gap-2">
                      <input className={inp} placeholder="Phone" value={apptForm.clientPhone} onChange={e => setApptForm(p => ({ ...p, clientPhone: e.target.value }))} />
                      <input className={inp} placeholder="Email" value={apptForm.clientEmail} onChange={e => setApptForm(p => ({ ...p, clientEmail: e.target.value }))} />
                    </div>
                  </div>
                )}
              </div>
              <div>
                <p className="text-xs text-brand-gold uppercase tracking-widest mb-2">Service *</p>
                <select className={inp} value={apptForm.serviceId} onChange={e => setApptForm(p => ({ ...p, serviceId: e.target.value, staffId: '' }))}>
                  <option value="">Select a service...</option>
                  {grouped.map(({ cat, items }) => (
                    <optgroup key={cat} label={cat}>
                      {items.map(s => <option key={s.id} value={s.id}>{s.name} — ${s.price} ({s.duration}min)</option>)}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div>
                <p className="text-xs text-brand-gold uppercase tracking-widest mb-2">Staff *</p>
                <select className={inp} value={apptForm.staffId} onChange={e => setApptForm(p => ({ ...p, staffId: e.target.value }))}>
                  <option value="">Select staff...</option>
                  {staffForService.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <p className="text-xs text-brand-gold uppercase tracking-widest mb-2">Date & Time *</p>
                <div className="grid grid-cols-2 gap-2">
                  <div><label className="block text-xs text-gray-400 mb-1">Date</label><input type="date" className={inp} value={apptForm.date} onChange={e => setApptForm(p => ({ ...p, date: e.target.value }))} /></div>
                  <div><label className="block text-xs text-gray-400 mb-1">Start Time</label><input type="time" className={inp} value={apptForm.startTime} onChange={e => setApptForm(p => ({ ...p, startTime: e.target.value }))} /></div>
                </div>
                {selectedService && apptForm.startTime && <p className="text-xs text-gray-500 mt-1">Ends {addMins(apptForm.startTime, selectedService.duration)} · {selectedService.duration}min · ${selectedService.price}</p>}
              </div>
              <div><label className="block text-xs text-gray-400 mb-1">Notes</label><textarea className={inp + ' resize-none'} rows={2} value={apptForm.notes} onChange={e => setApptForm(p => ({ ...p, notes: e.target.value }))}/></div>
            </div>
            <div className="p-5 pt-0 flex gap-2">
              <button onClick={saveAppt} disabled={saving} className="flex-1 bg-brand-gold text-black py-2.5 rounded-lg text-sm font-bold disabled:opacity-50">{saving ? 'Saving...' : 'Book Appointment'}</button>
              <button onClick={() => setModal(null)} className="border border-gray-700 px-4 py-2.5 rounded-lg text-sm text-gray-400">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Block Time Modal ─────────────────────────────────────────────── */}
      {modal === 'block' && (
        <div className="fixed inset-0 bg-black/70 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4" onClick={() => setModal(null)}>
          <div className="bg-[#111] rounded-t-2xl sm:rounded-2xl border border-gray-800 w-full sm:max-w-sm" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center p-5 border-b border-gray-800">
              <h3 className="font-bold text-lg">🚫 Block Time</h3>
              <button onClick={() => setModal(null)} className="text-gray-500 hover:text-white text-xl">×</button>
            </div>
            <div className="p-5 space-y-3">
              <div><label className="block text-xs text-gray-400 mb-1">Staff *</label><select className={inp} value={blockForm.staffId} onChange={e => setBlockForm(p => ({ ...p, staffId: e.target.value }))}><option value="">Select staff...</option>{staffList.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
              <div><label className="block text-xs text-gray-400 mb-1">Date *</label><input type="date" className={inp} value={blockForm.date} onChange={e => setBlockForm(p => ({ ...p, date: e.target.value }))}/></div>
              <div className="grid grid-cols-2 gap-2">
                <div><label className="block text-xs text-gray-400 mb-1">Start</label><input type="time" className={inp} value={blockForm.startTime} onChange={e => setBlockForm(p => ({ ...p, startTime: e.target.value }))}/></div>
                <div><label className="block text-xs text-gray-400 mb-1">End</label><input type="time" className={inp} value={blockForm.endTime} onChange={e => setBlockForm(p => ({ ...p, endTime: e.target.value }))}/></div>
              </div>
              <div><label className="block text-xs text-gray-400 mb-1">Reason</label><input className={inp} placeholder="Lunch, personal..." value={blockForm.reason} onChange={e => setBlockForm(p => ({ ...p, reason: e.target.value }))}/></div>
            </div>
            <div className="p-5 pt-0 flex gap-2">
              <button onClick={saveBlock} disabled={saving} className="flex-1 bg-red-700 text-white py-2.5 rounded-lg text-sm font-bold disabled:opacity-50">{saving ? 'Saving...' : 'Block Time'}</button>
              <button onClick={() => setModal(null)} className="border border-gray-700 px-4 py-2.5 rounded-lg text-sm text-gray-400">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Date Picker Modal ───────────────────────────────────────────── */}
      {showDatePicker && (
        <DatePickerModal
          current={selectedDate}
          onSelect={d => { setSelectedDate(d); setShowDatePicker(false) }}
          onClose={() => setShowDatePicker(false)}
        />
      )}

      {/* ── Edit Appointment Modal ───────────────────────────────────────── */}
      {editingAppt && (
        <div className="fixed inset-0 bg-black/70 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4" onClick={() => setEditingAppt(null)}>
          <div className="bg-[#111] rounded-t-2xl sm:rounded-2xl border border-gray-800 w-full sm:max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center p-5 border-b border-gray-800">
              <div>
                <h3 className="font-bold text-lg">✏️ Edit Appointment</h3>
                <p className="text-xs text-gray-500 mt-0.5">{editingAppt.client.name} · {editingAppt.service.name}</p>
              </div>
              <button onClick={() => setEditingAppt(null)} className="text-gray-500 hover:text-white text-xl">×</button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Start Time</label>
                  <input type="time" className={inp} value={editForm.startTime} onChange={e => setEditForm(p => ({ ...p, startTime: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Duration (minutes)</label>
                  <select className={inp} value={editForm.durationMins} onChange={e => setEditForm(p => ({ ...p, durationMins: Number(e.target.value) }))}>
                    {[15,20,30,45,60,75,90,105,120,150,180].map(m => (
                      <option key={m} value={m}>{m} min{m >= 60 ? ` (${Math.floor(m/60)}h${m%60 ? ` ${m%60}m` : ''})` : ''}</option>
                    ))}
                  </select>
                </div>
              </div>
              {editForm.startTime && (
                <p className="text-xs text-gray-500">
                  Ends at {addMins(editForm.startTime, editForm.durationMins)} · {editForm.durationMins} min total
                </p>
              )}
              <div>
                <label className="block text-xs text-gray-400 mb-1">Staff Member</label>
                <select className={inp} value={editForm.staffId} onChange={e => setEditForm(p => ({ ...p, staffId: e.target.value }))}>
                  {staffList.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Notes</label>
                <textarea className={inp + ' resize-none'} rows={2} value={editForm.notes} onChange={e => setEditForm(p => ({ ...p, notes: e.target.value }))} />
              </div>
            </div>
            <div className="p-5 pt-0 flex gap-2">
              <button onClick={saveEdit} disabled={saving} className="flex-1 bg-brand-gold text-black py-2.5 rounded-lg text-sm font-bold disabled:opacity-50">
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button onClick={() => setEditingAppt(null)} className="border border-gray-700 px-4 py-2.5 rounded-lg text-sm text-gray-400">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Appointment Detail Modal ─────────────────────────────────────── */}
      {selected && (
        <div className="fixed inset-0 bg-black/60 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4" onClick={() => setSelected(null)}>
          <div className="bg-[#111] rounded-t-2xl sm:rounded-xl border border-gray-800 w-full sm:max-w-sm" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center p-5 border-b border-gray-800">
              <h3 className="font-bold text-lg">{selected.service.name}</h3>
              <button onClick={() => openEdit(selected)} className="text-xs border border-gray-600 text-gray-300 hover:text-white hover:border-gray-400 px-3 py-1.5 rounded-lg transition">✏️ Edit</button>
            </div>
            <div className="p-5 space-y-2 text-sm">
              <p><span className="text-gray-400">Client:</span> {selected.client.name}</p>
              <p><span className="text-gray-400">Staff:</span> {selected.staff.name}</p>
              <p><span className="text-gray-400">Time:</span> {new Date(selected.startTime).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</p>
              <p><span className="text-gray-400">Duration:</span> {Math.round((new Date(selected.endTime).getTime() - new Date(selected.startTime).getTime()) / 60000)} min</p>
              <p><span className="text-gray-400">Price:</span> ${selected.totalPrice}</p>
              <p><span className="text-gray-400">Status:</span> <span className="capitalize" style={{ color: STATUS_COLORS[selected.status] }}>{selected.status}</span></p>
              {selected.notes && <p><span className="text-gray-400">Notes:</span> {selected.notes}</p>}
            </div>
            <div className="p-5 pt-0 flex gap-2 flex-wrap">
              {selected.status === 'pending' && <button onClick={() => updateStatus(selected.id, 'confirmed')} className="flex-1 bg-green-700 text-white py-2 rounded-lg text-sm">✓ Confirm</button>}
              {selected.status === 'confirmed' && <button onClick={() => updateStatus(selected.id, 'completed')} className="flex-1 bg-brand-gold text-black py-2 rounded-lg text-sm font-semibold">✓ Complete</button>}
              {['pending','confirmed'].includes(selected.status) && <button onClick={() => updateStatus(selected.id, 'cancelled')} className="flex-1 bg-red-800 text-white py-2 rounded-lg text-sm">✗ Cancel</button>}
              <button onClick={() => setSelected(null)} className="flex-1 border border-gray-700 py-2 rounded-lg text-sm text-gray-400">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
