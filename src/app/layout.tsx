import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'LiC Nails — Book Your Experience',
  description: 'Book your luxury nail experience at Life in Color Nail Spa',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-brand-bg text-white min-h-screen`}>
        {children}
      </body>
    </html>
  )
}
