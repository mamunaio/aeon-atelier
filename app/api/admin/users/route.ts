import { NextResponse, type NextRequest } from 'next/server'
import { getDb } from '../../../../lib/mongodb'
import { hashPasscode, requirePermission } from '../../../../lib/adminAuth'
import { ROLE_META, type AdminRole, type AdminUser } from '../../../../lib/rbac'

const COLLECTION = 'admin_users'

interface StoredAdminUser extends AdminUser {
  passcodeHash: string
}

export async function GET(req: NextRequest) {
  const denied = requirePermission(req, 'team:manage')
  if (denied) return denied

  try {
    const db = await getDb()
    const users = await db
      .collection<StoredAdminUser>(COLLECTION)
      .find({}, { projection: { _id: 0, passcodeHash: 0 } })
      .sort({ createdAt: -1 })
      .toArray()

    return NextResponse.json({ ok: true, users })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch team users'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const denied = requirePermission(req, 'team:manage')
  if (denied) return denied

  try {
    const body = (await req.json()) as {
      name?: string
      email?: string
      role?: AdminRole
      passcode?: string
    }
    const name = body?.name?.trim()
    const email = body?.email?.trim().toLowerCase()
    const role = body?.role
    const passcode = body?.passcode?.trim()

    if (!name || !email || !email.includes('@') || !role || !(role in ROLE_META) || !passcode || passcode.length < 4) {
      return NextResponse.json(
        { ok: false, error: 'Name, valid email, role, and passcode (4+ chars) are required' },
        { status: 400 }
      )
    }

    const db = await getDb()
    const exists = await db.collection<StoredAdminUser>(COLLECTION).findOne({ email })
    if (exists) {
      return NextResponse.json(
        { ok: false, error: 'A staff account with this email already exists' },
        { status: 409 }
      )
    }

    const doc: StoredAdminUser = {
      id: `USR-${Date.now().toString(36).toUpperCase()}`,
      name,
      email,
      role,
      active: true,
      passcodeHash: hashPasscode(passcode),
      createdAt: new Date().toISOString(),
    }

    await db.collection<StoredAdminUser>(COLLECTION).insertOne(doc)
    const { passcodeHash: _omit, ...safeUser } = doc
    return NextResponse.json({ ok: true, user: safeUser }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create staff account'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  const denied = requirePermission(req, 'team:manage')
  if (denied) return denied

  try {
    const body = (await req.json()) as {
      id?: string
      role?: AdminRole
      active?: boolean
      passcode?: string
    }
    if (!body?.id) {
      return NextResponse.json({ ok: false, error: 'User id is required' }, { status: 400 })
    }

    const patch: Partial<StoredAdminUser> = {}
    if (body.role && body.role in ROLE_META) patch.role = body.role
    if (typeof body.active === 'boolean') patch.active = body.active
    if (body.passcode && body.passcode.trim().length >= 4) {
      patch.passcodeHash = hashPasscode(body.passcode)
    }

    const db = await getDb()
    await db.collection<StoredAdminUser>(COLLECTION).updateOne({ id: body.id }, { $set: patch })
    return NextResponse.json({ ok: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update staff account'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const denied = requirePermission(req, 'team:manage')
  if (denied) return denied

  try {
    const id = req.nextUrl.searchParams.get('id')
    if (!id) {
      return NextResponse.json({ ok: false, error: 'id is required' }, { status: 400 })
    }
    const db = await getDb()
    await db.collection<StoredAdminUser>(COLLECTION).deleteOne({ id })
    return NextResponse.json({ ok: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete staff account'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
