import { prisma } from '@/lib/prisma'
import { generateCardNumber, cardExpiryDate } from '@/lib/giftcard'
import { Resend } from 'resend'

export async function processGiftCardSession(sessionData: any) {
  const { purchaserName, purchaserEmail, recipientName, recipientEmail, message, amount } = sessionData.metadata

  let cardNumber = generateCardNumber()
  for (let i = 0; i < 10; i++) {
    const found = await prisma.giftCard.findUnique({ where: { cardNumber } })
    if (!found) break
    cardNumber = generateCardNumber()
  }

  const parsedAmount = parseFloat(amount)
  const expiresAt = cardExpiryDate()

  const card = await prisma.giftCard.create({
    data: {
      cardNumber, amount: parsedAmount, balance: parsedAmount,
      purchaserName, purchaserEmail, recipientName, recipientEmail,
      message: message || null,
      stripeSessionId: sessionData.id,
      stripePaymentId: sessionData.payment_intent || null,
      status: 'active', expiresAt,
    }
  })

  const formatted = `${cardNumber.slice(0,4)}-${cardNumber.slice(4,8)}-${cardNumber.slice(8,12)}-${cardNumber.slice(12,16)}`
  const expiry = expiresAt.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
  const barcodeUrl = `https://barcodeapi.org/api/128/${cardNumber}`
  const qrDataUrl = `https://api.qrserver.com/v1/create-qr-code/?data=${cardNumber}&size=300x300&margin=10`
  const resend = new Resend(process.env.RESEND_API_KEY!)

  await Promise.all([
    resend.emails.send({
      from: 'LiC Nails <gifting@licnails.com>',
      to: [recipientEmail],
      subject: `🎁 You received a $${parsedAmount} LiC Nails Gift Card!`,
      html: buildGiftCardEmail({ recipientName, purchaserName, amount: parsedAmount, cardNumber: formatted, qrDataUrl, barcodeUrl, message, expiry }),
    }),
    resend.emails.send({
      from: 'LiC Nails <gifting@licnails.com>',
      to: [purchaserEmail],
      subject: `Your LiC Nails Gift Card purchase — $${parsedAmount}`,
      html: buildConfirmationEmail({ purchaserName, recipientName, amount: parsedAmount, cardNumber: formatted, expiry }),
    }),
  ])

  return card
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
    <div style="font-size:12px;color:#aaa;margin-top:4px;">Present at checkout · LiC Nails Spa · 724-201-2299</div>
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
