import { getDb } from './mongodb'
import type { EventQuoteRequest, Order } from '../types'

export type EmailKind =
  | 'order_confirmation'
  | 'order_status'
  | 'contact_reply'
  | 'contact_admin'
  | 'quote_reply'
  | 'quote_admin'
  | 'low_stock_alert'
  | 'test'

export interface EmailLogEntry {
  id: string
  to: string
  subject: string
  kind: EmailKind
  refId?: string
  status: 'sent' | 'skipped' | 'failed'
  provider: 'smtp'
  error?: string
  createdAt: string
}

interface NodemailerLike {
  createTransport: (opts: {
    host: string
    port: number
    secure: boolean
    auth: { user: string; pass: string }
    connectionTimeout?: number
  }) => {
    sendMail: (mail: {
      from: string
      to: string
      subject: string
      html: string
      text: string
    }) => Promise<unknown>
  }
}

export function getSmtpStatus() {
  const host = process.env.SMTP_HOST?.trim() || ''
  const port = Number(process.env.SMTP_PORT || '465')
  const user = process.env.SMTP_USER?.trim() || ''
  const pass = process.env.SMTP_PASS?.trim() || ''
  const from = process.env.SMTP_FROM?.trim() || (user ? `TaioMei Atelier <${user}>` : '')
  const adminEmail = process.env.ADMIN_EMAIL?.trim() || user
  const configured = Boolean(host && user && pass)
  return { configured, host, port, user, pass, from, adminEmail }
}

async function logEmail(entry: EmailLogEntry) {
  try {
    const db = await getDb()
    await db.collection<EmailLogEntry>('email_logs').insertOne(entry)
  } catch {
    // non-fatal
  }
}

export async function sendMail(params: {
  to: string
  subject: string
  html: string
  text: string
  kind: EmailKind
  refId?: string
}): Promise<{ ok: boolean; status: EmailLogEntry['status']; error?: string }> {
  const smtp = getSmtpStatus()
  const baseLog: Omit<EmailLogEntry, 'status' | 'error'> = {
    id: `EM-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5)}`,
    to: params.to,
    subject: params.subject,
    kind: params.kind,
    refId: params.refId,
    provider: 'smtp',
    createdAt: new Date().toISOString(),
  }

  if (!params.to || !params.to.includes('@')) {
    await logEmail({ ...baseLog, status: 'skipped', error: 'Missing valid recipient email' })
    return { ok: false, status: 'skipped', error: 'Missing valid recipient email' }
  }

  if (!smtp.configured) {
    await logEmail({
      ...baseLog,
      status: 'skipped',
      error: 'SMTP credentials not set in .env.local (SMTP_HOST, SMTP_USER, SMTP_PASS)',
    })
    return {
      ok: false,
      status: 'skipped',
      error: 'SMTP credentials not set in .env.local',
    }
  }

  try {
    const mod = (await (Function('return import("nodemailer")')() as Promise<{
      default?: NodemailerLike
    } & NodemailerLike>))
    const nm = mod.default ?? mod
    const transporter = nm.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: { user: smtp.user, pass: smtp.pass },
      connectionTimeout: 8000,
    })

    await transporter.sendMail({
      from: smtp.from,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
    })

    await logEmail({ ...baseLog, status: 'sent' })
    return { ok: true, status: 'sent' }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'SMTP send failed'
    await logEmail({ ...baseLog, status: 'failed', error: message })
    return { ok: false, status: 'failed', error: message }
  }
}

function wrapAtelierLayout(title: string, eyebrow: string, bodyHtml: string): string {
  return `<!doctype html>
<html>
<body style="margin:0;padding:24px;background:#09090B;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#F2EFE9;">
  <div style="max-width:600px;margin:0 auto;border:1px solid rgba(255,255,255,0.12);border-radius:16px;overflow:hidden;background:#0D0D12;">
    <div style="padding:24px 28px;border-bottom:1px solid rgba(255,255,255,0.08);background:#09090B;">
      <div style="font-size:10px;letter-spacing:0.22em;text-transform:uppercase;color:#C6A87C;font-family:monospace;">${eyebrow}</div>
      <div style="font-size:22px;font-weight:600;color:#F2EFE9;margin-top:6px;">${title}</div>
    </div>
    <div style="padding:26px 28px;font-size:14px;line-height:1.65;color:#D6D2CB;">
      ${bodyHtml}
    </div>
    <div style="padding:18px 28px;border-top:1px solid rgba(255,255,255,0.08);font-size:11px;color:#8E8880;background:#09090B;">
      TaioMei Atelier · Global DDP Insured Dispatch · Wear Your Style. Create Your Identity.
    </div>
  </div>
</body>
</html>`
}

