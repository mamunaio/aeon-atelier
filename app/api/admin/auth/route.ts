import { NextResponse, type NextRequest } from 'next/server'

const COOKIE_NAME = 'taiomei_admin'
const EXPECTED = process.env.ADMIN_PASSCODE || 'TAIOMEI2026'

export async function GET(req: NextRequest) {
  const authed = req.cookies.get(COOKIE_NAME)?.value === '1'
  return NextResponse.json({ ok: true, authed })
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { passcode?: string }
    if (!body?.passcode || body.passcode.trim() !== EXPECTED) {
      return NextResponse.json({ ok: false, error: 'Invalid admin passcode' }, { status: 401 })
    }
    const res = NextResponse.json({ ok: true, authed: true })
    res.cookies.set(COOKIE_NAME, '1', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })
    return res
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request' }, { status: 400 })
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true, authed: false })
  res.cookies.delete(COOKIE_NAME)
  return res
}
