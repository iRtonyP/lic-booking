export const dynamic = "force-dynamic"
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  const cardNumber = req.nextUrl.searchParams.get('card')?.replace(/-/g, '')
  if (!cardNumber) return NextResponse.json({ error: 'Card number required' }, { status: 400 })

  const card = await prisma.giftCard.findUnique({
    where: { cardNumber },
    include: { redemptions: { orderBy: { createdAt: 'desc' } } },
  })

  if (!card) return NextResponse.json({ error: 'Gift card not found' }, { status: 404 })

  // Check expiry
  if (new Date() > card.expiresAt && card.status === 'active') {
    await prisma.giftCard.update({ where: { id: card.id }, data: { status: 'expired' } })
    return NextResponse.json({ ...card, status: 'expired' })
  }

  return NextResponse.json(card)
}
