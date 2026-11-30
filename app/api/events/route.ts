import { NextResponse, type NextRequest } from 'next/server'
import { getDb } from '../../../lib/mongodb'
import type { EventQuoteRequest } from '../../../types'

const COLLECTION = 'event_quotes'

export async function GET() {
  try {
    const db = await getDb()
    const quotes = await db
      .collection<EventQuoteRequest>(COLLECTION)
      .find({}, { projection: { _id: 0 } })
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray()
    return NextResponse.json({ ok: true, quotes })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch event quotes'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const quote = (await req.json()) as EventQuoteRequest
    if (!quote?.id || !quote?.contactName) {
      return NextResponse.json({ ok: false, error: 'Invalid quote payload' }, { status: 400 })
    }
    const db = await getDb()
    await db.collection<EventQuoteRequest>(COLLECTION).updateOne(
      { id: quote.id },
      { $set: quote },
      { upsert: true }
    )
    return NextResponse.json({ ok: true, quote }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to save event quote'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as { id?: string; status?: EventQuoteRequest['status'] }
    if (!body?.id || !body?.status) {
      return NextResponse.json({ ok: false, error: 'id and status are required' }, { status: 400 })
    }
    const db = await getDb()
    await db
      .collection<EventQuoteRequest>(COLLECTION)
      .updateOne({ id: body.id }, { $set: { status: body.status } })
    return NextResponse.json({ ok: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update event quote'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
