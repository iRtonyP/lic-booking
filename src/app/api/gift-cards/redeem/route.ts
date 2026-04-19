export const dynamic = "force-dynamic"
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { cardNumber, amount, note, redeemedBy } = await req.json()
  const cleanCard = cardNumber.replace(/-/g, '')

  const card = await prisma.giftCard.findUnique({ where: { cardNumber: cleanCard } })
  if (!card) return NextResponse.json({ error: 'Gift card not found' }, { status: 404 })
  if (card.status === 'expired') return NextResponse.json({ error: 'Gift card has expired' }, { status: 400 })
  if (card.status === 'depleted') return NextResponse.json({ error: 'Gift card has no remaining balance' }, { status: 400 })
  if (card.status === 'void') return NextResponse.json({ error: 'Gift card has been voided' }, { status: 400 })
  if (card.status !== 'active') return NextResponse.json({ error: 'Gift card is not active' }, { status: 400 })
  if (new Date() > card.expiresAt) return NextResponse.json({ error: 'Gift card has expired' }, { status: 400 })
  if (amount <= 0) return NextResponse.json({ error: 'Amount must be greater than 0' }, { status: 400 })
  if (amount > card.balance) return NextResponse.json({ error: `Insufficient balance. Available: $${card.balance.toFixed(2)}` }, { status: 400 })

  const newBalance = Math.round((card.balance - amount) * 100) / 100

  await prisma.$transaction([
    prisma.giftCardRedemption.create({
      data: { giftCardId: card.id, amount, note: note || null, redeemedBy: redeemedBy || null },
    }),
    prisma.giftCard.update({
      where: { id: card.id },
      data: { balance: newBalance, status: newBalance === 0 ? 'depleted' : 'active' },
    }),
  ])

  return NextResponse.json({ success: true, amountRedeemed: amount, remainingBalance: newBalance })
}
