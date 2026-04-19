export const dynamic = "force-dynamic"
import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'
import { parseISO, addMinutes, format, isBefore, startOfDay } from 'date-fns'

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const serviceId = searchParams.get('serviceId')
  const staffId = searchParams.get('staffId')
  const dateStr = searchParams.get('date')

  if (!serviceId || !staffId || !dateStr) {
    return NextResponse.json({ error: 'Missing params' }, { status: 400 })
  }

  const service = await prisma.service.findUnique({ where: { id: serviceId } })
  if (!service) return NextResponse.json({ error: 'Service not found' }, { status: 404 })

  const date = parseISO(dateStr)
  const dayOfWeek = date.getDay()

  // Determine which staff to check
  let staffIds: string[] = []
  if (staffId === 'any') {
    const allStaff = await prisma.staff.findMany({ where: { isActive: true }, select: { id: true } })
    staffIds = allStaff.map(s => s.id)
  } else {
    staffIds = [staffId]
  }

  const allSlots = new Set<string>()

  for (const sid of staffIds) {
    // Check working hours
    const wh = await prisma.workingHours.findFirst({
      where: { staffId: sid, dayOfWeek, isOff: false },
    })
    if (!wh) continue

    // Get existing appointments for this staff on this date
    const dayStart = new Date(`${dateStr}T00:00:00`)
    const dayEnd = new Date(`${dateStr}T23:59:59`)
    const appointments = await prisma.appointment.findMany({
      where: {
        staffId: sid,
        startTime: { gte: dayStart, lte: dayEnd },
        status: { not: 'cancelled' },
      },
    })

    // Get blocked times
    const blockedTimes = await prisma.blockedTime.findMany({
      where: { staffId: sid, date: { gte: dayStart, lte: dayEnd } },
    })

    // Generate 30-min slots within working hours
    const [startH, startM] = wh.startTime.split(':').map(Number)
    const [endH, endM] = wh.endTime.split(':').map(Number)

    let current = new Date(`${dateStr}T${wh.startTime}:00`)
    const workEnd = new Date(`${dateStr}T${wh.endTime}:00`)
    const now = new Date()

    while (isBefore(addMinutes(current, service.duration), workEnd) || addMinutes(current, service.duration).getTime() === workEnd.getTime()) {
      const slotEnd = addMinutes(current, service.duration)

      // Skip past slots
      if (isBefore(current, now)) { current = addMinutes(current, 30); continue }

      // Check overlap with existing appointments
      const hasConflict = appointments.some(a => {
        return current < new Date(a.endTime) && slotEnd > new Date(a.startTime)
      })

      // Check overlap with blocked times
      const isBlocked = blockedTimes.some(bt => {
        const btStart = new Date(`${dateStr}T${bt.startTime}:00`)
        const btEnd = new Date(`${dateStr}T${bt.endTime}:00`)
        return current < btEnd && slotEnd > btStart
      })

      if (!hasConflict && !isBlocked) {
        allSlots.add(format(current, 'h:mm a'))
      }

      current = addMinutes(current, 30)
    }
  }

  const sorted = Array.from(allSlots).sort((a, b) => {
    const toMin = (t: string) => {
      const [time, period] = t.split(' ')
      let [h, m] = time.split(':').map(Number)
      if (period === 'PM' && h !== 12) h += 12
      if (period === 'AM' && h === 12) h = 0
      return h * 60 + m
    }
    return toMin(a) - toMin(b)
  })

  return NextResponse.json({ slots: sorted })
}
