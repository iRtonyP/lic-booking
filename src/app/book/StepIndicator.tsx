'use client'

const steps = ['Service', 'Staff', 'Date & Time', 'Details']

export default function StepIndicator({ current }: { current: number }) {
  return (
    <div className="flex items-center justify-center gap-2 mb-8">
      {steps.map((s, i) => (
        <div key={s} className="flex items-center gap-2">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition ${
              i + 1 <= current
                ? 'bg-brand-gold border-brand-gold text-black'
                : 'border-gray-600 text-gray-500'
            }`}
          >
            {i + 1}
          </div>
          <span className={`hidden sm:inline text-sm ${i + 1 <= current ? 'text-brand-gold' : 'text-gray-500'}`}>
            {s}
          </span>
          {i < steps.length - 1 && <div className="w-8 h-px bg-gray-700" />}
        </div>
      ))}
    </div>
  )
}
