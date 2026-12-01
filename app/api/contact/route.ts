import { NextResponse, type NextRequest } from 'next/server'
import { getDb } from '../../../lib/mongodb'
import { requirePermission } from '../../../lib/adminAuth'
import { sendContactEmails } from '../../../lib/mailer'

interface ContactInquiry {
  id: string
  name: string
  email: string
  topic: string
  orderRef?: string
  message: string
  createdAt: string
  status: 'new' | 'replied'
}

const COLLECTION = 'contact_inquiries'

export async function GET(req: NextRequest) {
  const denied = requirePermission(req, 'inquiries:view')
  if (denied) return denied
  try {
    const db = await getDb()
    const inquiries = await db
      .collection<ContactInquiry>(COLLECTION)
      .find({}, { projection: { _id: 0 } })
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray()
    return NextResponse.json({ ok: true, inquiries })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch inquiries'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<ContactInquiry>
    if (!body?.name || !body?.email || !body?.message) {
      return NextResponse.json(
        { ok: false, error: 'name, email, and message are required' },
        { status: 400 }
      )
    }
    const inquiry: ContactInquiry = {
      id: `INQ-${Date.now().toString(36).toUpperCase()}`,
      name: body.name.trim(),
      email: body.email.trim(),
      topic: body.topic || 'General Inquiry',
      orderRef: body.orderRef?.trim() || undefined,
      message: body.message.trim(),
      createdAt: new Date().toISOString(),
      status: 'new',
    }
    const db = await getDb()
    await db.collection<ContactInquiry>(COLLECTION).insertOne(inquiry)
    void sendContactEmails(inquiry).catch(() => {})
    return NextResponse.json({ ok: true, inquiry }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to save inquiry'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as { id?: string; status?: 'new' | 'replied' }
    if (!body?.id || !body?.status) {
      return NextResponse.json({ ok: false, error: 'id and status are required' }, { status: 400 })
    }
    const db = await getDb()
    await db
      .collection<ContactInquiry>(COLLECTION)
      .updateOne({ id: body.id }, { $set: { status: body.status } })
    return NextResponse.json({ ok: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update inquiry'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
