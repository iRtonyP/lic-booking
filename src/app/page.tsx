import Link from 'next/link'

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      <h1 className="text-5xl md:text-7xl font-bold text-center mb-4">
        Life in Color<br /><span className="text-brand-gold">Nail Spa</span>
      </h1>
      <p className="text-gray-400 text-lg mb-10 text-center max-w-md">
        Luxury nail artistry — where creativity meets care.
      </p>
      <Link
        href="/book"
        className="bg-brand-gold text-black font-semibold px-8 py-4 rounded-lg text-lg hover:bg-brand-gold/90 transition"
      >
        Book Your Experience
      </Link>
    </div>
  )
}
