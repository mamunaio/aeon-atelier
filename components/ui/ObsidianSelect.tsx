'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'

interface Props {
  value: string
  onChange: (val: string) => void
  options: string[]
  searchable?: boolean
  searchPlaceholder?: string
}

export function ObsidianSelect({
  value,
  onChange,
  options,
  searchable = false,
  searchPlaceholder = 'Search...',
}: Props) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  useEffect(() => {
    if (open && searchable) {
      setQuery('')
      setTimeout(() => searchRef.current?.focus(), 20)
    }
  }, [open, searchable])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((opt) => opt.toLowerCase().includes(q))
  }, [options, query])

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`input flex items-center justify-between gap-2 text-left cursor-pointer ${
          open ? 'border-[#C6A87C]/60 ring-2 focus:ring-[#C6A87C]/20' : ''
        }`}
      >
        <span className="text-[#F2EFE9] truncate">{value}</span>
        <ChevronDown
          size={15}
          className={`text-[#9E988E] shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#C6A87C]' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 rounded-2xl border border-white/15 bg-[#0b0b0f] shadow-[0_24px_60px_rgba(0,0,0,0.88)] overflow-hidden">
          {searchable && (
            <div className="p-2 border-b border-white/10 bg-[#0b0b0f]">
              <div className="relative">
                <Search
                  size={13}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9E988E]"
                />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full rounded-xl border border-white/10 bg-[#121216] pl-8 pr-3 py-2 text-xs text-[#F2EFE9] placeholder:text-[#6E6860] outline-none focus:border-[#C6A87C]/60"
                />
              </div>
            </div>
          )}

          <div className="max-h-60 overflow-y-auto p-1.5">
            {filtered.length > 0 ? (
              filtered.map((opt) => {
                const active = opt === value
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      onChange(opt)
                      setOpen(false)
                    }}
                    className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs text-left transition cursor-pointer ${
                      active
                        ? 'bg-white/[0.08] text-[#F2EFE9] font-medium'
                        : 'text-[#9E988E] hover:bg-white/[0.05] hover:text-[#F2EFE9]'
                    }`}
                  >
                    <span>{opt}</span>
                    {active && <Check size={13} className="text-[#C6A87C] shrink-0" />}
                  </button>
                )
              })
            ) : (
              <div className="px-3 py-4 text-center text-xs text-[#9E988E]">
                No matching country found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
