import type { Order } from '../../types'
import { formatMoney } from '../../lib/format'

export function exportOrdersCsv(orders: Order[], symbol: string) {
  const headers = [
    'Order ID',
    'Date',
    'Customer',
    'Phone',
    'Country',
    'Items',
    'Total',
    'Status',
    'Payment',
  ]

  const rows = orders.map((o) => [
    o.id,
    new Date(o.placedAt).toISOString().slice(0, 10),
    o.customer.name,
    o.customer.phone,
    o.customer.country,
    String(o.items.reduce((s, i) => s + i.qty, 0)),
    formatMoney(o.total, symbol),
    o.status,
    o.payment,
  ])

  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `taiomei-orders-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export function printDdpInvoice(order: Order, symbol: string) {
  const win = window.open('', '_blank', 'width=820,height=900')
  if (!win) return

  const itemsHtml = order.items
    .map(
      (it) => `
      <tr>
        <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;">
          <strong>${it.name}</strong><br/>
          <span style="color:#6b7280;font-size:12px;">${it.styleName} · ${it.colorName} · Size ${it.size}${
        it.customizationLabel ? ` · Custom: ${it.customizationLabel}` : ''
      }</span>
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;text-align:center;">${it.qty}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatMoney(
          it.price * it.qty,
          symbol
        )}</td>
      </tr>`
    )
    .join('')

  win.document.write(`<!doctype html>
<html>
<head>
  <title>TaioMei DDP Invoice — ${order.id}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #111827; padding: 36px; max-width: 760px; margin: 0 auto; }
    .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111827; padding-bottom: 18px; }
    .brand { font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }
    .badge { display: inline-block; background: #111827; color: #fff; font-size: 11px; padding: 4px 10px; border-radius: 999px; letter-spacing: 0.08em; text-transform: uppercase; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin: 24px 0; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 12px; }
    th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #6b7280; padding: 8px; border-bottom: 1px solid #111827; }
    .totals { margin-top: 20px; width: 280px; margin-left: auto; font-size: 13px; }
    .totals div { display: flex; justify-content: space-between; padding: 5px 0; }
    .grand { font-size: 16px; font-weight: 700; border-top: 2px solid #111827; padding-top: 8px !important; margin-top: 6px; }
    .foot { margin-top: 36px; font-size: 11px; color: #6b7280; border-top: 1px solid #e5e7eb; padding-top: 14px; }
  </style>
</head>
<body>
  <div class="head">
    <div>
      <div class="brand">TaioMei Atelier</div>
      <div style="font-size:12px;color:#6b7280;margin-top:4px;">Commercial Invoice &amp; DDP Packing Slip</div>
    </div>
    <div style="text-align:right;">
      <span class="badge">Delivered Duty Paid (DDP)</span>
      <div style="font-size:14px;font-weight:600;margin-top:8px;">${order.id}</div>
      <div style="font-size:12px;color:#6b7280;">${new Date(order.placedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })}</div>
    </div>
  </div>
  <div class="meta">
    <div>
      <div style="font-size:11px;text-transform:uppercase;color:#6b7280;margin-bottom:4px;">Ship To</div>
      <strong>${order.customer.name}</strong><br/>
      ${order.customer.address}<br/>
      ${order.customer.city} ${order.customer.postal}<br/>
      ${order.customer.country}<br/>
      ${order.customer.phone}
    </div>
    <div>
      <div style="font-size:11px;text-transform:uppercase;color:#6b7280;margin-bottom:4px;">Dispatch &amp; Terms</div>
      Payment: ${order.payment}<br/>
      Incoterms: DDP (Duties &amp; VAT/GST Settled)<br/>
      Status: ${order.status.toUpperCase()}
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Item &amp; Specifications</th>
        <th style="text-align:center;">Qty</th>
        <th style="text-align:right;">Amount</th>
      </tr>
    </thead>
    <tbody>${itemsHtml}</tbody>
  </table>
  <div class="totals">
    <div><span>Subtotal</span><span>${formatMoney(order.subtotal, symbol)}</span></div>
    ${
      order.discount > 0
        ? `<div><span>Discount</span><span>- ${formatMoney(order.discount, symbol)}</span></div>`
        : ''
    }
    <div><span>Express Shipping</span><span>${order.shipping === 0 ? 'Complimentary' : formatMoney(order.shipping, symbol)}</span></div>
    <div><span>Duties &amp; Import Taxes</span><span>Included (DDP)</span></div>
    <div class="grand"><span>Total</span><span>${formatMoney(order.total, symbol)}</span></div>
  </div>
  <div class="foot">
    TaioMei Atelier · Lot 42, Jalan Bukit Bintang, 55100 Kuala Lumpur · concierge@taiomei.com
  </div>
  <script>window.onload = () => window.print()</script>
</body>
</html>`)
  win.document.close()
}
