export const dynamic = "force-dynamic"
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { NextRequest, NextResponse } from 'next/server'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  const { serviceIds, ...staffData } = body

  // If serviceIds provided, replace all service assignments
  if (serviceIds !== undefined) {
    await prisma.staffService.deleteMany({ where: { staffId: params.id } })
    if (serviceIds.length > 0) {
      await prisma.staffService.createMany({
        data: serviceIds.map((svcId: string) => ({ staffId: params.id, serviceId: svcId })),
      })
    }
  }

  // If workingHours provided, update each day's hours
  if (body.workingHours !== undefined) {
    for (const wh of body.workingHours) {
      await prisma.workingHours.updateMany({
        where: { staffId: params.id, dayOfWeek: wh.dayOfWeek },
        data: { startTime: wh.startTime, endTime: wh.endTime, isOff: wh.isOff },
      })
    }
  }

  // Update staff fields if any provided
  const staff = Object.keys(staffData).length > 0
    ? await prisma.staff.update({ where: { id: params.id }, data: staffData })
    : await prisma.staff.findUnique({ where: { id: params.id } })

  return NextResponse.json(staff)
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await prisma.staff.delete({ where: { id: params.id } })
  return NextResponse.json({ ok: true })
}
