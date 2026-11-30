'use client'

import { useState } from 'react'
import { Link } from '../lib/router'
import { motion } from 'framer-motion'
import { Mail, Phone, MapPin, Clock, ArrowRight, Check } from 'lucide-react'
import { useHead } from '../lib/seo'
import { useUI } from '../store/ui'
import { ObsidianSelect } from '../components/ui/ObsidianSelect'

const TOPICS = [
  'Order & Tracking',
  'Bespoke Customization',
  'Events & Bulk Commissions',
  'Returns & Sizing',
  'Press & Partnerships',
  'General Inquiry',
]

export default function Contact() {
  useHead({
    title: 'Contact TaioMei Atelier — Client Concierge & Support',
    description:
      'Reach TaioMei Atelier client concierge for order tracking, bespoke customization, sizing guidance, and private commissions.',
    path: '/contact',
  })

  const { pushToast } = useUI()
  const [sent, setSent] = useState(false)
  const [form, setForm] = useState({
    name: '',
    email: '',
    topic: TOPICS[0],
    orderRef: '',
    message: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
    } catch {
      // ignore offline errors
    }
    setSent(true)
    pushToast({
      kind: 'success',
      title: 'Message received',
      desc: 'Our concierge team will reply within 24 hours.',
    })
  }

  return (
    <div>
      {/* ===== EDITORIAL HERO ===== */}
      <section className="relative overflow-hidden border-b border-white/10 bg-[#0b0b0f]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(58% 68% at 72% 20%, rgba(198,168,124,0.08), transparent 70%)',
          }}
        />
        <div className="container-max section-pad py-12 sm:py-16 relative z-10">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#9E988E]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E03E36]" />
              Client Concierge · Kuala Lumpur &amp; Global
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight leading-[0.98] text-[#F2EFE9] mt-4">
              Contact{' '}
              <span className="block font-[family-name:var(--font-signature)] italic font-normal text-[#C6A87C] mt-1">
                TaioMei Atelier.
              </span>
            </h1>
            <p className="mt-4 text-sm sm:text-base text-[#9E988E] leading-relaxed">
              Questions on sizing, order dispatch, bespoke 3D prints, or private event commissions?
              Speak directly with our studio concierge.
            </p>
          </div>
        </div>
      </section>

      {/* ===== CONTENT GRID ===== */}
      <section className="container-max section-pad">
        <div className="grid lg:grid-cols-[380px_1fr] gap-8 items-start">
          {/* Left: Studio Channels */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-6 space-y-5">
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6A87C]">
                Direct Channels
              </div>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <Mail size={16} className="text-[#C6A87C] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-mono uppercase tracking-wider text-[#9E988E]">
                      Email Concierge
                    </div>
                    <a
                      href="mailto:concierge@taiomei.com"
                      className="text-[#F2EFE9] hover:text-[#C6A87C] transition"
                    >
                      concierge@taiomei.com
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone size={16} className="text-[#C6A87C] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-mono uppercase tracking-wider text-[#9E988E]">
                      Studio Line
                    </div>
                    <span className="text-[#F2EFE9]">+60 3-2148 9200</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin size={16} className="text-[#C6A87C] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-mono uppercase tracking-wider text-[#9E988E]">
                      Atelier Address
                    </div>
                    <p className="text-[#F2EFE9] leading-relaxed">
                      Lot 42, Jalan Bukit Bintang,
                      <br />
                      55100 Kuala Lumpur, Malaysia
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock size={16} className="text-[#C6A87C] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-mono uppercase tracking-wider text-[#9E988E]">
                      Atelier Hours
                    </div>
                    <p className="text-[#F2EFE9]">Mon – Sat · 10:00 – 19:00 MYT</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-6 space-y-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#9E988E]">
                Quick Self-Service
              </div>
              <div className="flex flex-col gap-2 text-xs">
                <Link
                  to="/track"
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-[#F2EFE9] hover:border-[#C6A87C]/40 hover:bg-white/[0.05] transition"
                >
                  <span>Track an Existing Order</span>
                  <ArrowRight size={13} className="text-[#C6A87C]" />
                </Link>
                <Link
                  to="/events"
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-[#F2EFE9] hover:border-[#C6A87C]/40 hover:bg-white/[0.05] transition"
                >
                  <span>Request Bulk / Event Quote</span>
                  <ArrowRight size={13} className="text-[#C6A87C]" />
                </Link>
                <Link
                  to="/faq"
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-[#F2EFE9] hover:border-[#C6A87C]/40 hover:bg-white/[0.05] transition"
                >
                  <span>Delivery, Returns &amp; FAQ</span>
                  <ArrowRight size={13} className="text-[#C6A87C]" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right: Concierge Form */}
          <div className="rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 sm:p-8 lg:p-10">
            {sent ? (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="py-10 text-center max-w-md mx-auto"
              >
                <div className="h-14 w-14 rounded-full border border-emerald-500/30 bg-emerald-500/10 grid place-items-center mx-auto mb-5">
                  <Check size={24} className="text-emerald-400" />
                </div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6A87C]">
                  Inquiry Logged
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#F2EFE9] mt-2">
                  Thank you, {form.name || 'Client'}.
                </h2>
                <p className="text-sm text-[#9E988E] mt-2 leading-relaxed">
                  Your message regarding <span className="text-[#F2EFE9]">{form.topic}</span> has
                  been routed to our concierge desk. Expect a reply within 24 hours.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSent(false)
                    setForm({ ...form, message: '' })
                  }}
                  className="btn-ghost mt-6 text-xs cursor-pointer"
                >
                  Send Another Message
                </button>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="pb-4 border-b border-white/10">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6A87C]">
                    Direct Inquiry
                  </p>
                  <h2 className="font-display text-2xl font-medium text-[#F2EFE9] mt-1">
                    Send a Message
                  </h2>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Full Name</label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Your name"
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label">Email Address</label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@domain.com"
                      className="input"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Inquiry Topic</label>
                    <ObsidianSelect
                      value={form.topic}
                      onChange={(val) => setForm({ ...form, topic: val })}
                      options={TOPICS}
                    />
                  </div>
                  <div>
                    <label className="label">Order Reference (Optional)</label>
                    <input
                      type="text"
                      value={form.orderRef}
                      onChange={(e) => setForm({ ...form, orderRef: e.target.value })}
                      placeholder="e.g. TM-2026-1042"
                      className="input"
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Message</label>
                  <textarea
                    required
                    rows={5}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="How can our atelier assist you?"
                    className="input"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <span className="text-xs text-[#9E988E]">
                    Average concierge response time: under 24 hours.
                  </span>
                  <button type="submit" className="btn-primary text-xs cursor-pointer">
                    Send Message
                    <ArrowRight size={14} />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
