export const dynamic = "force-dynamic"
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const client = await prisma.client.findUnique({
    where: { id: params.id },
    include: {
      appointments: {
        include: { service: true, staff: true },
        orderBy: { startTime: 'desc' },
      },
    },
  })

  if (!client) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const totalSpend = client.appointments
    .filter(a => a.status === 'completed')
    .reduce((sum, a) => sum + a.totalPrice, 0)

  const lastVisit = client.appointments.find(a => a.status === 'completed')?.startTime || null

  return NextResponse.json({ ...client, totalSpend, lastVisit })
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  const client = await prisma.client.update({ where: { id: params.id }, data: body })
  return NextResponse.json(client)
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  // Delete appointments first (cascade safety)
  await prisma.appointment.deleteMany({ where: { clientId: params.id } })
  await prisma.client.delete({ where: { id: params.id } })
  return NextResponse.json({ ok: true })
}
