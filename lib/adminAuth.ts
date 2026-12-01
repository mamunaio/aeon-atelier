import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'crypto'
import { NextResponse, type NextRequest } from 'next/server'
import { hasPermission, type AdminPermission, type AdminRole, type AdminSession } from './rbac'

export const ADMIN_COOKIE_NAME = 'taiomei_admin'
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7 // 7 days

function getSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_PASSCODE ||
    'taiomei-dev-session-secret-change-me'
  )
}

function signPayload(payloadB64: string): string {
  return createHmac('sha256', getSecret()).update(payloadB64).digest('hex')
}

export function hashPasscode(passcode: string): string {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(passcode.trim(), salt, 32).toString('hex')
  return `${salt}:${derived}`
}

export function verifyPasscode(passcode: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(':')
  if (!salt || !expectedHex) return false
  try {
    const actual = scryptSync(passcode.trim(), salt, 32)
    const expected = Buffer.from(expectedHex, 'hex')
    if (actual.length !== expected.length) return false
    return timingSafeEqual(actual, expected)
  } catch {
    return false
  }
}

export function createAdminToken(user: {
  userId: string
  name: string
  email: string
  role: AdminRole
}): string {
  const session: AdminSession = {
    userId: user.userId,
    name: user.name,
    email: user.email,
    role: user.role,
    exp: Date.now() + SESSION_TTL_MS,
  }
  const payloadB64 = Buffer.from(JSON.stringify(session), 'utf8').toString('base64url')
  const sig = signPayload(payloadB64)
  return `${payloadB64}.${sig}`
}

export function getAdminSessionFromToken(token: string | undefined): AdminSession | null {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [payloadB64, sig] = parts
  if (!payloadB64 || !sig) return null

  const expectedSig = signPayload(payloadB64)
  try {
    const a = Buffer.from(sig, 'hex')
    const b = Buffer.from(expectedSig, 'hex')
    if (a.length === 0 || a.length !== b.length) return null
    if (!timingSafeEqual(a, b)) return null

    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as Partial<AdminSession>
    if (!parsed?.exp || Date.now() > parsed.exp || !parsed.role || !parsed.userId) {
      return null
    }
    return {
      userId: parsed.userId,
      name: parsed.name || 'Admin',
      email: parsed.email || '',
      role: parsed.role,
      exp: parsed.exp,
    }
  } catch {
    return null
  }
}

export function getAdminSession(req: NextRequest): AdminSession | null {
  return getAdminSessionFromToken(req.cookies.get(ADMIN_COOKIE_NAME)?.value)
}

export function isAdminRequest(req: NextRequest): boolean {
  return getAdminSession(req) !== null
}

export function requireAdmin(req: NextRequest): NextResponse | null {
  if (isAdminRequest(req)) return null
  return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
}

export function requirePermission(
  req: NextRequest,
  permission: AdminPermission
): NextResponse | null {
  const session = getAdminSession(req)
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  }
  if (!hasPermission(session.role, permission)) {
    return NextResponse.json(
      { ok: false, error: `Forbidden: requires ${permission}` },
      { status: 403 }
    )
  }
  return null
}
