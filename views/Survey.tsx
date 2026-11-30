'use client'

import { useState } from 'react'
import { Link } from '../lib/router'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, ArrowLeft, Check, RefreshCw, ShoppingBag } from 'lucide-react'
import { useI18n } from '../i18n'
import { useHead } from '../lib/seo'
import { useAuth } from '../store/auth'
import { ProductCard } from '../components/ProductCard'
import { QuickView } from '../components/QuickView'
import { recommend } from '../lib/recommend'
import type { StyleProfile, Product } from '../types'

interface QOption {
  value: string
  label: string
  hint?: string
  swatch?: string
}

interface Q {
  key: string
  title: string
  sub?: string
  multi?: boolean
  options: QOption[]
}

const QUESTIONS: Q[] = [
  {
    key: 'vibe',
    title: "What's your fashion vibe?",
    options: [
      { value: 'Streetwear', label: 'Streetwear', hint: 'Bold, oversized, graphic' },
      { value: 'Minimalist', label: 'Minimalist', hint: 'Clean, refined, timeless' },
      { value: 'Classic', label: 'Classic', hint: 'Polished and put-together' },
      { value: 'Luxe', label: 'Luxe', hint: 'Premium materials, statement pieces' },
      { value: 'Athleisure', label: 'Athleisure', hint: 'Sporty, comfortable, versatile' },
      { value: 'Bold', label: 'Bold & Expressive', hint: 'Color, pattern, personality' },
    ],
  },
  {
    key: 'colors',
    title: 'Which colors speak to you?',
    sub: 'Pick as many as you like',
    multi: true,
    options: [
      { value: 'black', label: 'Obsidian Black', swatch: '#0e0e12' },
      { value: 'white', label: 'Alabaster White', swatch: '#f2efe9' },
      { value: 'grey', label: 'Slate Grey', swatch: '#6b7280' },
      { value: 'violet', label: 'Violet', swatch: '#7b4dff' },
      { value: 'teal', label: 'Teal', swatch: '#12d3e0' },
      { value: 'blue', label: 'Cobalt Blue', swatch: '#2b5cff' },
      { value: 'red', label: 'Crimson', swatch: '#e03e36' },
      { value: 'green', label: 'Forest Moss', swatch: '#3f5e42' },
      { value: 'gold', label: 'Champagne Gold', swatch: '#c6a87c' },
    ],
  },
  {
    key: 'formality',
    title: 'How do you usually dress?',
    options: [
      { value: 'Casual', label: 'Casual', hint: 'Everyday comfort' },
      { value: 'Smart Casual', label: 'Smart Casual', hint: 'Elevated but relaxed' },
      { value: 'Formal', label: 'Formal', hint: 'Sharp and tailored' },
    ],
  },
  {
    key: 'boldness',
    title: 'How bold are your choices?',
    options: [
      { value: 'Subtle', label: 'Subtle', hint: 'Understated & versatile' },
      { value: 'Balanced', label: 'Balanced', hint: 'A little of both' },
      { value: 'Bold', label: 'Bold', hint: 'Turn heads' },
    ],
  },
  {
    key: 'fits',
    title: 'Which fits do you love?',
    sub: 'Choose your favorites',
    multi: true,
    options: [
      { value: 'classic', label: 'Classic' },
      { value: 'slim', label: 'Slim' },
      { value: 'relaxed', label: 'Relaxed' },
      { value: 'oversized', label: 'Oversized' },
      { value: 'tailored', label: 'Tailored' },
    ],
  },
  {
    key: 'categories',
    title: 'What are you shopping for?',
    sub: 'Select all that apply',
    multi: true,
    options: [
      { value: 'tshirts', label: 'T-Shirts' },
      { value: 'hoodies', label: 'Hoodies' },
      { value: 'shirts', label: 'Shirts' },
      { value: 'jeans', label: 'Jeans' },
      { value: 'sneakers', label: 'Sneakers' },
      { value: 'watches', label: 'Watches' },
      { value: 'bags', label: 'Bags' },
      { value: 'caps', label: 'Caps' },
    ],
  },
  {
    key: 'price',
    title: "What's your typical budget per piece?",
    options: [
      { value: '0-60', label: 'Under $60', hint: 'Smart everyday value' },
      { value: '60-120', label: '$60 – $120', hint: 'Premium essentials' },
      { value: '120-260', label: '$120 – $260', hint: 'Elevated outerwear & knitwear' },
      { value: '260-1000', label: '$260+', hint: 'Atelier signature line' },
    ],
  },
  {
    key: 'eventType',
    title: 'Any occasion in mind?',
    options: [
      { value: 'everyday', label: 'Everyday wardrobe' },
      { value: 'work', label: 'Work & studio' },
      { value: 'event', label: 'Special event' },
      { value: 'gift', label: 'A gift' },
    ],
  },
]

