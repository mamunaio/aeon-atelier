import { NextResponse, type NextRequest } from 'next/server'
import { getDb } from '../../../lib/mongodb'
import { requirePermission } from '../../../lib/adminAuth'
import type { BusinessConfig, Coupon } from '../../../types'
import type { RegionCode, RegionConfig } from '../../../data/regions'

const COLLECTION = 'site_config'
const DOC_KEY = 'global'

interface SiteConfigDoc {
  key: string
  config?: BusinessConfig
  coupons?: Coupon[]
  regionOverrides?: Record<RegionCode, RegionConfig>
  updatedAt?: string
}

export async function GET() {
  try {
    const db = await getDb()
    const doc = await db
      .collection<SiteConfigDoc>(COLLECTION)
      .findOne({ key: DOC_KEY }, { projection: { _id: 0 } })

    return NextResponse.json({
      ok: true,
      config: doc?.config ?? null,
      coupons: doc?.coupons ?? null,
      regionOverrides: doc?.regionOverrides ?? null,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load site config'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<Omit<SiteConfigDoc, 'key' | 'updatedAt'>>
    if (body.config) {
      const d = requirePermission(req, 'settings:manage')
      if (d) return d
    }
    if (Array.isArray(body.coupons)) {
      const d = requirePermission(req, 'marketing:manage')
      if (d) return d
    }
    if (body.regionOverrides) {
      const d = requirePermission(req, 'geo:manage')
      if (d) return d
    }
    if (!body.config && !Array.isArray(body.coupons) && !body.regionOverrides) {
      const d = requirePermission(req, 'settings:manage')
      if (d) return d
    }
    const patch: Partial<SiteConfigDoc> = { updatedAt: new Date().toISOString() }

    if (body.config) patch.config = body.config
    if (Array.isArray(body.coupons)) patch.coupons = body.coupons
    if (body.regionOverrides) patch.regionOverrides = body.regionOverrides

    const db = await getDb()
    await db
      .collection<SiteConfigDoc>(COLLECTION)
      .updateOne({ key: DOC_KEY }, { $set: { key: DOC_KEY, ...patch } }, { upsert: true })

    return NextResponse.json({ ok: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to save site config'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
