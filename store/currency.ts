import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'MYR' | 'SGD' | 'JPY' | 'CNY' | 'BDT'

export interface CurrencyMeta {
  code: CurrencyCode
  symbol: string
  /** Multiplier relative to base catalog MYR prices */
  rateFromMyr: number
  region: string
  dutyNote: string
}

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'USD', symbol: '$', rateFromMyr: 0.24, region: 'United States', dutyNote: 'Complimentary Express DHL · Global DDP' },
  { code: 'EUR', symbol: '€', rateFromMyr: 0.22, region: 'European Union', dutyNote: 'DDP · VAT & customs duties included' },
  { code: 'GBP', symbol: '£', rateFromMyr: 0.19, region: 'United Kingdom', dutyNote: 'DDP · UK import duties included' },
  { code: 'MYR', symbol: 'RM', rateFromMyr: 1, region: 'Malaysia', dutyNote: 'Same-day KL courier · Free express nationwide' },
  { code: 'SGD', symbol: 'S$', rateFromMyr: 0.31, region: 'Singapore', dutyNote: 'Next-day express courier · GST included' },
  { code: 'JPY', symbol: '¥', rateFromMyr: 38.65, region: 'Japan', dutyNote: 'DDP · Express Tokyo 48h delivery' },
  { code: 'CNY', symbol: '¥', rateFromMyr: 1.61, region: 'China', dutyNote: 'Priority SF Express · Import duties included' },
  { code: 'BDT', symbol: '৳', rateFromMyr: 30.42, region: 'Bangladesh', dutyNote: 'Express Dhaka courier · Free over ৳8,000' },
]

const DEFAULT_RATES: Record<CurrencyCode, number> = Object.fromEntries(
  CURRENCIES.map((c) => [c.code, c.rateFromMyr])
) as Record<CurrencyCode, number>

interface CurrencyState {
  code: CurrencyCode
  rates: Record<CurrencyCode, number>
  setCurrency: (code: CurrencyCode) => void
  syncRatesFromServer: () => Promise<void>
}

export const useCurrency = create<CurrencyState>()(
  persist(
    (set) => ({
      code: 'USD',
      rates: DEFAULT_RATES,
      setCurrency: (code) => set({ code }),
      syncRatesFromServer: async () => {
        if (typeof window === 'undefined') return
        try {
          const res = await fetch('/api/rates', { cache: 'no-store' })
          if (!res.ok) return
          const data = (await res.json()) as {
            ok?: boolean
            rates?: Partial<Record<CurrencyCode, number>>
          }
          if (data.ok && data.rates) {
            set({ rates: { ...DEFAULT_RATES, ...data.rates, MYR: 1 } })
          }
        } catch {
          // keep fallback rates
        }
      },
    }),
    {
      name: 'taiomei.currency',
      skipHydration: true,
      partialize: (state) => ({ code: state.code }),
    }
  )
)

export function getCurrencyMeta(code: CurrencyCode): CurrencyMeta {
  const base = CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0]
  const liveRate = useCurrency.getState().rates?.[base.code]
  return liveRate ? { ...base, rateFromMyr: liveRate } : base
}
