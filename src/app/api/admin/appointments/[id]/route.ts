export const dynamic = "force-dynamic"
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { NextRequest, NextResponse } from 'next/server'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { status, startTime, endTime, staffId, serviceId, notes, totalPrice } = body

  const data: any = {}
  if (status !== undefined) data.status = status
  if (startTime !== undefined) data.startTime = new Date(startTime)
  if (endTime !== undefined) data.endTime = new Date(endTime)
  if (staffId !== undefined) data.staffId = staffId
  if (serviceId !== undefined) data.serviceId = serviceId
  if (notes !== undefined) data.notes = notes
  if (totalPrice !== undefined) data.totalPrice = totalPrice

  const appointment = await prisma.appointment.update({
    where: { id: params.id },
    data,
    include: { service: true, staff: true, client: true },
  })

  return NextResponse.json(appointment)
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await prisma.appointment.delete({ where: { id: params.id } })
  return NextResponse.json({ ok: true })
}
