'use client'

import { useState } from 'react'
import { useParams, Link } from '../lib/router'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronDown,
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  Truck,
  RefreshCw,
  ShieldCheck,
  FileText,
  Check,
  ArrowRight,
  Compass,
} from 'lucide-react'
import { useI18n } from '../i18n'
import { useHead } from '../lib/seo'
import { useUI } from '../store/ui'

interface Block {
  h?: string
  p?: string
  list?: string[]
}
interface PageDef {
  title: string
  intro: string
  icon: typeof FileText
  blocks?: Block[]
}

const PAGES: Record<string, PageDef> = {
  about: {
    title: 'About TaioMei',
    icon: Compass,
    intro:
      'TaioMei is a next-generation fashion house — designed in Kuala Lumpur, built for a global wardrobe. We fuse heavyweight materials with a personalized bespoke studio.',
    blocks: [
      {
        h: 'Our philosophy',
        p: 'We believe clothing should be an extension of identity. Every piece is engineered with precision-cut patterns, reinforced seams, and a refined hand-feel — then made truly yours through live 3D customization.',
      },
      {
        h: 'Designed in Kuala Lumpur',
        p: 'Our studio is rooted in Kuala Lumpur, drawing on regional craft culture and world-class manufacturing partners to deliver global-quality garments across Asia, Europe, and North America.',
      },
      {
        h: 'What makes us different',
        list: [
          'Minimum five distinct visual styles on every silhouette',
          'Live 3D customization with your own artwork, typography, and monograms',
          'Fast 1–3 day dispatch on in-stock pieces with 8-stage live tracking',
          'Delivered Duty Paid (DDP) global courier — zero surprise fees at delivery',
          'A personal style dossier that learns your fit and color preferences',
        ],
      },
      {
        h: 'Sustainability',
        p: 'We prioritize organic and recycled fabrics, made-to-order production to reduce waste, and minimal reusable packaging.',
      },
    ],
  },
  delivery: {
    title: 'Delivery & Global DDP',
    icon: Truck,
    intro:
      'Fast, tracked delivery worldwide — with Delivered Duty Paid (DDP) transparency from checkout to your doorstep.',
    blocks: [
      {
        h: 'In-stock items',
        p: 'Pieces marked “Available Now” are dispatched from our fulfillment hub and delivered within 1–3 business days locally or 2–4 days via express international DHL.',
      },
      {
        h: 'Made / imported on request',
        p: 'Items marked “Made / Imported on Request” and custom 3D studio pieces are crafted specially for you and arrive within 5–7 business days.',
      },
      {
        h: 'Shipping & duties',
        list: [
          'Delivered Duty Paid (DDP) — VAT, GST, and import duties are settled upfront',
          'Complimentary express shipping automatically unlocks above regional thresholds',
          'Bulk and event commissions receive dedicated logistics scheduling',
        ],
      },
      {
        h: 'Order tracking',
        p: 'Every order moves through eight clear stages — Placed, Confirmed, Processing, Packed, Shipped, Out for Delivery, and Delivered. Track it live anytime.',
      },
    ],
  },
  returns: {
    title: 'Returns & Fit Guarantee',
    icon: RefreshCw,
    intro: 'Not quite right? We keep exchanges and returns simple, so you can commission with total confidence.',
    blocks: [
      {
        h: '14-day returns',
        p: 'Return unworn, unwashed items with original tags within 14 days of delivery for a full refund or free size exchange.',
      },
      {
        h: 'How it works',
        list: [
          'Start a return from your Account under Orders',
          'Choose refund or size exchange and download your prepaid label',
          'Drop off at any partner courier point — we handle the rest',
        ],
      },
      {
        h: 'First-Order Fit Guarantee (Custom Items)',
        p: 'Because bespoke 3D pieces are made uniquely for you, they are eligible for a complimentary remake if there is a print, sizing, or manufacturing discrepancy.',
      },
      {
        h: 'Refund timing',
        p: 'Approved refunds are issued to your original payment method within 5–7 business days of receiving the return.',
      },
    ],
  },
  faq: {
    title: 'Frequently Asked Questions',
    icon: FileText,
    intro: 'Everything you need to know about shopping, customizing, and receiving your TaioMei pieces.',
  },
  contact: {
    title: 'Contact & Support',
    icon: Mail,
    intro: 'Our concierge is here to help — from styling advice to order support and bulk commissions.',
  },
  privacy: {
    title: 'Privacy Policy',
    icon: ShieldCheck,
    intro: 'Your trust matters. This policy explains what we collect, why, and the control you have over your data.',
    blocks: [
      {
        h: 'What we collect',
        p: 'Account details you provide (name, phone, email, addresses), your order history, saved 3D designs and style preferences, and essential session analytics.',
      },
      {
        h: 'How we use it',
        list: [
          'To process orders, payments, and global DDP delivery',
          'To personalize recommendations and your style dossier',
          'To provide concierge support and live order updates',
          'To improve site performance and account security',
        ],
      },
      {
        h: 'Your choices',
        p: 'You can view, edit, or delete your account data at any time from your Account settings.',
      },
      {
        h: 'Data security',
        p: 'Payments are encrypted in transit and we never store full card details.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    icon: FileText,
    intro: 'The ground rules for using TaioMei Atelier. By shopping with us, you agree to these terms.',
    blocks: [
      {
        h: 'Orders & pricing',
        p: 'Prices are displayed in your selected regional currency with Delivered Duty Paid (DDP) transparency. We reserve the right to correct pricing errors and limit quantities.',
      },
      {
        h: 'Accounts',
        p: 'You are responsible for keeping your account secure. Higher-value orders may require quick phone verification for fraud protection.',
      },
      {
        h: 'Customization',
        p: 'You confirm you hold the rights to any artwork, text, or logos you upload in the 3D studio.',
      },
      {
        h: 'Intellectual property',
        p: 'All site content, branding, and garment designs are the property of TaioMei and may not be reproduced without permission.',
      },
    ],
  },
}

const FAQS = [
  {
    q: 'How long does delivery take?',
    a: 'In-stock items arrive in 1–3 business days. Made / imported on request and customized 3D items arrive in 5–7 business days.',
  },
  {
    q: 'Can I customize any product?',
    a: 'Most apparel, caps, and bags support customization. Head to our 3D Studio to add text, artwork, and your logo with a live preview.',
  },
  {
    q: 'Are customs duties included?',
    a: 'Yes. We ship Delivered Duty Paid (DDP) across all supported regions so there are zero surprise fees at your doorstep.',
  },
  {
    q: 'Do I need an account to order?',
    a: 'You can check out as a guest for most orders. Creating an account unlocks live order tracking, saved 3D designs, and your style dossier.',
  },
  {
    q: 'How do returns work?',
    a: 'Unworn items with tags can be returned within 14 days for a refund or free size exchange. Custom items are covered by our First-Order Fit Guarantee.',
  },
  {
    q: 'Can you handle bulk and event orders?',
    a: 'Absolutely. Visit Event Orders to request a quote — we handle weddings, teams, corporate branding, and campaigns with volume tiers up to 25% off.',
  },
  {
    q: 'Which languages & currencies are supported?',
    a: 'We support English, Bahasa Melayu, Tiếng Việt, 简体中文, and বাংলা, with local pricing in USD, SGD, MYR, CNY, BDT, EUR, GBP, and JPY.',
  },
]

export default function StaticPage({ forcedSlug }: { forcedSlug?: string }) {
  const params = useParams()
  const slug = forcedSlug ?? (typeof params.slug === 'string' ? params.slug : 'about')
  const { t } = useI18n()
  const page = PAGES[slug] ?? PAGES.about
  const Icon = page.icon

  useHead({
    title: `${page.title} — TaioMei`,
    description: page.intro,
    path: `/${slug}`,
  })

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/10 bg-[#0b0b0f]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(60% 65% at 25% 0%, rgba(198,168,124,0.08), transparent 70%)',
          }}
        />
        <div className="container-max section-pad py-12 sm:py-16 relative z-10">
          <div className="flex items-center gap-2 text-xs text-[#9E988E] mb-4">
            <Link to="/" className="hover:text-[#F2EFE9] transition">
              {t('nav.home')}
            </Link>
            <span>/</span>
            <span className="text-[#F2EFE9]">{page.title}</span>
          </div>
          <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#C6A87C] mb-3">
            <Icon size={14} /> TaioMei Archive
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#F2EFE9] max-w-3xl">
            {page.title}
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#9E988E] max-w-2xl leading-relaxed">
            {page.intro}
          </p>
        </div>
      </section>

      <section className="container-max section-pad">
        {slug === 'faq' ? (
          <Faq />
        ) : slug === 'contact' ? (
          <ContactFallback />
        ) : (
          <Content blocks={page.blocks ?? []} />
        )}
      </section>
    </div>
  )
}

