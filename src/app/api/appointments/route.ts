export const dynamic = "force-dynamic"
import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { parse, addMinutes } from 'date-fns'

const schema = z.object({
  serviceId: z.string(),
  staffId: z.string(),
  date: z.string(),
  time: z.string(),
  clientName: z.string().min(1),
  clientEmail: z.string().email(),
  clientPhone: z.string().min(1),
  notes: z.string().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const data = schema.parse(body)

    const service = await prisma.service.findUnique({ where: { id: data.serviceId } })
    if (!service) return NextResponse.json({ error: 'Service not found' }, { status: 404 })

    // Resolve staff if "any"
    let staffId = data.staffId
    if (staffId === 'any') {
      const allStaff = await prisma.staff.findMany({ where: { isActive: true }, select: { id: true } })
      staffId = allStaff[0]?.id
      if (!staffId) return NextResponse.json({ error: 'No staff available' }, { status: 400 })
    }

    // Parse start time
    const startTime = parse(`${data.date} ${data.time}`, 'yyyy-MM-dd h:mm a', new Date())
    const endTime = addMinutes(startTime, service.duration)

    // Find or create client
    let client = await prisma.client.findFirst({ where: { email: data.clientEmail } })
    if (!client) {
      client = await prisma.client.create({
        data: { name: data.clientName, email: data.clientEmail, phone: data.clientPhone },
      })
    }

    const appointment = await prisma.appointment.create({
      data: {
        clientId: client.id,
        staffId,
        serviceId: data.serviceId,
        startTime,
        endTime,
        totalPrice: service.price,
        notes: data.notes,
      },
    })

    return NextResponse.json({ id: appointment.id }, { status: 201 })
  } catch (e: any) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid data', details: e.errors }, { status: 400 })
    }
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
