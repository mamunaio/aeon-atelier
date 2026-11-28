'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from '../../lib/router'
import { useCart } from '../../store/cart'
import { COLLECTION, LOOKS, money, type Piece } from './looks'
import './runway.css'

const N = LOOKS.length
const two = (n: number) => String(n).padStart(2, '0')

/** stop -> [x in vw, y in svh, scale, blur in px, opacity] */
type Stop = [number, number, number, number, number]
const WIDE: Record<number, Stop> = {
  [-1]: [-25, 8, 1.42, 12, 0],
  0: [0, 0, 1, 0, 1],
  1: [18, -5, 0.72, 2, 1],
  2: [28.5, -9.5, 0.53, 5, 0.92],
  3: [35.5, -13, 0.4, 9, 0.7],
  4: [40, -15, 0.32, 13, 0],
}
const NARROW: Record<number, Stop> = {
  [-1]: [-48, 5, 1.5, 12, 0],
  0: [0, 0, 1, 0, 1],
  1: [36, -3, 0.66, 2, 1],
  2: [55, -6, 0.46, 5, 0.85],
  3: [68, -8, 0.34, 9, 0],
  4: [74, -9, 0.28, 12, 0],
}

const at = (stops: Record<number, Stop>, v: number): Stop => {
  const c = Math.max(-1, Math.min(4, v))
  const lo = Math.floor(c)
  const hi = Math.ceil(c)
  const k = c - lo
  const a = stops[lo]
  const b = stops[hi]
  return a.map((n, i) => n + (b[i] - n) * k) as Stop
}

const wrap = (v: number) => {
  while (v < -1) v += N
  while (v > N - 1) v -= N
  return v
}

