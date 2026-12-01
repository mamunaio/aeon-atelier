import { NextResponse, type NextRequest } from 'next/server'
import { getDb } from '../../../lib/mongodb'
import { requirePermission } from '../../../lib/adminAuth'
import type { Product } from '../../../types'

const COLLECTION = 'custom_products'

export async function GET() {
  try {
    const db = await getDb()
    const products = await db
      .collection<Product>(COLLECTION)
      .find({}, { projection: { _id: 0 } })
      .sort({ createdAt: -1 })
      .toArray()
    return NextResponse.json({ ok: true, products })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch products'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const denied = requirePermission(req, 'products:write')
  if (denied) return denied
  try {
    const product = (await req.json()) as Product
    if (!product?.id || !product?.name) {
      return NextResponse.json({ ok: false, error: 'Invalid product payload' }, { status: 400 })
    }
    const db = await getDb()
    await db
      .collection<Product>(COLLECTION)
      .updateOne({ id: product.id }, { $set: product }, { upsert: true })
    return NextResponse.json({ ok: true, product }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to save product'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const denied = requirePermission(req, 'products:delete')
  if (denied) return denied
  try {
    const id = req.nextUrl.searchParams.get('id')
    if (!id) {
      return NextResponse.json({ ok: false, error: 'id is required' }, { status: 400 })
    }
    const db = await getDb()
    await db.collection<Product>(COLLECTION).deleteOne({ id })
    return NextResponse.json({ ok: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete product'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
