'use client'

import { Link } from '../lib/router'
import { motion } from 'framer-motion'
import { ArrowRight, Search } from 'lucide-react'
import { useI18n } from '../i18n'
import { useHead } from '../lib/seo'
import { useUI } from '../store/ui'

export default function NotFound() {
  const { t } = useI18n()
  const { setSearchOpen } = useUI()

  useHead({
    title: '404 — Page Not Found | TaioMei Atelier',
    description: 'The requested page could not be found in the TaioMei archive.',
    path: '/404',
  })

  return (
    <div className="container-max section-pad">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0b0b0f] p-8 sm:p-16 max-w-3xl mx-auto text-center shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(65% 70% at 50% 0%, rgba(198,168,124,0.09), transparent 72%)',
          }}
        />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#9E988E]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E03E36]" />
            Error 404 · Archive Entry Missing
          </div>

          <div className="mt-4 font-display text-7xl sm:text-9xl font-medium tracking-tighter leading-none text-[#F2EFE9]/15 select-none">
            404
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight text-[#F2EFE9] -mt-4 sm:-mt-6">
            This piece isn&apos;t{' '}
            <span className="block font-[family-name:var(--font-signature)] italic font-normal text-[#C6A87C] mt-1">
              in the archive.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-[#9E988E] mt-4 max-w-md mx-auto leading-relaxed">
            The link may be outdated or the edition has moved. Return to the flagship or search the
            collection.
          </p>

          <div className="mt-8 flex flex-wrap gap-3 justify-center">
            <Link to="/" className="btn-primary text-xs">
              {t('nav.home')}
              <ArrowRight size={14} />
            </Link>
            <Link to="/collections" className="btn-ghost text-xs">
              {t('nav.collections')}
            </Link>
            <Link to="/shop" className="btn-ghost text-xs">
              {t('nav.shop')}
            </Link>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="btn-ghost text-xs cursor-pointer"
            >
              <Search size={14} />
              {t('action.search')}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
