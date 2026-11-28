'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { X, ArrowLeft, ArrowRight } from 'lucide-react'
import { LOCATION_META } from './config'
import type { CustomizerLocation } from './types'

export interface AngleSlide {
  location: CustomizerLocation
  label: string
  imageUrl: string
  layerCount: number
}

interface AnglePreviewModalProps {
  open: boolean
  productName: string
  stageTone: string
  slides: AngleSlide[]
  initialLocation: CustomizerLocation
  onClose: () => void
  onSelectLocation: (loc: CustomizerLocation) => void
}

type Stop = [number, number, number, number, number]
const STOPS: Record<number, Stop> = {
  [-1]: [-24, 6, 1.38, 10, 0],
  0: [0, 0, 1, 0, 1],
  1: [20, -4, 0.72, 2.5, 0.92],
  2: [32, -8, 0.52, 5.5, 0.75],
  3: [40, -11, 0.38, 9, 0.5],
  4: [46, -13, 0.3, 12, 0],
}

const at = (v: number): Stop => {
  if (!Number.isFinite(v)) return STOPS[0]
  const c = Math.max(-1, Math.min(4, v))
  const lo = Math.floor(c)
  const hi = Math.ceil(c)
  const k = c - lo
  const a = STOPS[lo] ?? STOPS[0]
  const b = STOPS[hi] ?? STOPS[4]
  return a.map((n, i) => n + (b[i] - n) * k) as Stop
}

