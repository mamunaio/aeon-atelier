'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, MessageCircle, Send, Sparkles, X } from 'lucide-react'
import { NovaMascot } from './NovaMascot'
import { useUI, type StepKey } from '../../store/ui'
import { useAuth } from '../../store/auth'
import { useWishlist } from '../../store/wishlist'
import { useCart } from '../../store/cart'
import { useI18n } from '../../i18n'
import { Link, useNavigate } from '../../lib/router'
import { PRODUCTS } from '../../data/products'
import { getProductDemoPhotos } from '../../data/productImages'
import { search as runSearch } from '../../lib/search'
import { recommend } from '../../lib/recommend'
import { formatMoney } from '../../lib/format'
import type { Product, StyleProfile } from '../../types'

const STEP_ORDER: StepKey[] = [
  'discover',
  'style',
  'color',
  'size',
  'customize',
  'cart',
  'checkout',
  'delivery',
]

const STEP_MESSAGE: Record<StepKey, string> = {
  discover: 'assistant.discover',
  style: 'assistant.style',
  color: 'assistant.color',
  size: 'assistant.size',
  customize: 'assistant.customize',
  cart: 'assistant.cart',
  checkout: 'assistant.checkout',
  delivery: 'assistant.delivery',
}

interface ChatMsg {
  id: string
  role: 'assistant' | 'user'
  text: string
  products?: Product[]
  action?: { label: string; to: string }
}

const QUICK_PROMPTS = [
  'Suggest an outfit',
  'Black hoodies under $60',
  'Custom 3D studio',
  'Track my order',
]

function buildReply(
  query: string,
  ctx: {
    profile?: StyleProfile
    wishlistIds: string[]
    cartProductIds: string[]
  }
): Omit<ChatMsg, 'id' | 'role'> {
  const q = query.trim().toLowerCase()

  if (/\b(track|order|shipping|delivery|dispatch|arrive)\b/.test(q)) {
    return {
      text: 'In-stock pieces dispatch within 1–3 business days; bespoke orders take 5–7 days across 8 live tracking stages.',
      action: { label: 'Track Order', to: '/track' },
    }
  }

  if (/\b(custom|3d|print|logo|monogram|embroidery|bespoke)\b/.test(q)) {
    return {
      text: 'You can upload artwork, add custom typography, and preview prints live on our 3D garments in the studio.',
      action: { label: 'Open 3D Studio', to: '/customize' },
    }
  }

  if (/\b(event|bulk|wedding|corporate|team|quote|uniform)\b/.test(q)) {
    return {
      text: 'Bulk & event commissions start at 10 units with 15% off at 50+ units and 25% off at 200+ units.',
      action: { label: 'Request Bulk Quote', to: '/events' },
    }
  }

  if (/\b(return|exchange|refund|contact|support|help|agent)\b/.test(q)) {
    return {
      text: 'We offer 14-day unworn returns & exchanges. Reach our client concierge directly for sizing or order help.',
      action: { label: 'Contact Concierge', to: '/contact' },
    }
  }

  if (/\b(quiz|survey|recommend|suggest|outfit|style|look|wear)\b/.test(q)) {
    const recos = recommend(
      {
        profile: ctx.profile,
        wishlistIds: ctx.wishlistIds,
        cartProductIds: ctx.cartProductIds,
      },
      3
    ).map((r) => r.product)

    return {
      text: ctx.profile
        ? `Curated for your ${ctx.profile.vibe} (${ctx.profile.boldness}) profile:`
        : 'Here are three standout pieces from the current archive. Take the 60-second Style Quiz for deeper matching:',
      products: recos,
      action: ctx.profile
        ? { label: 'Browse All Pieces', to: '/shop' }
        : { label: 'Take Style Quiz', to: '/survey' },
    }
  }

  // Price filter extraction e.g. "under $60", "below 100"
  const priceMatch = q.match(/(?:under|below|less than|<)\s*\$?\s*(\d+)/)
  const maxPrice = priceMatch ? Number(priceMatch[1]) : null
  const cleanedQuery = q.replace(/(?:under|below|less than|<)\s*\$?\s*\d+/g, '').trim()

  let matches: Product[] = cleanedQuery
    ? runSearch(cleanedQuery).map((h) => h.product)
    : [...PRODUCTS]
  if (maxPrice !== null) {
    matches = matches.filter((p) => p.price <= maxPrice)
  }

  if (matches.length > 0) {
    return {
      text: `Found ${matches.length} matching ${matches.length === 1 ? 'piece' : 'pieces'} in the archive:`,
      products: matches.slice(0, 3),
      action: {
        label: 'View All Results',
        to: cleanedQuery ? `/shop?q=${encodeURIComponent(cleanedQuery)}` : '/shop',
      },
    }
  }

  return {
    text: 'I could not find an exact match for that query. Try searching by garment, color, or budget — or explore our curated collections.',
    action: { label: 'Explore Collections', to: '/collections' },
  }
}