function Content({ blocks }: { blocks: Block[] }) {
  const { t } = useI18n()
  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-10 items-start">
      <div className="space-y-8 max-w-2xl">
        {blocks.map((b, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.04 }}
            className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-6"
          >
            {b.h && <h2 className="font-display text-lg font-medium text-[#F2EFE9] mb-2">{b.h}</h2>}
            {b.p && <p className="text-sm text-[#9E988E] leading-relaxed">{b.p}</p>}
            {b.list && (
              <ul className="mt-3 space-y-2.5">
                {b.list.map((li) => (
                  <li key={li} className="flex items-start gap-2.5 text-sm text-[#C8C2B8]">
                    <Check size={15} className="text-[#C6A87C] mt-0.5 shrink-0" />
                    <span>{li}</span>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        ))}
      </div>

      <aside className="rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 lg:sticky lg:top-24">
        <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6A87C]">
          Client Concierge
        </div>
        <h3 className="font-display text-lg font-medium text-[#F2EFE9] mt-1">Need a hand?</h3>
        <p className="text-xs text-[#9E988E] mt-1.5 leading-relaxed">
          Our atelier team is available to assist with sizing, custom 3D prints, and global DDP
          orders.
        </p>
        <Link to="/contact" className="btn-primary btn-sm w-full mt-5 text-xs">
          <Mail size={14} /> Contact Concierge
        </Link>
        <Link to="/survey" className="btn-ghost btn-sm w-full mt-2.5 text-xs">
          {t('action.startSurvey')} <ArrowRight size={13} />
        </Link>
      </aside>
    </div>
  )
}

function Faq() {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <div className="max-w-2xl space-y-3">
      {FAQS.map((f, i) => (
        <div
          key={i}
          className="rounded-2xl border border-white/10 bg-[#0b0b0f] overflow-hidden hover:border-white/20 transition-colors"
        >
          <button
            type="button"
            onClick={() => setOpen(open === i ? null : i)}
            className="w-full flex items-center justify-between gap-4 p-5 text-left cursor-pointer"
          >
            <span className="font-display text-sm sm:text-base font-medium text-[#F2EFE9]">
              {f.q}
            </span>
            <ChevronDown
              size={16}
              className={`text-[#C6A87C] shrink-0 transition-transform duration-200 ${
                open === i ? 'rotate-180' : ''
              }`}
            />
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                <p className="px-5 pb-5 text-sm text-[#9E988E] leading-relaxed">{f.a}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  )
}

function ContactFallback() {
  const { t } = useI18n()
  const { pushToast } = useUI()
  const [sent, setSent] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' })

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setSent(true)
    pushToast({ kind: 'success', title: 'Message sent', desc: 'Our team will reply within 24 hours.' })
  }

  const info = [
    { icon: Mail, label: 'Email', value: 'concierge@taiomei.com' },
    { icon: Phone, label: 'Phone', value: '+60 3-2148 9200' },
    { icon: MapPin, label: 'Studio', value: 'Kuala Lumpur, Malaysia' },
    { icon: Clock, label: 'Hours', value: 'Mon–Sat · 10:00–19:00 MYT' },
  ]

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-8 items-start max-w-4xl">
      <form onSubmit={submit} className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-6 space-y-4">
        {sent ? (
          <div className="text-center py-10">
            <div className="h-14 w-14 rounded-full border border-emerald-500/30 bg-emerald-500/10 grid place-items-center mx-auto mb-4">
              <Check size={26} className="text-emerald-400" />
            </div>
            <h3 className="font-display text-xl font-medium text-[#F2EFE9]">
              Thanks, {form.name || 'client'}!
            </h3>
            <p className="text-sm text-[#9E988E] mt-1">
              We&apos;ve received your message and will reply within 24 hours.
            </p>
            <button
              type="button"
              onClick={() => {
                setSent(false)
                setForm({ name: '', email: '', subject: '', message: '' })
              }}
              className="btn-ghost btn-sm mt-5 text-xs cursor-pointer"
            >
              Send another
            </button>
          </div>
        ) : (
          <>
            <h2 className="font-display text-xl font-medium text-[#F2EFE9]">Send us a message</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="label">Your name</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="label">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="input"
                  required
                />
              </div>
            </div>
            <div>
              <label className="label">Subject</label>
              <input
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">Message</label>
              <textarea
                rows={5}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="input"
                required
              />
            </div>
            <button type="submit" className="btn-primary w-full text-xs cursor-pointer">
              <Send size={14} /> Send message
            </button>
          </>
        )}
      </form>

      <aside className="space-y-3">
        {info.map((it) => (
          <div
            key={it.label}
            className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-4 flex items-center gap-3"
          >
            <div className="h-10 w-10 rounded-xl border border-white/10 bg-white/[0.03] grid place-items-center shrink-0">
              <it.icon size={16} className="text-[#C6A87C]" />
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#9E988E]">
                {it.label}
              </div>
              <div className="text-xs text-[#F2EFE9]">{it.value}</div>
            </div>
          </div>
        ))}
        <div className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-5 text-center">
          <p className="text-xs text-[#9E988E]">
            For bulk &amp; event enquiries, request a tailored quote.
          </p>
          <Link to="/events" className="btn-gold btn-sm w-full mt-3 text-xs">
            {t('action.requestQuote')}
          </Link>
        </div>
      </aside>
    </div>
  )
}

