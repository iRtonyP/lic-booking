export const dynamic = "force-dynamic"
import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { amount, purchaserName, purchaserEmail, recipientName, recipientEmail, message } = body

    if (!amount || !purchaserName || !purchaserEmail || !recipientName || !recipientEmail) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const key = process.env.STRIPE_SECRET_KEY
    if (!key) return NextResponse.json({ error: 'Stripe not configured' }, { status: 500 })

    // Use raw Stripe API to avoid version conflicts
    const params = new URLSearchParams()
    params.append('mode', 'payment')
    params.append('payment_method_types[]', 'card')
    params.append('line_items[0][price_data][currency]', 'usd')
    params.append('line_items[0][price_data][product_data][name]', `LiC Nails Gift Card — $${amount}`)
    params.append('line_items[0][price_data][product_data][description]', `Gift card for ${recipientName}`)
    params.append('line_items[0][price_data][unit_amount]', String(amount * 100))
    params.append('line_items[0][quantity]', '1')
    params.append('metadata[purchaserName]', purchaserName)
    params.append('metadata[purchaserEmail]', purchaserEmail)
    params.append('metadata[recipientName]', recipientName)
    params.append('metadata[recipientEmail]', recipientEmail)
    params.append('metadata[message]', message || '')
    params.append('metadata[amount]', String(amount))
    params.append('customer_email', purchaserEmail)
    const host = req.headers.get('host') || 'lic-booking-eight.vercel.app'
    const proto = host.includes('localhost') ? 'http' : 'https'
    const baseUrl = `${proto}://${host}`
    params.append('success_url', `${baseUrl}/gift-cards/success?session_id={CHECKOUT_SESSION_ID}`)
    params.append('cancel_url', `${baseUrl}/gift-cards`)

    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    })

    const data = await res.json()
    if (!res.ok) {
      console.error('Stripe error:', JSON.stringify(data))
      return NextResponse.json({ error: data.error?.message || 'Stripe error' }, { status: 500 })
    }

    return NextResponse.json({ url: data.url })
  } catch (err: any) {
    console.error('Checkout error:', err)
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 })
  }
}