export function FashionAssistant() {
  const { assistantOpen, setAssistantOpen, assistantStep, assistantMood, reduceMotion } = useUI()
  const { user } = useAuth()
  const wishlist = useWishlist()
  const cart = useCart()
  const { t } = useI18n()
  const navigate = useNavigate()

  const currentIdx = STEP_ORDER.indexOf(assistantStep)
  const statusMsg =
    assistantMood === 'celebrate' ? t('assistant.celebrate') : t(STEP_MESSAGE[assistantStep])

  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMsg[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Welcome to TaioMei Atelier Concierge. Ask for outfit recommendations, search by color or budget, or get help with 3D customization and orders.',
    },
  ])
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, assistantOpen])

  const sendQuery = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return

    const userMsg: ChatMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    }

    const reply = buildReply(trimmed, {
      profile: user?.styleProfile,
      wishlistIds: wishlist.ids,
      cartProductIds: cart.items.map((i) => i.productId),
    })

    const botMsg: ChatMsg = {
      id: `a-${Date.now() + 1}`,
      role: 'assistant',
      ...reply,
    }

    setMessages((prev) => [...prev, userMsg, botMsg])
    setInput('')
  }

  return (
    <>
      {/* Launcher */}
      <AnimatePresence>
        {!assistantOpen && (
          <motion.button
            type="button"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            onClick={() => setAssistantOpen(true)}
            aria-label={t('assistant.open')}
            className="fixed z-40 bottom-20 left-4 sm:bottom-6 sm:left-6 group cursor-pointer"
          >
            <span className="absolute inset-0 rounded-full bg-aurora-500/40 blur-xl group-hover:bg-aurora-500/60 transition-colors" />
            <span
              className={`relative block rounded-full glass-strong p-1.5 shadow-glow ${
                reduceMotion ? '' : 'nova-float'
              }`}
            >
              <NovaMascot mood="wave" size={60} />
            </span>
            <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#C6A87C] text-[#09090B] shadow-md">
              <MessageCircle size={12} />
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Concierge Panel */}
      <AnimatePresence>
        {assistantOpen && (
          <motion.div
            initial={{ y: 24, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="fixed z-40 bottom-20 left-4 sm:bottom-6 sm:left-6 w-[360px] max-w-[calc(100vw-2rem)] rounded-3xl border border-white/15 bg-[#0b0b0f]/95 backdrop-blur-xl shadow-[0_24px_64px_rgba(0,0,0,0.85)] overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 border-b border-white/10">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className={`shrink-0 ${reduceMotion ? '' : 'nova-float'}`}>
                    <NovaMascot mood={assistantMood} size={42} />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6A87C]">
                      <Sparkles size={11} /> {t('assistant.name')} · AI Stylist
                    </div>
                    <p className="text-[11px] text-[#9E988E] leading-snug mt-0.5 line-clamp-1">
                      {statusMsg}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAssistantOpen(false)}
                  aria-label={t('assistant.close')}
                  className="h-7 w-7 rounded-full border border-white/10 bg-white/[0.03] grid place-items-center text-[#9E988E] hover:text-[#F2EFE9] hover:border-white/25 transition cursor-pointer shrink-0"
                >
                  <X size={14} />
                </button>
              </div>

              {/* Compact Journey Bar */}
              <div className="mt-3">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.14em] text-[#9E988E] mb-1.5">
                  <span>{t(`steps.${assistantStep}`)}</span>
                  <span>
                    {currentIdx + 1}/{STEP_ORDER.length}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {STEP_ORDER.map((s, i) => (
                    <div
                      key={s}
                      className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                        i <= currentIdx ? 'bg-[#C6A87C]' : 'bg-white/10'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="p-4 space-y-3 max-h-[300px] overflow-y-auto text-xs"
            >
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[#F2EFE9] text-[#09090B] font-medium'
                        : 'border border-white/10 bg-white/[0.04] text-[#F2EFE9]'
                    }`}
                  >
                    {m.text}
                  </div>

                  {/* Product Mini-Cards */}
                  {m.products && m.products.length > 0 && (
                    <div className="mt-2 w-full space-y-1.5">
                      {m.products.map((p) => {
                        const photo = getProductDemoPhotos(p.kind, 0)[0]
                        return (
                          <Link
                            key={p.id}
                            to={`/product/${p.slug}`}
                            onClick={() => setAssistantOpen(false)}
                            className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#121216] p-2 hover:border-[#C6A87C]/50 transition group"
                          >
                            {photo && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={photo}
                                alt={p.name}
                                className="h-11 w-9 rounded-lg object-cover bg-[#0b0b0f] shrink-0"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-medium text-[#F2EFE9] truncate group-hover:text-[#C6A87C] transition">
                                {p.name}
                              </div>
                              <div className="text-[11px] font-mono text-[#9E988E]">
                                {formatMoney(p.price)} · ★ {p.rating}
                              </div>
                            </div>
                            <ArrowRight
                              size={13}
                              className="text-[#9E988E] group-hover:text-[#F2EFE9] shrink-0 mr-1"
                            />
                          </Link>
                        )
                      })}
                    </div>
                  )}

                  {m.action && (
                    <button
                      type="button"
                      onClick={() => {
                        setAssistantOpen(false)
                        navigate(m.action!.to)
                      }}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#C6A87C]/40 bg-[#C6A87C]/10 px-3 py-1.5 text-[11px] font-medium text-[#C6A87C] hover:bg-[#C6A87C] hover:text-[#09090B] transition cursor-pointer"
                    >
                      {m.action.label}
                      <ArrowRight size={12} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Quick Prompts */}
            <div className="px-4 pb-2 flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => sendQuery(qp)}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] text-[#9E988E] hover:border-[#C6A87C]/40 hover:text-[#F2EFE9] transition cursor-pointer"
                >
                  {qp}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                sendQuery(input)
              }}
              className="p-3 border-t border-white/10 flex items-center gap-2 bg-[#09090B]/60"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about outfits, hoodies under $60..."
                className="flex-1 rounded-xl border border-white/10 bg-[#121216] px-3 py-2 text-xs text-[#F2EFE9] placeholder:text-[#6E6860] outline-none focus:border-[#C6A87C]/60"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send message"
                className="h-8 w-8 rounded-xl bg-[#F2EFE9] text-[#09090B] grid place-items-center hover:bg-[#E03E36] hover:text-white transition disabled:opacity-40 cursor-pointer shrink-0"
              >
                <Send size={13} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
