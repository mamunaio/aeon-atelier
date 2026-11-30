import { NextResponse, type NextRequest } from 'next/server'
import { getDb } from '../../../lib/mongodb'
import type { Order, OrderStatus } from '../../../types'

const COLLECTION = 'orders'

export async function GET(req: NextRequest) {
  try {
    const db = await getDb()
    const id = req.nextUrl.searchParams.get('id')
    if (id) {
      const order = await db
        .collection<Order>(COLLECTION)
        .findOne({ id: { $regex: `^${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } }, { projection: { _id: 0 } })
      return NextResponse.json({ ok: true, order: order ?? null })
    }

    const orders = await db
      .collection<Order>(COLLECTION)
      .find({}, { projection: { _id: 0 } })
      .sort({ placedAt: -1 })
      .limit(100)
      .toArray()

    return NextResponse.json({ ok: true, orders })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch orders'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const order = (await req.json()) as Order
    if (!order?.id || !Array.isArray(order.items)) {
      return NextResponse.json({ ok: false, error: 'Invalid order payload' }, { status: 400 })
    }
    const db = await getDb()
    await db.collection<Order>(COLLECTION).updateOne(
      { id: order.id },
      { $set: order },
      { upsert: true }
    )
    return NextResponse.json({ ok: true, order }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to save order'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      id?: string
      status?: OrderStatus
      timeline?: Order['timeline']
    }
    if (!body?.id || !body?.status) {
      return NextResponse.json({ ok: false, error: 'id and status are required' }, { status: 400 })
    }
    const db = await getDb()
    const update: Partial<Order> = { status: body.status }
    if (body.timeline) update.timeline = body.timeline
    await db.collection<Order>(COLLECTION).updateOne({ id: body.id }, { $set: update })
    return NextResponse.json({ ok: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update order'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
