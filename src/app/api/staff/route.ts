export const dynamic = "force-dynamic"
import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET() {
  const staff = await prisma.staff.findMany({ where: { isActive: true }, select: { id: true, name: true } })
  return NextResponse.json(staff)
}