export default function Survey() {
  const { t } = useI18n()
  const { user, setStyleProfile } = useAuth()
  const [started, setStarted] = useState(false)
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string[]>>({})
  const [profile, setProfile] = useState<StyleProfile | null>(user?.styleProfile ?? null)
  const [quick, setQuick] = useState<Product | null>(null)

  useHead({ title: `${t('survey.title')} — TaioMei`, description: t('survey.sub'), path: '/survey' })

  const q = QUESTIONS[step]
  const current = answers[q?.key] ?? []
  const canNext = current.length > 0

  const choose = (value: string) => {
    setAnswers((a) => {
      const prev = a[q.key] ?? []
      if (q.multi) {
        return {
          ...a,
          [q.key]: prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value],
        }
      }
      return { ...a, [q.key]: [value] }
    })
    if (!q.multi) setTimeout(() => next(), 220)
  }

  const next = () => {
    if (step < QUESTIONS.length - 1) setStep((s) => s + 1)
    else finish()
  }

  const finish = () => {
    const priceStr = (answers.price?.[0] ?? '60-120').split('-').map(Number)
    const built: StyleProfile = {
      vibe: answers.vibe?.[0] ?? 'Minimalist',
      colors: answers.colors ?? [],
      formality: answers.formality?.[0] ?? 'Smart Casual',
      boldness: answers.boldness?.[0] ?? 'Balanced',
      fits: answers.fits ?? [],
      categories: answers.categories ?? [],
      patterns: [],
      fabrics: [],
      priceRange: [priceStr[0] ?? 0, priceStr[1] ?? 260],
      eventType: answers.eventType?.[0] ?? 'everyday',
      completedAt: new Date().toISOString(),
    }
    setStyleProfile(built)
    setProfile(built)
  }

  const restart = () => {
    setProfile(null)
    setStarted(true)
    setStep(0)
    setAnswers({})
  }

  // ---------- Result Dossier ----------
  if (profile) {
    const recos = recommend({ profile }, 8)
    return (
      <div className="container-max section-pad">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-2xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#9E988E]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E03E36]" />
            Personal Style Dossier
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#F2EFE9] mt-3">
            {t('survey.profileTitle')}
          </h1>
          <p className="text-sm sm:text-base text-[#9E988E] mt-2">{t('survey.profileSub')}</p>
        </motion.div>

        <div className="rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 sm:p-8 max-w-2xl mx-auto mt-8">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/10">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6A87C]">
                Your Style Signature
              </div>
              <div className="font-display text-2xl sm:text-3xl font-medium text-[#F2EFE9] mt-1">
                {profile.vibe}{' '}
                <span className="font-[family-name:var(--font-signature)] italic font-normal text-[#C6A87C]">
                  · {profile.boldness}
                </span>
              </div>
            </div>
            <span className="rounded-full border border-[#C6A87C]/40 bg-[#C6A87C]/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#C6A87C]">
              Saved to Profile
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-x-8 gap-y-3 mt-5 text-sm">
            <Trait label="Dress style" value={profile.formality} />
            <Trait label="Budget" value={`$${profile.priceRange[0]}–$${profile.priceRange[1]}`} />
            <Trait label="Favorite fits" value={profile.fits.join(', ') || 'Flexible'} />
            <Trait label="Colors" value={profile.colors.join(', ') || 'Open'} />
            <Trait label="Shopping for" value={profile.categories.join(', ') || 'Everything'} />
            <Trait label="Occasion" value={profile.eventType} />
          </div>

          <div className="flex flex-wrap gap-3 mt-7">
            <Link to="/shop" className="btn-primary text-xs">
              <ShoppingBag size={14} /> {t('survey.shopProfile')}
            </Link>
            <button type="button" onClick={restart} className="btn-ghost text-xs cursor-pointer">
              <RefreshCw size={14} /> {t('survey.retake')}
            </button>
          </div>
        </div>

        <section className="mt-14">
          <div className="mb-7">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#9E988E]">
              Curated For You
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#F2EFE9] mt-1">
              {t('survey.recommend')}
            </h2>
            <p className="text-sm text-[#9E988E] mt-1">{t('home.recommendedSub')}</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
            {recos.map(({ product, reasons }, i) => (
              <ProductCard
                key={product.id}
                product={product}
                index={i}
                reason={reasons[0]}
                onQuickView={setQuick}
              />
            ))}
          </div>
        </section>

        <QuickView product={quick} onClose={() => setQuick(null)} />
      </div>
    )
  }

  // ---------- Intro ----------
  if (!started) {
    return (
      <div className="container-max section-pad">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0b0b0f] p-8 sm:p-14 max-w-2xl mx-auto text-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(65% 70% at 50% 0%, rgba(198,168,124,0.09), transparent 70%)',
            }}
          />
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#9E988E]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E03E36]" />
              60-Second Silhouette Match
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#F2EFE9] mt-4">
              {t('survey.title')}{' '}
              <span className="block font-[family-name:var(--font-signature)] italic font-normal text-[#C6A87C] mt-1">
                Tailored to you.
              </span>
            </h1>
            <p className="text-sm sm:text-base text-[#9E988E] mt-4 max-w-md mx-auto leading-relaxed">
              {t('survey.sub')}
            </p>
            <button
              type="button"
              onClick={() => setStarted(true)}
              className="btn-primary mt-8 !px-8 text-xs cursor-pointer"
            >
              {t('survey.start')}
              <ArrowRight size={14} />
            </button>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#9E988E] mt-5">
              {QUESTIONS.length} quick questions · ~60 seconds
            </p>
          </div>
        </div>
      </div>
    )
  }

  // ---------- Quiz ----------
  return (
    <div className="container-max section-pad">
      <div className="max-w-2xl mx-auto rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 sm:p-10">
        {/* Progress */}
        <div className="flex items-center gap-4 mb-8">
          <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
            <motion.div
              className="h-full bg-[#C6A87C] rounded-full"
              animate={{ width: `${((step + 1) / QUESTIONS.length) * 100}%` }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
          <span className="font-mono text-[11px] tracking-[0.16em] text-[#9E988E] tabular-nums shrink-0">
            {String(step + 1).padStart(2, '0')} / {String(QUESTIONS.length).padStart(2, '0')}
          </span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={q.key}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="mb-6">
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#F2EFE9]">
                {q.title}
              </h2>
              {q.sub && <p className="text-[#9E988E] text-sm mt-1.5">{q.sub}</p>}
            </div>

            <div className={`grid gap-3 ${q.options.length > 4 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
              {q.options.map((opt) => {
                const active = current.includes(opt.value)
                return (
                  <button
                    type="button"
                    key={opt.value}
                    onClick={() => choose(opt.value)}
                    className={`relative text-left p-4 rounded-2xl border transition-[transform,border-color,background-color,box-shadow] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer hover:-translate-y-0.5 ${
                      active
                        ? 'border-[#C6A87C]/70 bg-white/[0.08] shadow-[0_12px_28px_rgba(0,0,0,0.45)]'
                        : 'border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.05] hover:shadow-[0_10px_24px_rgba(0,0,0,0.4)]'
                    }`}
                  >
                    {active && (
                      <span className="absolute top-3 right-3 h-5 w-5 rounded-full bg-[#C6A87C] grid place-items-center">
                        <Check size={12} className="text-[#09090B]" strokeWidth={3} />
                      </span>
                    )}
                    <div className="flex items-center gap-2.5 pr-6">
                      {opt.swatch && (
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/25 shrink-0"
                          style={{ backgroundColor: opt.swatch }}
                        />
                      )}
                      <span
                        className={`text-sm font-medium ${
                          active ? 'text-[#F2EFE9]' : 'text-[#C8C2B8]'
                        }`}
                      >
                        {opt.label}
                      </span>
                    </div>
                    {opt.hint && (
                      <div className="text-xs text-[#9E988E] mt-1">{opt.hint}</div>
                    )}
                  </button>
                )
              })}
            </div>

            <div className="flex items-center justify-between mt-8 pt-6 border-t border-white/10">
              <button
                type="button"
                onClick={() => (step === 0 ? setStarted(false) : setStep((s) => s - 1))}
                className="btn-ghost btn-sm text-xs cursor-pointer"
              >
                <ArrowLeft size={14} /> {t('survey.prev')}
              </button>
              <button
                type="button"
                onClick={next}
                disabled={!canNext}
                className="btn-primary text-xs cursor-pointer"
              >
                {step === QUESTIONS.length - 1 ? t('survey.finish') : t('survey.next')}{' '}
                <ArrowRight size={14} />
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

function Trait({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 border-b border-white/10 pb-2.5">
      <span className="text-[#9E988E]">{label}</span>
      <span className="text-[#F2EFE9] text-right capitalize">{value}</span>
    </div>
  )
}
