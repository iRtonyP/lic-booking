export const dynamic = "force-dynamic"
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Cascade delete redemptions first
  await prisma.giftCardRedemption.deleteMany({ where: { giftCardId: params.id } })
  await prisma.giftCard.delete({ where: { id: params.id } })

  return NextResponse.json({ success: true })
}
