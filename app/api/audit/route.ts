import { NextResponse, type NextRequest } from 'next/server'
import { getDb } from '../../../lib/mongodb'
import { getAdminSession, requireAdmin, requirePermission } from '../../../lib/adminAuth'

const COLLECTION = 'audit_logs'

interface AuditDoc {
  id: string
  action: string
  at: string
  actor: string
}

export async function GET(req: NextRequest) {
  const denied = requirePermission(req, 'audit:view')
  if (denied) return denied
  try {
    const db = await getDb()
    const logs = await db
      .collection<AuditDoc>(COLLECTION)
      .find({}, { projection: { _id: 0 } })
      .sort({ at: -1 })
      .limit(100)
      .toArray()

    return NextResponse.json({ ok: true, logs })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load audit logs'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const denied = requireAdmin(req)
  if (denied) return denied
  try {
    const body = (await req.json()) as Partial<AuditDoc>
    if (!body?.action || !body?.id) {
      return NextResponse.json({ ok: false, error: 'Invalid audit entry' }, { status: 400 })
    }

    const session = getAdminSession(req)
    const entry: AuditDoc = {
      id: body.id,
      action: body.action,
      at: body.at || new Date().toISOString(),
      actor: session ? `${session.name} (${session.role})` : body.actor || 'Studio Admin',
    }

    const db = await getDb()
    await db.collection<AuditDoc>(COLLECTION).insertOne(entry)
    return NextResponse.json({ ok: true, entry }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to save audit entry'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