export function AnglePreviewModal({
  open,
  productName,
  stageTone,
  slides,
  initialLocation,
  onClose,
  onSelectLocation,
}: AnglePreviewModalProps) {
  const n = slides.length
  const initialIdx = Math.max(
    0,
    slides.findIndex((s) => s.location === initialLocation)
  )
  const [pos, setPos] = useState<number[]>(() =>
    slides.map((_, i) => (i - initialIdx + n) % n)
  )
  const [pull, setPull] = useState(0)
  const [dragging, setDragging] = useState(false)
  const dragRef = useRef<{ x: number; moved: boolean } | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open || n === 0) return
    const idx = Math.max(
      0,
      slides.findIndex((s) => s.location === initialLocation)
    )
    setPos(slides.map((_, i) => (i - idx + n) % n))
    setPull(0)
  }, [open, initialLocation, n, slides])

  const wrap = useCallback(
    (v: number) => {
      if (n <= 1) return 0
      while (v < -1) v += n
      while (v > n - 1) v -= n
      return v
    },
    [n]
  )

  const activePos =
    pos.length === n ? pos : slides.map((_, i) => (i - initialIdx + n) % n)

  const step = useCallback(
    (dir: 1 | -1) => {
      if (n <= 1) return
      setPos((prev) => {
        const base = prev.length === n ? prev : slides.map((_, i) => (i - initialIdx + n) % n)
        return base.map((v) => wrap(v - dir))
      })
    },
    [n, wrap, slides, initialIdx]
  )

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose, step])

  if (!open || n === 0) return null

  const frontIdx = Math.max(
    0,
    activePos.findIndex((v) => Math.round(v) === 0)
  )
  const activeSlide = slides[frontIdx] ?? slides[0]

  const onPointerDown = (e: React.PointerEvent) => {
    if (n <= 1) return
    dragRef.current = { x: e.clientX, moved: false }
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current
    if (!d) return
    const dx = e.clientX - d.x
    if (!d.moved) {
      if (Math.abs(dx) < 8) return
      d.moved = true
      setDragging(true)
    }
    const w = stageRef.current?.clientWidth || 1
    setPull(Math.max(-1.2, Math.min(1.2, -dx / (w * 0.25))))
  }

  const onPointerUp = () => {
    const d = dragRef.current
    dragRef.current = null
    if (!d || !d.moved) return
    if (Math.abs(pull) > 0.22) {
      step(pull > 0 ? 1 : -1)
    }
    setPull(0)
    setDragging(false)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden select-none"
      style={{
        backgroundColor: stageTone,
        transition: 'background-color 0.8s cubic-bezier(0.65, 0, 0.15, 1)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Runway Angle Preview"
    >
      {/* Overhead spotlight + diagonal floor beam + grain */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 70% at 48% 32%, rgba(255,255,255,0.68), transparent 70%), linear-gradient(180deg, transparent 58%, rgba(0,0,0,0.08))',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          background: 'linear-gradient(100deg, rgba(255,255,255,0.5), rgba(255,255,255,0.08) 70%)',
          clipPath: 'polygon(8% 100%, 74% 100%, 93% 68%, 84% 68%)',
        }}
      />

      {/* Giant rolling italic numeral */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 overflow-hidden h-[0.8em] text-[min(52vw,76vh)] leading-[0.8] italic text-white/50 mix-blend-soft-light"
        style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
      >
        <div
          className="transition-transform duration-700 ease-out"
          style={{ transform: `translateY(${frontIdx * -0.8}em)` }}
        >
          {slides.map((s, i) => (
            <div key={s.location} className="h-[0.8em] tabular-nums">
              {String(i + 1).padStart(2, '0')}
            </div>
          ))}
        </div>
      </div>

      {/* Top Bar */}
      <header className="relative z-20 flex items-center justify-between px-6 sm:px-10 py-5 text-[#18181B]">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#52525B]">
            Runway Angle Preview
          </p>
          <h2 className="text-lg sm:text-xl font-semibold tracking-tight">{productName}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 rounded-full bg-[#18181B] text-[#F2EFE9] px-4 py-2 text-xs font-mono uppercase tracking-wider hover:bg-[#E03E36] transition-colors"
        >
          <X size={14} />
          Back to Studio
        </button>
      </header>

      {/* Depth Runway Stage */}
      <div
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className={`relative z-10 flex-1 flex items-center justify-center touch-pan-y ${
          dragging ? 'cursor-grabbing' : n > 1 ? 'cursor-grab' : ''
        }`}
      >
        {slides.map((slide, i) => {
          const baseV = activePos[i] ?? 0
          const v = wrap(baseV - pull)
          const [x, y, s, b, o] = at(v)
          const isFront = Math.round(baseV) === 0 && !dragging
          const waiting = baseV >= 1 && baseV <= 3
          return (
            <div
              key={slide.location}
              onClick={() => {
                if (waiting && !dragRef.current?.moved) {
                  setPos(activePos.map((p) => wrap(p - baseV)))
                }
              }}
              className={`absolute bottom-[8vh] h-[min(64vh,520px)] origin-bottom ${
                dragging ? '' : 'transition-[transform,opacity,filter] duration-1000 ease-[cubic-bezier(0.65,0,0.15,1)]'
              }`}
              style={{
                transform: `translate(${x}vw, ${y}vh) scale(${s})`,
                filter: `blur(${b.toFixed(1)}px)`,
                opacity: o,
                zIndex: v < -0.5 ? 30 : Math.round(20 - v * 4),
                cursor: waiting ? 'pointer' : undefined,
              }}
            >
              <div className="relative h-full">
                <img
                  src={slide.imageUrl}
                  alt={`${productName} - ${slide.label}`}
                  draggable={false}
                  className="h-full w-auto object-contain drop-shadow-[0_24px_32px_rgba(24,24,27,0.22)]"
                />
                {/* Mirrored floor reflection */}
                <img
                  src={slide.imageUrl}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="pointer-events-none absolute left-0 top-[98%] h-full w-auto object-contain -scale-y-100 opacity-20 blur-[2px]"
                  style={{
                    WebkitMaskImage: 'linear-gradient(to bottom, transparent 78%, #000)',
                    maskImage: 'linear-gradient(to bottom, transparent 78%, #000)',
                  }}
                />
              </div>
              {isFront && (
                <div className="mt-2 text-center">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelectLocation(slide.location)
                      onClose()
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-white/75 backdrop-blur-md px-3.5 py-1 text-[11px] font-mono uppercase tracking-[0.14em] text-[#18181B] border border-black/10 hover:bg-white transition-colors"
                  >
                    <span>{LOCATION_META[slide.location]?.label ?? slide.label}</span>
                    <span className="text-[#52525B]">· {slide.layerCount} layers · Edit</span>
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Bottom Controls */}
      <footer className="relative z-20 flex items-center justify-between px-6 sm:px-10 py-5 text-[#18181B]">
        <div className="hidden sm:block text-xs font-mono uppercase tracking-[0.14em] text-[#3F3F46]">
          Angle {String(frontIdx + 1).padStart(2, '0')} / {String(n).padStart(2, '0')} ·{' '}
          {activeSlide.label}
        </div>

        {n > 1 && (
          <div className="mx-auto sm:mx-0 flex items-center gap-3">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous angle"
              className="h-10 w-10 rounded-full border border-black/25 grid place-items-center hover:bg-[#18181B] hover:text-white transition-colors"
            >
              <ArrowLeft size={16} />
            </button>
            <div className="flex items-center gap-1.5">
              {slides.map((s, i) => (
                <button
                  key={s.location}
                  type="button"
                  onClick={() => setPos(slides.map((_, j) => (j - i + n) % n))}
                  aria-label={`View ${s.label}`}
                  className="py-2 px-0.5"
                >
                  <span
                    className={`block w-5 rounded-full bg-[#18181B] transition-all ${
                      i === frontIdx ? 'h-1 opacity-100' : 'h-0.5 opacity-25'
                    }`}
                  />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next angle"
              className="h-10 w-10 rounded-full border border-black/25 grid place-items-center hover:bg-[#18181B] hover:text-white transition-colors"
            >
              <ArrowRight size={16} />
            </button>
          </div>
        )}

        <div className="hidden sm:flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.16em] text-[#52525B]">
          <span>Drag or use arrows</span>
        </div>
      </footer>
    </div>
  )
}
