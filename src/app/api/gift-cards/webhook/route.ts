export const dynamic = "force-dynamic"
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateCardNumber, cardExpiryDate } from '@/lib/giftcard'
import QRCode from 'qrcode'
import { Resend } from 'resend'
import Stripe from 'stripe'
import { processGiftCardSession } from '@/lib/processGiftCard'



export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')

  if (!sig) {
    return NextResponse.json({ error: 'No signature' }, { status: 400 })
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_placeholder', {
    apiVersion: '2024-06-20' as any,
  })

  let event: any
  try {
    event = stripe.webhooks.constructEvent(body, sig, (process.env.STRIPE_WEBHOOK_SECRET || '').trim())
  } catch (err: any) {
    console.error('Webhook signature error:', err.message)
    return NextResponse.json({ error: `Webhook error: ${err.message}` }, { status: 400 })
  }

  try {
    if (event.type === 'checkout.session.completed') {
      await processGiftCardSession(event.data.object)
    }
  } catch (err: any) {
    console.error('Webhook processing error:', err)
    return NextResponse.json({ error: 'Processing failed', detail: err.message }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}

function buildGiftCardEmail({ recipientName, purchaserName, amount, cardNumber, qrDataUrl, barcodeUrl, message, expiry }: any) {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:Georgia,serif;">
<div style="max-width:600px;margin:0 auto;background:#fff;">
  <div style="background:#0a0a0a;padding:40px;text-align:center;">
    <div style="font-size:28px;font-weight:900;color:#C9A96E;letter-spacing:3px;">LiC NAILS</div>
    <div style="font-size:13px;color:#999;letter-spacing:2px;margin-top:4px;">LUXURY NAIL SPA</div>
  </div>
  <div style="padding:40px;text-align:center;background:linear-gradient(135deg,#1a1a1a,#2a2a2a);">
    <div style="font-size:48px;margin-bottom:8px;">🎁</div>
    <div style="font-size:14px;color:#C9A96E;letter-spacing:2px;text-transform:uppercase;">Gift Card</div>
    <div style="font-size:56px;font-weight:900;color:#fff;margin:8px 0;">$${amount}</div>
    <div style="font-size:15px;color:#ccc;">for ${recipientName}</div>
    ${message ? `<div style="margin-top:20px;padding:16px;background:rgba(201,169,110,0.1);border-left:3px solid #C9A96E;border-radius:4px;text-align:left;color:#ccc;font-style:italic;">"${message}"<br><span style="font-size:12px;color:#888;margin-top:8px;display:block;">— ${purchaserName}</span></div>` : ''}
  </div>
  <div style="padding:40px;text-align:center;">
    <div style="font-size:13px;color:#888;letter-spacing:1px;text-transform:uppercase;margin-bottom:8px;">Card Number</div>
    <div style="font-size:24px;font-weight:700;color:#0a0a0a;letter-spacing:4px;font-family:monospace;background:#f8f8f8;padding:16px;border-radius:8px;border:1px solid #e0e0e0;">${cardNumber}</div>
    <div style="margin:32px 0;">
      <div style="font-size:13px;color:#888;letter-spacing:1px;text-transform:uppercase;margin-bottom:12px;">Scan QR Code to Redeem</div>
      <img src="${qrDataUrl}" width="180" height="180" style="border:8px solid #fff;box-shadow:0 4px 20px rgba(0,0,0,0.1);border-radius:8px;" alt="QR Code" />
    </div>
    <div style="margin:24px 0;">
      <div style="font-size:13px;color:#888;letter-spacing:1px;text-transform:uppercase;margin-bottom:12px;">Barcode</div>
      <img src="${barcodeUrl}" width="280" height="80" style="max-width:100%;" alt="Barcode" />
    </div>
    <div style="font-size:12px;color:#aaa;margin-top:24px;">Valid for 3 years · Expires ${expiry}</div>
    <div style="font-size:12px;color:#aaa;margin-top:4px;">Present at checkout at LiC Nails Spa · 724-201-2299</div>
  </div>
  <div style="background:#0a0a0a;padding:24px;text-align:center;">
    <div style="font-size:12px;color:#666;">LiC Nails Spa · licnails.com</div>
  </div>
</div></body></html>`
}

function buildConfirmationEmail({ purchaserName, recipientName, amount, cardNumber, expiry }: any) {
  return `<!DOCTYPE html>
<html><body style="margin:0;padding:0;background:#f5f5f5;font-family:Georgia,serif;">
<div style="max-width:600px;margin:0 auto;background:#fff;">
  <div style="background:#0a0a0a;padding:40px;text-align:center;">
    <div style="font-size:28px;font-weight:900;color:#C9A96E;letter-spacing:3px;">LiC NAILS</div>
  </div>
  <div style="padding:40px;">
    <h2 style="color:#0a0a0a;font-size:22px;">Thank you, ${purchaserName}! 🎉</h2>
    <p style="color:#666;line-height:1.6;">Your $${amount} gift card has been sent to <strong>${recipientName}</strong>.</p>
    <div style="background:#f8f8f8;border:1px solid #e0e0e0;border-radius:8px;padding:20px;margin:24px 0;">
      <div style="font-size:13px;color:#888;margin-bottom:4px;">Card Number</div>
      <div style="font-size:20px;font-weight:700;letter-spacing:3px;font-family:monospace;color:#0a0a0a;">${cardNumber}</div>
      <div style="font-size:12px;color:#aaa;margin-top:8px;">Expires ${expiry}</div>
    </div>
    <p style="color:#666;font-size:13px;">Questions? Call us at 724-201-2299</p>
  </div>
  <div style="background:#0a0a0a;padding:24px;text-align:center;">
    <div style="font-size:12px;color:#666;">LiC Nails Spa · licnails.com</div>
  </div>
</div></body></html>`
}
