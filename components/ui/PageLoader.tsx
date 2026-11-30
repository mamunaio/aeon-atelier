'use client'

export function PageLoader() {
  return (
    <div className="min-h-[70vh] grid place-items-center">
      <div className="flex flex-col items-center gap-4">
        <div className="h-12 w-12 rounded-2xl border border-white/10 bg-[#0b0b0f] grid place-items-center font-display text-lg font-medium text-[#C6A87C]">
          禅
        </div>
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 rounded-full bg-[#C6A87C] animate-pulse"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
