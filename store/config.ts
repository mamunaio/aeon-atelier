import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { BusinessConfig, Coupon } from '../types'
import { DEFAULT_CONFIG, DEFAULT_COUPONS } from '../data/config'

interface ConfigState {
  config: BusinessConfig
  coupons: Coupon[]
  setConfig: (patch: Partial<BusinessConfig>) => void
  setPayment: (id: string, enabled: boolean) => void
  addCoupon: (c: Coupon) => void
  toggleCoupon: (code: string) => void
  removeCoupon: (code: string) => void
  reset: () => void
  syncFromServer: () => Promise<void>
}

function saveToServer(payload: { config?: BusinessConfig; coupons?: Coupon[] }) {
  if (typeof window === 'undefined') return
  fetch('/api/config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).catch(() => {
    // keep optimistic local cache if offline
  })
}

export const useConfig = create<ConfigState>()(
  persist(
    (set, get) => ({
      config: DEFAULT_CONFIG,
      coupons: DEFAULT_COUPONS,
      setConfig: (patch) => {
        const nextConfig = { ...get().config, ...patch }
        set({ config: nextConfig })
        saveToServer({ config: nextConfig })
      },
      setPayment: (id, enabled) => {
        const prev = get().config
        const nextConfig = {
          ...prev,
          payments: prev.payments.map((p) => (p.id === id ? { ...p, enabled } : p)),
        }
        set({ config: nextConfig })
        saveToServer({ config: nextConfig })
      },
      addCoupon: (c) => {
        const nextCoupons = [c, ...get().coupons.filter((x) => x.code !== c.code)]
        set({ coupons: nextCoupons })
        saveToServer({ coupons: nextCoupons })
      },
      toggleCoupon: (code) => {
        const nextCoupons = get().coupons.map((c) =>
          c.code === code ? { ...c, active: !c.active } : c
        )
        set({ coupons: nextCoupons })
        saveToServer({ coupons: nextCoupons })
      },
      removeCoupon: (code) => {
        const nextCoupons = get().coupons.filter((c) => c.code !== code)
        set({ coupons: nextCoupons })
        saveToServer({ coupons: nextCoupons })
      },
      reset: () => {
        set({ config: DEFAULT_CONFIG, coupons: DEFAULT_COUPONS })
        saveToServer({ config: DEFAULT_CONFIG, coupons: DEFAULT_COUPONS })
      },
      syncFromServer: async () => {
        if (typeof window === 'undefined') return
        try {
          const res = await fetch('/api/config', { cache: 'no-store' })
          if (!res.ok) return
          const data = (await res.json()) as {
            ok?: boolean
            config?: BusinessConfig | null
            coupons?: Coupon[] | null
          }
          if (!data.ok) return
          set((s) => ({
            config: data.config ? { ...DEFAULT_CONFIG, ...data.config } : s.config,
            coupons: Array.isArray(data.coupons) ? data.coupons : s.coupons,
          }))
        } catch {
          // ignore network failures
        }
      },
    }),
    { name: 'taiomei.config' }
  )
)

/** Resolve an active coupon against a subtotal. Returns discount + free-ship flag. */
export function evaluateCoupon(code: string, subtotal: number, coupons: Coupon[]) {
  const c = coupons.find((x) => x.code.toUpperCase() === code.trim().toUpperCase() && x.active)
  if (!c) return { ok: false as const }
  if (subtotal < c.minSpend) return { ok: false as const, reason: 'minSpend' as const, min: c.minSpend }
  let discount = 0
  let freeShip = false
  if (c.type === 'percent') discount = Math.round(subtotal * (c.value / 100))
  else if (c.type === 'fixed') discount = c.value
  else if (c.type === 'shipping') freeShip = true
  return { ok: true as const, discount, freeShip, coupon: c }
}
