# LiC Booking — Life in Color Nail Spa

Custom booking and calendar management system for a luxury nail salon.

## Quick Start

```bash
npm install
npx prisma generate && npx prisma db push && npx prisma db seed
npm run dev
```

Open http://localhost:3000

- **Booking flow:** http://localhost:3000/book
- **Admin login:** http://localhost:3000/admin/login
  - Email: `admin@licnails.com`
  - Password: `licnails2024`

## Environment Variables

```env
DATABASE_URL="file:./dev.db"          # SQLite for dev, PostgreSQL URL for prod
NEXTAUTH_SECRET="change-me"           # Random secret for JWT
NEXTAUTH_URL="http://localhost:3000"  # Your app URL
```

## Deploy to Vercel

1. Push to GitHub
2. Import in Vercel
3. Add a PostgreSQL database (Vercel Postgres or Neon)
4. Update `prisma/schema.prisma` provider from `sqlite` to `postgresql`
5. Set environment variables in Vercel dashboard
6. Deploy

## Embedding into LiC Nails Website

The booking flow at `/book/*` can be embedded into https://lic-nails-web.vercel.app via:
- **iframe:** `<iframe src="https://your-booking-url.vercel.app/book" />`
- **Link:** Add a "Book Now" button linking to the booking app
- **Subdomain:** Deploy at `book.licnails.com`

## Tech Stack

Next.js 14 · Prisma + SQLite/PostgreSQL · NextAuth.js · Tailwind CSS · FullCalendar · Zod · date-fns