export async function sendOrderConfirmationEmail(order: Order) {
  const email = order.customer?.email?.trim()
  if (!email) return
  const itemsRows = order.items
    .map(
      (it) =>
        `<tr>
          <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);color:#F2EFE9;">
            <strong>${it.name}</strong><br/>
            <span style="font-size:12px;color:#8E8880;">${it.styleName} · ${it.colorName} · Size ${it.size} × ${it.qty}</span>
          </td>
          <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);text-align:right;color:#C6A87C;font-family:monospace;">
            ${(it.price * it.qty).toLocaleString()}
          </td>
        </tr>`
    )
    .join('')

  const html = wrapAtelierLayout(
    `Order Confirmed · ${order.id}`,
    'TaioMei Atelier · Order Receipt',
    `<p>Dear ${order.customer.name},</p>
     <p>Thank you for your order with TaioMei. Your piece is now queued for inspection and DDP-insured preparation.</p>
     <table style="width:100%;border-collapse:collapse;margin:18px 0;">${itemsRows}</table>
     <div style="padding:14px 16px;border-radius:12px;background:rgba(198,168,124,0.08);border:1px solid rgba(198,168,124,0.25);display:flex;justify-content:space-between;">
       <span style="color:#F2EFE9;">Total Paid / Due (${order.payment})</span>
       <strong style="color:#C6A87C;margin-left:12px;">${order.total.toLocaleString()}</strong>
     </div>
     <p style="margin-top:18px;font-size:12px;color:#8E8880;">Delivery Destination: ${order.customer.address}, ${order.customer.city}, ${order.customer.country}</p>`
  )

  await sendMail({
    to: email,
    subject: `TaioMei Order Confirmed — ${order.id}`,
    html,
    text: `Thank you ${order.customer.name}. Your TaioMei order ${order.id} (Total: ${order.total}) has been received.`,
    kind: 'order_confirmation',
    refId: order.id,
  })
}

export async function sendOrderStatusEmail(order: Order) {
  const email = order.customer?.email?.trim()
  if (!email) return
  const statusLabel = order.status.replace(/_/g, ' ').toUpperCase()
  const html = wrapAtelierLayout(
    `Order Update · ${order.id}`,
    'Fulfillment & Dispatch Telemetry',
    `<p>Dear ${order.customer.name},</p>
     <p>Your TaioMei order <strong>${order.id}</strong> has progressed to a new fulfillment stage:</p>
     <div style="margin:18px 0;padding:14px 18px;border-radius:12px;border:1px solid rgba(198,168,124,0.35);background:rgba(198,168,124,0.1);color:#C6A87C;font-family:monospace;font-size:15px;letter-spacing:0.12em;">
       STATUS: ${statusLabel}
     </div>
     <p style="font-size:12px;color:#8E8880;">Destination: ${order.customer.city}, ${order.customer.country}</p>`
  )

  await sendMail({
    to: email,
    subject: `TaioMei Order ${order.id} — ${statusLabel}`,
    html,
    text: `Your TaioMei order ${order.id} status is now ${statusLabel}.`,
    kind: 'order_status',
    refId: order.id,
  })
}

export async function sendContactEmails(inquiry: {
  id: string
  name: string
  email: string
  topic: string
  orderRef?: string
  message: string
}) {
  const smtp = getSmtpStatus()
  const replyHtml = wrapAtelierLayout(
    'We Received Your Message',
    'TaioMei Client Care',
    `<p>Dear ${inquiry.name},</p>
     <p>Thank you for contacting TaioMei Atelier regarding <strong>${inquiry.topic}</strong> (Ref: <span style="color:#C6A87C;">${inquiry.id}</span>).</p>
     <p>A dedicated client concierge will respond to your inquiry within 24 hours.</p>`
  )

  await sendMail({
    to: inquiry.email,
    subject: `TaioMei Client Care — Reference ${inquiry.id}`,
    html: replyHtml,
    text: `Dear ${inquiry.name}, we received your message (${inquiry.id}) and will reply within 24 hours.`,
    kind: 'contact_reply',
    refId: inquiry.id,
  })

  if (smtp.adminEmail) {
    const adminHtml = wrapAtelierLayout(
      `New Client Inquiry · ${inquiry.id}`,
      'Admin Alert · Contact Form',
      `<p><strong>From:</strong> ${inquiry.name} (${inquiry.email})</p>
       <p><strong>Topic:</strong> ${inquiry.topic}${inquiry.orderRef ? ` · Order ${inquiry.orderRef}` : ''}</p>
       <div style="margin-top:12px;padding:14px;border-radius:10px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);">${inquiry.message}</div>`
    )
    await sendMail({
      to: smtp.adminEmail,
      subject: `[TaioMei Inquiry] ${inquiry.topic} — ${inquiry.name}`,
      html: adminHtml,
      text: `New inquiry from ${inquiry.name} (${inquiry.email}): ${inquiry.message}`,
      kind: 'contact_admin',
      refId: inquiry.id,
    })
  }
}

