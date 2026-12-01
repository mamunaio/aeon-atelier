import { NextResponse, type NextRequest } from 'next/server'
import { getDb } from '../../../lib/mongodb'
import { requirePermission } from '../../../lib/adminAuth'
import { getSmtpStatus, sendMail, type EmailLogEntry } from '../../../lib/mailer'

export async function GET(req: NextRequest) {
  const denied = requirePermission(req, 'email:manage')
  if (denied) return denied

  try {
    const smtp = getSmtpStatus()
    const db = await getDb()
    const logs = await db
      .collection<EmailLogEntry>('email_logs')
      .find({}, { projection: { _id: 0 } })
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray()

    return NextResponse.json({
      ok: true,
      smtp: {
        configured: smtp.configured,
        host: smtp.host || null,
        port: smtp.port,
        from: smtp.from || null,
        adminEmail: smtp.adminEmail || null,
      },
      logs,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load email logs'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const denied = requirePermission(req, 'email:manage')
  if (denied) return denied

  try {
    const body = (await req.json()) as { to?: string }
    const to = body?.to?.trim() || getSmtpStatus().adminEmail
    if (!to) {
      return NextResponse.json(
        { ok: false, error: 'Recipient email address is required' },
        { status: 400 }
      )
    }

    const result = await sendMail({
      to,
      subject: 'TaioMei Atelier — SMTP Verification Test',
      html: `<div style="font-family:sans-serif;padding:24px;background:#09090B;color:#F2EFE9;border-radius:12px;">
        <div style="color:#C6A87C;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;">TaioMei Executive Console</div>
        <h2 style="margin:8px 0 12px;">SMTP Connection Verified</h2>
        <p style="color:#D6D2CB;font-size:14px;">Your Hostinger / Gmail SMTP transport is working properly and ready for live order &amp; client care emails.</p>
      </div>`,
      text: 'TaioMei Atelier SMTP Connection Verified.',
      kind: 'test',
    })

    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to send test email'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
