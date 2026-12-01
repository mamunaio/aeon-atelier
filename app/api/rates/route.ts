import { NextResponse } from 'next/server'

const FALLBACK_RATES = {
  USD: 0.24,
  EUR: 0.22,
  GBP: 0.19,
  MYR: 1,
  SGD: 0.31,
  JPY: 38.65,
  CNY: 1.61,
  BDT: 30.42,
}

export async function GET() {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/MYR', {
      next: { revalidate: 21600 }, // cache 6 hours
      signal: AbortSignal.timeout(4500),
    })
    if (!res.ok) throw new Error('Upstream FX API error')
    const data = (await res.json()) as {
      result?: string
      rates?: Record<string, number>
      time_last_update_utc?: string
    }
    if (data.result !== 'success' || !data.rates) {
      throw new Error('Invalid FX payload')
    }

    const rates = {
      USD: Number(data.rates.USD) || FALLBACK_RATES.USD,
      EUR: Number(data.rates.EUR) || FALLBACK_RATES.EUR,
      GBP: Number(data.rates.GBP) || FALLBACK_RATES.GBP,
      MYR: 1,
      SGD: Number(data.rates.SGD) || FALLBACK_RATES.SGD,
      JPY: Number(data.rates.JPY) || FALLBACK_RATES.JPY,
      CNY: Number(data.rates.CNY) || FALLBACK_RATES.CNY,
      BDT: Number(data.rates.BDT) || FALLBACK_RATES.BDT,
    }

    return NextResponse.json({
      ok: true,
      source: 'live',
      base: 'MYR',
      updatedAt: data.time_last_update_utc || new Date().toISOString(),
      rates,
    })
  } catch {
    return NextResponse.json({
      ok: true,
      source: 'fallback',
      base: 'MYR',
      updatedAt: new Date().toISOString(),
      rates: FALLBACK_RATES,
    })
  }
}
