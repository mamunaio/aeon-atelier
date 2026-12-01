import { NextResponse, type NextRequest } from 'next/server'
import {
  ADMIN_COOKIE_NAME,
  createAdminToken,
  getAdminSession,
  verifyPasscode,
} from '../../../../lib/adminAuth'
import { getDb } from '../../../../lib/mongodb'
import type { AdminRole } from '../../../../lib/rbac'

const EXPECTED_MASTER = process.env.ADMIN_PASSCODE || 'TAIOMEI2026'

interface StoredAdminUser {
  id: string
  name: string
  email: string
  role: AdminRole
  passcodeHash: string
  active: boolean
}

export async function GET(req: NextRequest) {
  const session = getAdminSession(req)
  return NextResponse.json({
    ok: true,
    authed: Boolean(session),
    session,
  })
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string; passcode?: string }
    const passcode = body?.passcode?.trim()
    const email = body?.email?.trim().toLowerCase()

    if (!passcode) {
      return NextResponse.json({ ok: false, error: 'Passcode is required' }, { status: 400 })
    }

    let userPayload: {
      userId: string
      name: string
      email: string
      role: AdminRole
    } | null = null

    if (email) {
      const db = await getDb()
      const found = await db
        .collection<StoredAdminUser>('admin_users')
        .findOne({ email })

      if (!found) {
        return NextResponse.json({ ok: false, error: 'Staff account not found' }, { status: 401 })
      }
      if (!found.active) {
        return NextResponse.json(
          { ok: false, error: 'This staff account is suspended' },
          { status: 403 }
        )
      }
      if (!verifyPasscode(passcode, found.passcodeHash)) {
        return NextResponse.json({ ok: false, error: 'Invalid passcode' }, { status: 401 })
      }

      await db
        .collection('admin_users')
        .updateOne({ id: found.id }, { $set: { lastLoginAt: new Date().toISOString() } })

      userPayload = {
        userId: found.id,
        name: found.name,
        email: found.email,
        role: found.role,
      }
    } else if (passcode === EXPECTED_MASTER) {
      userPayload = {
        userId: 'master-super-admin',
        name: 'Executive Owner',
        email: process.env.ADMIN_EMAIL || 'info@taiomei.com',
        role: 'super_admin',
      }
    } else {
      return NextResponse.json({ ok: false, error: 'Invalid admin passcode' }, { status: 401 })
    }

    const token = createAdminToken(userPayload)
    const res = NextResponse.json({
      ok: true,
      authed: true,
      session: { ...userPayload, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 },
    })

    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })
    return res
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request' }, { status: 400 })
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true, authed: false, session: null })
  res.cookies.delete(ADMIN_COOKIE_NAME)
  return res
}
