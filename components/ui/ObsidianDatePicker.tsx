'use client'

import { useEffect, useRef, useState } from 'react'
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react'

interface Props {
  value: string // YYYY-MM-DD
  onChange: (val: string) => void
  placeholder?: string
  required?: boolean
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function toISO(y: number, m: number, d: number) {
  return `${y}-${pad(m + 1)}-${pad(d)}`
}

function formatDisplay(iso: string) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return `${MONTHS[m - 1]?.slice(0, 3)} ${d}, ${y}`
}

export function ObsidianDatePicker({
  value,
  onChange,
  placeholder = 'Select date',
  required = false,
}: Props) {
  const today = new Date()
  const parsed = value ? value.split('-').map(Number) : null
  const [open, setOpen] = useState(false)
  const [viewYear, setViewYear] = useState(parsed?.[0] || today.getFullYear())
  const [viewMonth, setViewMonth] = useState(
    parsed?.[1] ? parsed[1] - 1 : today.getMonth()
  )
  const rootRef = useRef<HTMLDivElement>(null)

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

  const firstDay = new Date(viewYear, viewMonth, 1).getDay()
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
  const todayISO = toISO(today.getFullYear(), today.getMonth(), today.getDate())

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11)
      setViewYear((y) => y - 1)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0)
      setViewYear((y) => y + 1)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  const cells: (number | null)[] = []
  for (let i = 0; i < firstDay; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)

  return (
    <div ref={rootRef} className="relative">
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          value={value}
          onChange={() => {}}
          className="sr-only"
        />
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`input flex items-center justify-between gap-2 text-left cursor-pointer ${
          open ? 'border-[#C6A87C]/60 ring-2 ring-[#C6A87C]/20' : ''
        }`}
      >
        <span className={value ? 'text-[#F2EFE9]' : 'text-[#6E6860]'}>
          {value ? formatDisplay(value) : placeholder}
        </span>
        <CalendarIcon size={15} className="text-[#C6A87C] shrink-0" />
      </button>

      {open && (
        <div className="absolute left-0 top-[calc(100%+8px)] z-50 w-72 rounded-2xl border border-white/15 bg-[#0b0b0f] p-4 shadow-[0_24px_60px_rgba(0,0,0,0.88)]">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <span className="font-display text-sm font-medium text-[#F2EFE9]">
              {MONTHS[viewMonth]} {viewYear}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={prevMonth}
                className="h-7 w-7 rounded-full border border-white/10 bg-white/[0.03] grid place-items-center text-[#9E988E] hover:text-[#F2EFE9] hover:border-white/25 transition cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                onClick={nextMonth}
                className="h-7 w-7 rounded-full border border-white/10 bg-white/[0.03] grid place-items-center text-[#9E988E] hover:text-[#F2EFE9] hover:border-white/25 transition cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          {/* Weekdays */}
          <div className="grid grid-cols-7 gap-1 pt-3 pb-1 text-center">
            {WEEKDAYS.map((wd) => (
              <span
                key={wd}
                className="font-mono text-[10px] uppercase tracking-wider text-[#9E988E]"
              >
                {wd}
              </span>
            ))}
          </div>

          {/* Days */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {cells.map((day, idx) => {
              if (!day) return <span key={`empty-${idx}`} />
              const iso = toISO(viewYear, viewMonth, day)
              const isSelected = iso === value
              const isToday = iso === todayISO
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    onChange(iso)
                    setOpen(false)
                  }}
                  className={`h-8 w-full rounded-lg text-xs font-medium transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#F2EFE9] text-[#09090B] font-semibold'
                      : isToday
                      ? 'border border-[#C6A87C]/60 text-[#C6A87C] hover:bg-white/10'
                      : 'text-[#F2EFE9] hover:bg-white/10'
                  }`}
                >
                  {day}
                </button>
              )
            })}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-3 mt-3 border-t border-white/10 text-xs">
            <button
              type="button"
              onClick={() => {
                onChange('')
                setOpen(false)
              }}
              className="text-[#9E988E] hover:text-[#F2EFE9] transition cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => {
                setViewYear(today.getFullYear())
                setViewMonth(today.getMonth())
                onChange(todayISO)
                setOpen(false)
              }}
              className="font-medium text-[#C6A87C] hover:text-[#F2EFE9] transition cursor-pointer"
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
