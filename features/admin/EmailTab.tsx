'use client'

import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Mail, RefreshCw, Send, AlertTriangle, XCircle } from 'lucide-react'
import { useUI } from '../../store/ui'
import type { EmailLogEntry } from '../../lib/mailer'

interface SmtpInfo {
  configured: boolean
  host: string | null
  port: number
  from: string | null
  adminEmail: string | null
}

export function EmailTab({ onAction }: { onAction?: (msg: string) => void }) {
  const { pushToast } = useUI()
  const [smtp, setSmtp] = useState<SmtpInfo | null>(null)
  const [logs, setLogs] = useState<EmailLogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [testTo, setTestTo] = useState('')
  const [sending, setSending] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/email', { cache: 'no-store' })
      const data = (await res.json()) as {
        ok?: boolean
        smtp?: SmtpInfo
        logs?: EmailLogEntry[]
      }
      if (data.ok) {
        if (data.smtp) {
          setSmtp(data.smtp)
          if (!testTo && data.smtp.adminEmail) setTestTo(data.smtp.adminEmail)
        }
        if (Array.isArray(data.logs)) setLogs(data.logs)
      }
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [testTo])

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const sendTest = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!testTo.trim()) return
    setSending(true)
    try {
      const res = await fetch('/api/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: testTo.trim() }),
      })
      const data = (await res.json()) as { ok?: boolean; status?: string; error?: string }
      if (data.ok) {
        pushToast({ kind: 'success', title: 'Test email sent', desc: testTo.trim() })
        onAction?.(`Sent SMTP test email to ${testTo.trim()}`)
      } else {
        pushToast({
          kind: 'error',
          title: data.status === 'skipped' ? 'SMTP not configured' : 'Send failed',
          desc: data.error || 'Check .env.local',
        })
      }
      await load()
    } catch {
      pushToast({ kind: 'error', title: 'Failed to send test email' })
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6A87C]">
            Messaging · Hostinger / Gmail SMTP
          </p>
          <h1 className="font-display text-2xl font-medium text-[#F2EFE9] mt-1">
            Email Automation &amp; SMTP Logs
          </h1>
          <p className="text-xs text-[#8E8880] mt-1">
            Automated order receipts, status updates, contact replies, and quote alerts
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="btn-ghost btn-sm text-xs cursor-pointer"
        >
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* SMTP Status + Test Sender */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-medium text-[#F2EFE9] flex items-center gap-2">
              <Mail size={15} className="text-[#C6A87C]" />
              SMTP Transport Status
            </div>
            {smtp?.configured ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
                <CheckCircle2 size={11} /> Connected
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 font-mono text-[10px] text-amber-300">
                <AlertTriangle size={11} /> Setup Required
              </span>
            )}
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5 text-xs space-y-1.5 text-[#9E988E]">
            <div>
              Host: <span className="font-mono text-[#F2EFE9]">{smtp?.host || 'Not set'}</span> · Port:{' '}
              <span className="font-mono text-[#F2EFE9]">{smtp?.port ?? 465}</span>
            </div>
            <div>
              Sender: <span className="font-mono text-[#F2EFE9]">{smtp?.from || 'Not set'}</span>
            </div>
            <div>
              Admin Alert To:{' '}
              <span className="font-mono text-[#F2EFE9]">{smtp?.adminEmail || 'Not set'}</span>
            </div>
          </div>

          {!smtp?.configured && (
            <div className="rounded-xl border border-[#C6A87C]/25 bg-[#C6A87C]/[0.05] p-3 text-[11px] text-[#D6D2CB] font-mono leading-relaxed">
              Add to .env.local &amp; run <span className="text-[#C6A87C]">npm install nodemailer</span>:
              <br />
              SMTP_HOST=&quot;smtp.hostinger.com&quot; (or &quot;smtp.gmail.com&quot;)
              <br />
              SMTP_PORT=&quot;465&quot;
              <br />
              SMTP_USER=&quot;orders@yourdomain.com&quot;
              <br />
              SMTP_PASS=&quot;your-smtp-or-app-password&quot;
              <br />
              ADMIN_EMAIL=&quot;admin@yourdomain.com&quot;
            </div>
          )}
        </div>

        <form
          onSubmit={sendTest}
          className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-5 flex flex-col justify-between space-y-4"
        >
          <div>
            <div className="text-xs font-medium text-[#F2EFE9]">Send Test Verification Email</div>
            <p className="text-xs text-[#8E8880] mt-1">
              Verify Hostinger or Gmail SMTP credentials and inspect delivery status in MongoDB logs.
            </p>
          </div>
          <div className="space-y-3">
            <div>
              <label className="label">Recipient Email</label>
              <input
                type="email"
                value={testTo}
                onChange={(e) => setTestTo(e.target.value)}
                placeholder="you@example.com"
                className="input"
                required
              />
            </div>
            <button
              type="submit"
              disabled={sending}
              className="btn-primary btn-sm text-xs cursor-pointer disabled:opacity-50"
            >
              <Send size={13} />
              {sending ? 'Sending...' : 'Send Test Email'}
            </button>
          </div>
        </form>
      </div>

      {/* Email Logs Table */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.06] flex items-center justify-between">
          <span className="text-xs font-medium text-[#F2EFE9]">Recent Email Delivery Logs</span>
          <span className="font-mono text-[10px] text-[#8E8880]">{logs.length} records</span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-[#8E8880]">Loading email logs...</div>
        ) : logs.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#8E8880]">
            No email logs yet. Place an order, submit a contact form, or send a test email above.
          </div>
        ) : (
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full min-w-[680px] text-xs">
              <thead>
                <tr className="text-left text-[11px] text-[#8E8880] border-b border-white/[0.06]">
                  <th className="p-3.5 font-medium">Status</th>
                  <th className="p-3.5 font-medium">Recipient</th>
                  <th className="p-3.5 font-medium">Type</th>
                  <th className="p-3.5 font-medium">Subject / Note</th>
                  <th className="p-3.5 font-medium text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02]">
                    <td className="p-3.5">
                      {log.status === 'sent' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-300 font-mono text-[10px] uppercase">
                          <CheckCircle2 size={12} /> Sent
                        </span>
                      ) : log.status === 'skipped' ? (
                        <span className="inline-flex items-center gap-1 text-amber-300 font-mono text-[10px] uppercase">
                          <AlertTriangle size={12} /> Skipped
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#E03E36] font-mono text-[10px] uppercase">
                          <XCircle size={12} /> Failed
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-[#F2EFE9]">{log.to}</td>
                    <td className="p-3.5 font-mono text-[10px] uppercase text-[#C6A87C]">
                      {log.kind.replace(/_/g, ' ')}
                    </td>
                    <td className="p-3.5">
                      <div className="text-[#D6D2CB] truncate max-w-[280px]">{log.subject}</div>
                      {log.error && (
                        <div className="text-[10px] text-[#E03E36] truncate max-w-[280px]">
                          {log.error}
                        </div>
                      )}
                    </td>
                    <td className="p-3.5 text-right font-mono text-[10px] text-[#8E8880]">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
