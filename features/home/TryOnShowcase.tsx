'use client'

import { useEffect, useRef } from 'react'
import { Link } from '../../lib/router'
import './tryon.css'

const BASE = 'https://smartduke.studio/demo/hale/img'
const img = (file: string) => `${BASE}/${file}`

const PIECES = [
  { id: '02', name: 'Hoodie', colour: 'Oat', price: 120 },
  { id: '01', name: 'Overshirt', colour: 'Bone', price: 145 },
  { id: '03', name: 'Camp Shirt', colour: 'Stone', price: 110 },
  { id: '04', name: 'Chore Jacket', colour: 'Olive', price: 185 },
  { id: '05', name: 'Overcoat', colour: 'Charcoal', price: 420 },
  { id: '06', name: 'Cable Knit', colour: 'Navy', price: 165 },
  { id: '07', name: 'Shirt Jacket', colour: 'Rust', price: 160 },
  { id: '08', name: 'Bomber', colour: 'Black', price: 210 },
]

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (t: number) => {
  const c = clamp(t)
  return c * c * (3 - 2 * c)
}

export function TryOnShowcase() {
  const N = PIECES.length
  const section = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const fig = useRef<HTMLDivElement>(null)
  const wears = useRef<(HTMLImageElement | null)[]>([])
  const hangs = useRef<(HTMLImageElement | null)[]>([])
  const info = useRef<HTMLDivElement>(null)
  const items = useRef<(HTMLLIElement | null)[]>([])
  const active = useRef(0)
  const sm = useRef(0)
  const g = useRef({
    w: 0,
    h: 0,
    H: 0,
    top: 0,
    cx: 0,
    R: 0,
    Hg: 0,
    gTop: 0,
    body: { y: 0, s: 0.46 },
  })

  useEffect(() => {
    const el = section.current
    const st = stage.current
    if (!el || !st) return

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

    const setup = () => {
      const w = st.clientWidth
      const h = st.clientHeight
      const phone = w < 760
      const H = phone ? Math.min(h * 0.58, 520) : Math.min(h * 0.84, 1100)
      const top = phone ? h * 0.27 : h - h * 0.05 - H
      const Hg = H * (phone ? 0.42 : 0.5)
      const gTop = top + H * 0.08
      const s = (H * 0.23) / Hg
      g.current = {
        w,
        h,
        H,
        top,
        cx: w / 2,
        R: phone ? w * 0.4 : Math.min(w * 0.27, H * 0.78),
        Hg,
        gTop,
        body: { y: top + H * 0.054 - (gTop + Hg * 0.04), s },
      }
      if (fig.current) {
        Object.assign(fig.current.style, {
          height: `${H}px`,
          width: `${(H * 500) / 1402}px`,
          top: `${top}px`,
        })
      }
      const gw = Hg * (760 / 917)
      hangs.current.forEach((imgEl) => {
        if (imgEl) {
          Object.assign(imgEl.style, {
            width: `${gw}px`,
            height: `${Hg}px`,
            left: `${w / 2 - gw * 0.493}px`,
            top: `${gTop}px`,
          })
        }
      })
    }

    const show = (k: number) => {
      if (k === active.current) return
      active.current = k
      const p = PIECES[k]
      const infoEl = info.current
      if (!infoEl) return
      infoEl.classList.remove('is-in')
      void infoEl.offsetWidth
      const nEl = infoEl.querySelector('[data-n]')
      const nameEl = infoEl.querySelector('[data-name]')
      const colEl = infoEl.querySelector('[data-colour]')
      const priceEl = infoEl.querySelector('[data-price]')
      if (nEl) nEl.textContent = `${String(k + 1).padStart(2, '0')} / ${String(N).padStart(2, '0')}`
      if (nameEl) nameEl.textContent = p.name
      if (colEl) colEl.textContent = `in ${p.colour}`
      if (priceEl) priceEl.textContent = `$${p.price}`
      infoEl.classList.add('is-in')
      items.current.forEach((li, i) => li?.classList.toggle('is-on', i === k))
    }

    let raf = 0
    let on = false

    const draw = () => {
      const rRect = el.getBoundingClientRect()
      const span = rRect.height - innerHeight
      const p =
        span > 0
          ? clamp(-rRect.top / span)
          : clamp(1 - rRect.bottom / (innerHeight + rRect.height))
      const G = g.current
      const raw = p * (N - 1)
      sm.current = reduce ? raw : sm.current + (raw - sm.current) * 0.14
      const r = sm.current
      const k = Math.min(N - 2, Math.floor(r))
      const t = smooth((r - k - 0.25) / 0.6)
      const pe = k + t

      wears.current.forEach((wEl, i) => {
        if (!wEl) return
        if (i === k) {
          wEl.style.opacity = '1'
          wEl.style.zIndex = '1'
          wEl.style.maskImage = wEl.style.webkitMaskImage = 'none'
        } else if (i === k + 1) {
          const w = smooth((t - 0.4) / 0.6)
          const m = `linear-gradient(180deg, #000 ${w * 125 - 25}%, transparent ${w * 125}%)`
          wEl.style.opacity = w > 0 ? '1' : '0'
          wEl.style.zIndex = '2'
          wEl.style.maskImage = wEl.style.webkitMaskImage = m
        } else {
          wEl.style.opacity = '0'
        }
      })

      hangs.current.forEach((hEl, i) => {
        if (!hEl) return
        const d = i - pe
        const a = Math.abs(d)
        const side = Math.sign(d) || 1
        const u = Math.min(1, a)
        let op: number
        if (a >= 1) op = 0.22 * clamp(2 - a)
        else if (d > 0) op = d > 0.5 ? lerp(0.22, 1, (1 - d) / 0.5) : clamp((d - 0.02) / 0.3)
        else op = clamp((a - 0.25) / 0.75) * 0.22
        const x = side * (a <= 1 ? G.R * a : G.R + (a - 1) * G.R * 0.5)
        const y = lerp(G.body.y, 0, u)
        const s = lerp(G.body.s, 1, u)
        const tilt = d > 0 && d < 1 ? Math.sin(d * Math.PI) * -7 : 0
        hEl.style.opacity = String(op)
        hEl.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${s}) rotate(${tilt}deg)`
      })

      show(t > 0.6 ? k + 1 : k)
    }

    const loop = () => {
      raf = requestAnimationFrame(loop)
      draw()
    }

    setup()
    draw()
    addEventListener('resize', setup)
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !on) {
          on = true
          raf = requestAnimationFrame(loop)
        } else if (!entry.isIntersecting && on) {
          on = false
          cancelAnimationFrame(raf)
        }
      },
      { rootMargin: '200px 0px' }
    )
    io.observe(el)

    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
      removeEventListener('resize', setup)
    }
  }, [N])

  return (
    <div className="section-pad pt-4 pb-8 sm:pt-5 sm:pb-10">
      <div className="container-max">
        <section
          ref={section}
          className="to"
          style={{ height: '300svh' }}
          aria-label="Try it on"
        >
          <div ref={stage} className="to-stage">
            <div className="to-copy">
              <h2>
                One man, <em>eight pieces.</em>
              </h2>
              <p>
                Scroll, and the next piece comes off the rail and onto him. Same trousers, same
                trainers; only the top layer changes.
              </p>
              <div className="to-hero-actions">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 rounded-full bg-[#F2EFE9] px-5 py-2.5 text-xs font-semibold text-[#09090B] transition hover:bg-[#E03E36] hover:text-white"
                >
                  Shop Collection
                </Link>
                <Link
                  to="/customize"
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-medium text-[#F2EFE9] transition hover:border-white/30 hover:bg-white/10"
                >
                  Customize Your Style
                </Link>
              </div>
            </div>

            {PIECES.map((p, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={p.id}
                ref={(el) => {
                  hangs.current[i] = el
                }}
                className="to-hang"
                src={img(`${p.id}-flat.webp`)}
                alt=""
                aria-hidden="true"
              />
            ))}

            <div ref={fig} className="to-fig">
              {PIECES.map((p, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={p.id}
                  ref={(el) => {
                    wears.current[i] = el
                  }}
                  className="to-wear"
                  src={img(`wear-${p.id}.webp`)}
                  alt={`Model wearing the ${p.name} in ${p.colour}`}
                  loading={i < 2 ? 'eager' : 'lazy'}
                  style={{ opacity: i === 0 ? 1 : 0 }}
                />
              ))}
              <i className="to-floor" aria-hidden="true" />
            </div>

            <div ref={info} className="to-info is-in">
              <span data-n>01 / {String(N).padStart(2, '0')}</span>
              <b data-name>{PIECES[0].name}</b>
              <em data-colour>in {PIECES[0].colour}</em>
              <span className="to-buy">
                <span data-price>${PIECES[0].price}</span>
                <Link to="/shop">View piece</Link>
              </span>
            </div>

            <ol className="to-index" aria-hidden="true">
              {PIECES.map((p, i) => (
                <li
                  key={p.id}
                  ref={(el) => {
                    items.current[i] = el
                  }}
                  className={i === 0 ? 'is-on' : ''}
                >
                  <span>{String(i + 1).padStart(2, '0')}</span>
                  {p.name}
                </li>
              ))}
            </ol>

            <div className="to-scroll-cue" aria-hidden="true">
              <span>Scroll to try on 8 pieces</span>
              <span className="inline-block animate-bounce text-[#E03E36]">↓</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
