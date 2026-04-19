import Link from 'next/link'

export default function BookLanding() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
      <h2 className="text-4xl md:text-5xl font-bold mb-4">
        Book Your <span className="text-brand-gold">Experience</span>
      </h2>
      <p className="text-gray-400 mb-8 max-w-md">
        Choose your service, pick a time, and let us create something beautiful for you.
      </p>
      <Link
        href="/book/service"
        className="bg-brand-gold text-black font-semibold px-8 py-3 rounded-lg hover:bg-brand-gold/90 transition"
      >
        Start Booking
      </Link>
    </div>
  )
}
