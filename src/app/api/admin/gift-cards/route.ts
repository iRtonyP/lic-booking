export const dynamic = "force-dynamic"
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const search = req.nextUrl.searchParams.get('search')

  const cards = await prisma.giftCard.findMany({
    where: search ? {
      OR: [
        { cardNumber: { contains: search.replace(/-/g, '') } },
        { recipientEmail: { contains: search, mode: 'insensitive' } },
        { purchaserEmail: { contains: search, mode: 'insensitive' } },
        { recipientName: { contains: search, mode: 'insensitive' } },
      ]
    } : undefined,
    include: { redemptions: true },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json(cards)
}
