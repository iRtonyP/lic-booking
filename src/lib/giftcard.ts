import crypto from 'crypto'

export function generateCardNumber(): string {
  // 16 cryptographically random digits
  const buf = crypto.randomBytes(8)
  let num = ''
  for (let i = 0; i < 8; i++) num += String(buf[i] % 10)
  // Ensure 16 digits total
  const extra = crypto.randomBytes(8)
  for (let i = 0; i < 8; i++) num += String(extra[i] % 10)
  return num.slice(0, 16)
}

export function formatCardNumber(n: string): string {
  return `${n.slice(0,4)}-${n.slice(4,8)}-${n.slice(8,12)}-${n.slice(12,16)}`
}

export function cardExpiryDate(): Date {
  const d = new Date()
  d.setFullYear(d.getFullYear() + 3)
  return d
}

export const GIFT_CARD_AMOUNTS = [25, 50, 75, 100, 150, 200, 250, 500]
