export const dynamic = "force-dynamic"
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = req.nextUrl
  const status = searchParams.get('status')
  const staffId = searchParams.get('staffId')

  const where: any = {}
  if (status) where.status = status
  if (staffId) where.staffId = staffId

  const appointments = await prisma.appointment.findMany({
    where,
    include: { service: true, staff: true, client: true },
    orderBy: { startTime: 'desc' },
  })

  return NextResponse.json(appointments)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  const appt = await prisma.appointment.create({
    data: body,
    include: { client: true, staff: true, service: true },
  })
  return NextResponse.json(appt)
}
