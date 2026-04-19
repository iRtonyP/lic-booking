export const dynamic = "force-dynamic"
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const staff = await prisma.staff.findMany({
    include: { workingHours: true, staffServices: { include: { service: true } } },
    orderBy: { name: 'asc' },
  })
  return NextResponse.json(staff)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  const { workingHours, serviceIds, ...staffData } = body
  const staff = await prisma.staff.create({ data: staffData })
  
  if (workingHours) {
    for (const wh of workingHours) {
      await prisma.workingHours.create({ data: { ...wh, staffId: staff.id } })
    }
  }
  if (serviceIds) {
    for (const sid of serviceIds) {
      await prisma.staffService.create({ data: { staffId: staff.id, serviceId: sid } })
    }
  }

  return NextResponse.json(staff, { status: 201 })
}
