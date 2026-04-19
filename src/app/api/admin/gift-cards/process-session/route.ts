export const dynamic = "force-dynamic"
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { processGiftCardSession } from '@/lib/processGiftCard'

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { stripeSessionId } = await req.json()
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) return NextResponse.json({ error: 'Stripe not configured' }, { status: 500 })

  // Fetch session from Stripe
  const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${stripeSessionId}`, {
    headers: { 'Authorization': `Bearer ${key}` },
  })
  const stripeSession = await res.json()
  if (!res.ok) return NextResponse.json({ error: stripeSession.error?.message }, { status: 400 })

  const card = await processGiftCardSession(stripeSession)
  return NextResponse.json({ success: true, cardNumber: card.cardNumber })
}