export async function sendQuoteEmails(quote: EventQuoteRequest) {
  const smtp = getSmtpStatus()
  if (quote.contactEmail) {
    const replyHtml = wrapAtelierLayout(
      `Bespoke Quote Received · ${quote.id}`,
      'TaioMei Events & Bulk Atelier',
      `<p>Dear ${quote.contactName},</p>
       <p>We have received your bulk/event request for <strong>${quote.quantity} × ${quote.productType}</strong> (${quote.eventType}).</p>
       <p>Our production team will send a tailored pricing &amp; timeline proposal shortly.</p>`
    )
    await sendMail({
      to: quote.contactEmail,
      subject: `TaioMei Quote Request ${quote.id} Received`,
      html: replyHtml,
      text: `Dear ${quote.contactName}, we received your quote request ${quote.id} for ${quote.quantity} pcs.`,
      kind: 'quote_reply',
      refId: quote.id,
    })
  }

  if (smtp.adminEmail) {
    const adminHtml = wrapAtelierLayout(
      `New Event Quote · ${quote.id}`,
      'Admin Alert · Bulk Request',
      `<p><strong>Contact:</strong> ${quote.contactName} (${quote.contactEmail || quote.contactPhone})</p>
       <p><strong>Event:</strong> ${quote.eventType} · ${quote.quantity} pcs (${quote.productType})</p>
       <p><strong>Location:</strong> ${quote.location || '—'}</p>`
    )
    await sendMail({
      to: smtp.adminEmail,
      subject: `[TaioMei Quote] ${quote.quantity} pcs ${quote.productType} — ${quote.contactName}`,
      html: adminHtml,
      text: `New quote ${quote.id} from ${quote.contactName}: ${quote.quantity} pcs ${quote.productType}.`,
      kind: 'quote_admin',
      refId: quote.id,
    })
  }
}

export async function sendLowStockAlertEmail(
  orderId: string,
  alerts: Array<{ id: string; name: string; prevCount: number; nextCount: number; stock: string }>
) {
  const smtp = getSmtpStatus()
  if (!smtp.adminEmail || alerts.length === 0) return

  const rows = alerts
    .map(
      (a) =>
        `<tr>
          <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);color:#F2EFE9;">
            <strong>${a.name}</strong> <span style="color:#8E8880;font-size:12px;">(${a.id})</span>
          </td>
          <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);text-align:right;font-family:monospace;color:${
            a.nextCount === 0 ? '#E03E36' : '#F59E0B'
          };">
            ${a.nextCount} left (${a.stock.replace(/_/g, ' ')})
          </td>
        </tr>`
    )
    .join('')

  const html = wrapAtelierLayout(
    `Low Stock Alert · Order ${orderId}`,
    'Inventory Telemetry · Restock Required',
    `<p>The following catalog pieces dropped to critical inventory levels after order <strong>${orderId}</strong>:</p>
     <table style="width:100%;border-collapse:collapse;margin:16px 0;">${rows}</table>
     <p style="font-size:12px;color:#8E8880;">Open the Products tab in the Executive Console to update stock counts.</p>`
  )

  await sendMail({
    to: smtp.adminEmail,
    subject: `[TaioMei Stock Alert] ${alerts.length} item${alerts.length > 1 ? 's' : ''} low/out of stock`,
    html,
    text: `Low stock alert after order ${orderId}: ${alerts.map((a) => `${a.name} (${a.nextCount} left)`).join(', ')}`,
    kind: 'low_stock_alert',
    refId: orderId,
  })
}