export function Runway() {
  const [pos, setPos] = useState<number[]>(() => LOOKS.map((_, i) => (i === N - 1 ? -1 : i)))
  const [still, setStill] = useState<number[]>([])
  const [pull, setPull] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [ready, setReady] = useState(false)
  const [settled, setSettled] = useState(false)
  const [narrow, setNarrow] = useState(false)
  const [hot, setHot] = useState(-1)
  const [picked, setPicked] = useState<Record<string, number>>({})
  const [toast, setToast] = useState<{ text: string; key: number } | null>(null)
  const [mounted, setMounted] = useState(false)

  const addCartItem = useCart((s) => s.add)
  const cartCount = useCart((s) => s.count())
  const count = mounted ? cartCount : 0

  const root = useRef<HTMLElement>(null)
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const posRef = useRef(pos)
  const queue = useRef<ReturnType<typeof setTimeout> | null>(null)
  posRef.current = pos

  const front = Math.max(0, pos.findIndex((v) => v === 0))
  const look = LOOKS[front]
  const stops = narrow ? NARROW : WIDE

  useEffect(() => {
    setMounted(true)
    const mq = window.matchMedia('(max-width: 820px)')
    const set = () => setNarrow(mq.matches)
    set()
    mq.addEventListener('change', set)
    const t = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)))
    const done = setTimeout(() => setSettled(true), 2300)
    return () => {
      mq.removeEventListener('change', set)
      cancelAnimationFrame(t)
      clearTimeout(done)
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(timer)
  }, [toast])

  const step = useCallback((d: 1 | -1) => {
    setHot(-1)
    const jumped: number[] = []
    const now = posRef.current.map((v, i) => {
      if (v >= N - 1) {
        jumped.push(i)
        return v - N
      }
      return v
    })
    const from = now.map((v, i) => {
      if (v - d < -1) {
        if (!jumped.includes(i)) jumped.push(i)
        return N - 1
      }
      return v
    })
    const to = now.map((v) => (v - d < -1 ? v - d + N : v - d))
    posRef.current = to
    if (jumped.length) {
      setStill(jumped)
      setPos(from)
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          setStill([])
          setPos(to)
        })
      )
    } else {
      setPos(to)
    }
  }, [])

  const go = useCallback(
    (d: number) => {
      if (queue.current) clearTimeout(queue.current)
      const dir = d > 0 ? 1 : -1
      let left = Math.abs(d)
      const run = () => {
        if (!left) return
        step(dir)
        left -= 1
        if (left) queue.current = setTimeout(run, 380)
      }
      run()
    },
    [step]
  )

  useEffect(
    () => () => {
      if (queue.current) clearTimeout(queue.current)
    },
    []
  )

  const variantOf = (p: Piece) =>
    p.variants.find((v) => v.id === picked[p.handle]) ??
    p.variants.find((v) => v.available) ??
    p.variants[0]

  const total = look.pieces.reduce((sum, p) => sum + p.price, 0)

  const add = (pieces: Piece[], say: string) => {
    pieces.forEach((p) => {
      const v = variantOf(p)
      if (!v.available) return
      addCartItem({
        productId: `lookbook-${p.handle}`,
        name: p.title,
        price: Math.round((p.price / 100) * 4.42), // Convert USD cents -> store base MYR
        qty: 1,
        styleId: `look-${look.name.toLowerCase()}`,
        styleName: `${look.name} Look`,
        colorName: look.name,
        colorHex: look.tone,
        size: v.title,
        fabric: 'Atelier Runway',
        kind: p.kind,
        previewImage: p.image,
        stock: 'in_stock',
      })
    })
    setToast({ text: say, key: Date.now() })
  }

  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if ((e.target as HTMLElement).closest('.rw-spot')) return
    drag.current = { x: e.clientX, y: e.clientY, moved: false }
  }

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.moved) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return
      d.moved = true
      setDragging(true)
      setHot(-1)
      ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
    }
    const width = root.current?.clientWidth || 1
    setPull(Math.max(-1.4, Math.min(1.4, -dx / (width * (narrow ? 0.42 : 0.2)))))
  }

  const onUp = () => {
    const d = drag.current
    drag.current = null
    if (!d || !d.moved) return
    const steps = Math.abs(pull) > 0.22 ? (pull > 0 ? 1 : -1) : 0
    const shown = posRef.current.map((v) => wrap(v - pull))
    const target = posRef.current
      .map((v) => (v >= N - 1 ? v - N : v))
      .map((v) => (v - steps < -1 ? v - steps + N : v - steps))
    posRef.current = target
    setStill(LOOKS.map((_, i) => i))
    setPos(shown)
    setPull(0)
    setDragging(false)
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setStill([])
        setPos(target)
      })
    )
  }

  const upRef = useRef(onUp)
  upRef.current = onUp
  useEffect(() => {
    const up = () => upRef.current()
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('blur', up)
    return () => {
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('blur', up)
    }
  }, [])

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      go(1)
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      go(-1)
    }
  }

  const onPointer = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || !root.current) return
    const r = root.current.getBoundingClientRect()
    root.current.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3))
  }

  return (
    <section
      ref={root}
      className={`rw${ready ? ' is-ready' : ''}${settled ? ' is-settled' : ''}${dragging ? ' is-drag' : ''}`}
      style={{ '--tone': look.tone } as React.CSSProperties}
      onPointerMove={onPointer}
    >
      <div className="rw-grain" aria-hidden="true" />

      <div className="rw-intro">
        <p className="rw-season">{COLLECTION.season} · The lookbook</p>
        <h1 className="rw-title">
          {COLLECTION.title.split('\n').map((l) => (
            <span key={l}>
              <i>{l}</i>
            </span>
          ))}
        </h1>
      </div>

      {/* the giant numeral behind everything, rolling with the look */}
      <div className="rw-numeral" aria-hidden="true">
        <span style={{ '--n': front } as React.CSSProperties}>
          {LOOKS.map((_, i) => (
            <b key={i}>{two(i + 1)}</b>
          ))}
        </span>
      </div>

      <div className="rw-floor" aria-hidden="true" />
      <div className="rw-pool" aria-hidden="true" />

      <div
        className="rw-stage"
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label="Looks"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onKeyDown={onKey}
      >
        {LOOKS.map((l, i) => {
          const v = wrap(pos[i] - pull)
          const [x, y, s, b, o] = at(stops, ready ? v : Math.min(4, v + 1.6))
          const isFront = pos[i] === 0 && !dragging
          const waiting = pos[i] >= 1 && pos[i] <= 3
          return (
            <div
              key={l.name}
              className={`rw-figure${isFront ? ' is-front' : ''}${still.includes(i) ? ' is-still' : ''}`}
              aria-hidden={!isFront}
              style={{
                '--x': x.toFixed(3),
                '--y': y.toFixed(3),
                '--s': s.toFixed(4),
                '--b': `${b.toFixed(2)}px`,
                '--o': (ready ? o : 0).toFixed(3),
                '--d': Math.max(0, v).toFixed(2),
                '--i': i,
                zIndex: v < -0.5 ? 30 : Math.round(20 - v * 4),
                pointerEvents: o < 0.3 ? 'none' : undefined,
                cursor: waiting ? 'pointer' : undefined,
              } as React.CSSProperties}
              onClick={() => {
                if (waiting && !drag.current?.moved) go(pos[i])
              }}
            >
              <div className="rw-lean">
                <span className="rw-shadow" />
                <div className="rw-body">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="rw-refl" src={l.model} alt="" draggable={false} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="rw-img" src={l.model} alt={isFront ? l.alt : ''} draggable={false} />
                  {isFront &&
                    l.pieces.map((p, k) => (
                      <button
                        key={p.handle}
                        type="button"
                        className={`rw-spot${hot === k ? ' is-hot' : ''}${p.spot[0] > 60 ? ' rw-spot--left' : ''}`}
                        style={{ left: `${p.spot[0]}%`, top: `${p.spot[1]}%`, '--k': k } as React.CSSProperties}
                        aria-label={`${p.title}, ${money(p.price)}`}
                        onPointerEnter={() => setHot(k)}
                        onPointerLeave={() => setHot(-1)}
                        onFocus={() => setHot(k)}
                        onBlur={() => setHot(-1)}
                        onClick={(e) => {
                          e.stopPropagation()
                          setHot(k)
                        }}
                      >
                        <i />
                        <span className="rw-tag">
                          {p.title} · {money(p.price)}
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* the look in front: its name, and buying it whole */}
      <div className="rw-look" key={`look-${front}`}>
        <p className="rw-count">
          <span>Look {two(front + 1)}</span> <span>/ {two(N)}</span>
        </p>
        <h2 className="rw-name">
          <span>{look.name}</span>
        </h2>
        <p className="rw-line">{look.line}</p>
        <button
          type="button"
          className="rw-all"
          onClick={() => add(look.pieces, `Look ${two(front + 1)} added to your bag`)}
        >
          <span>Add the look</span>
          <span>{money(total)}</span>
        </button>
      </div>

      {/* its pieces */}
      <ul className="rw-pieces" key={`pieces-${front}`} role="list" aria-label={`Pieces in look ${front + 1}`}>
        {look.pieces.map((p, k) => {
          const v = variantOf(p)
          return (
            <li
              key={p.handle}
              className={`rw-piece${hot === k ? ' is-hot' : ''}`}
              style={{ '--k': k } as React.CSSProperties}
              onPointerEnter={() => setHot(k)}
              onPointerLeave={() => setHot(-1)}
            >
              <span className="rw-thumb">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image} alt="" draggable={false} />
              </span>
              <div className="rw-info">
                <p className="rw-no">
                  {two(front + 1)}.{k + 1}
                </p>
                <h3>{p.title}</h3>
                <p className="rw-price">
                  <b>{money(p.price)}</b>
                  {p.compareAt && p.compareAt > p.price ? <s>{money(p.compareAt)}</s> : null}
                </p>
                <div className="rw-buy">
                  {p.variants.length > 1 ? (
                    <label className="rw-size">
                      <span className="rw-sr">Size of {p.title}</span>
                      <select
                        value={v.id}
                        onChange={(e) => setPicked((s) => ({ ...s, [p.handle]: Number(e.target.value) }))}
                      >
                        {p.variants.map((x) => (
                          <option key={x.id} value={x.id} disabled={!x.available}>
                            {x.title}
                            {x.available ? '' : ' · sold out'}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <span className="rw-one">{p.variants[0].title}</span>
                  )}
                  <button
                    type="button"
                    className="rw-add"
                    aria-label={`Add ${p.title} to bag`}
                    onClick={() => add([p], `${p.title} added to your bag`)}
                  >
                    +
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      <div className="rw-step">
        <button type="button" aria-label="Previous look" onClick={() => go(-1)}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M20 12H5M11 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </button>
        <div className="rw-ticks" role="tablist" aria-label="Choose a look">
          {LOOKS.map((l, i) => (
            <button
              key={l.name}
              type="button"
              role="tab"
              aria-selected={i === front}
              aria-label={`Look ${i + 1}, ${l.name}`}
              className={i === front ? 'is-on' : ''}
              onClick={() => {
                const d = (i - front + N) % N
                go(d > N / 2 ? d - N : d)
              }}
            >
              <i />
            </button>
          ))}
        </div>
        <button type="button" aria-label="Next look" onClick={() => go(1)}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </button>
      </div>

      <p className="rw-hint" aria-hidden="true">
        <i />
        Drag to walk the runway
      </p>

      <div className="rw-toast" role="status" aria-live="polite">
        {toast ? (
          <p key={toast.key}>
            <span>{toast.text}</span>
            <Link to="/cart">View bag ({count})</Link>
          </p>
        ) : null}
      </div>
    </section>
  )
}
