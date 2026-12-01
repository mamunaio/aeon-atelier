import { NextResponse, type NextRequest } from 'next/server'
import { getDb } from '../../../lib/mongodb'
import { requirePermission } from '../../../lib/adminAuth'
import { adjustInventoryForOrder } from '../../../lib/inventory'
import { sendOrderConfirmationEmail, sendOrderStatusEmail } from '../../../lib/mailer'
import type { Order, OrderStatus } from '../../../types'

const COLLECTION = 'orders'

export async function GET(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id')
    if (id) {
      const db = await getDb()
      const order = await db
        .collection<Order>(COLLECTION)
        .findOne({ id: { $regex: `^${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } }, { projection: { _id: 0 } })
      return NextResponse.json({ ok: true, order: order ?? null })
    }

    const denied = requirePermission(req, 'orders:view')
    if (denied) return denied

    const db = await getDb()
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
    const existingOrder = await db
      .collection<Order>(COLLECTION)
      .findOne({ id: order.id }, { projection: { _id: 0 } })

    await db.collection<Order>(COLLECTION).updateOne(
      { id: order.id },
      { $set: order },
      { upsert: true }
    )
    if (!existingOrder) {
      void adjustInventoryForOrder(order, 'deduct').catch(() => {})
    }
    void sendOrderConfirmationEmail(order).catch(() => {})
    return NextResponse.json({ ok: true, order }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to save order'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  const denied = requirePermission(req, 'orders:advance')
  if (denied) return denied
  try {
    const body = (await req.json()) as {
      id?: string
      status?: OrderStatus
      timeline?: Order['timeline']
    }
    if (body?.status === 'cancelled') {
      const cancelDenied = requirePermission(req, 'orders:manage')
      if (cancelDenied) return cancelDenied
    }
    if (!body?.id || !body?.status) {
      return NextResponse.json({ ok: false, error: 'id and status are required' }, { status: 400 })
    }
    const db = await getDb()
    const prevOrder = await db
      .collection<Order>(COLLECTION)
      .findOne({ id: body.id }, { projection: { _id: 0 } })

    const update: Partial<Order> = { status: body.status }
    if (body.timeline) update.timeline = body.timeline
    await db.collection<Order>(COLLECTION).updateOne({ id: body.id }, { $set: update })
    const updatedOrder = await db
      .collection<Order>(COLLECTION)
      .findOne({ id: body.id }, { projection: { _id: 0 } })
    if (updatedOrder) {
      if (prevOrder && prevOrder.status !== 'cancelled' && body.status === 'cancelled') {
        void adjustInventoryForOrder(updatedOrder, 'restore').catch(() => {})
      } else if (prevOrder && prevOrder.status === 'cancelled' && body.status !== 'cancelled') {
        void adjustInventoryForOrder(updatedOrder, 'deduct').catch(() => {})
      }
      void sendOrderStatusEmail(updatedOrder).catch(() => {})
    }
    return NextResponse.json({ ok: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update order'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
