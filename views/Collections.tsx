'use client'

import { useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link, useSearchParams } from '../lib/router'
import { useHead } from '../lib/seo'
import { COLLECTIONS } from '../data/categories'
import { productsIn } from '../data/products'
import { ProductCard } from '../components/ProductCard'
import { QuickView } from '../components/QuickView'
import { Reveal } from '../components/ui/Reveal'
import type { Product } from '../types'

const SIGNATURE_CAPSULES = [
  {
    id: '01',
    title: 'Karasu Overcoat',
    subtitle: 'Obsidian technical wool · Crimson silk lining',
    tag: 'Signature Outerwear',
    image: '/campaign/look-obsidian.jpg',
    to: '/shop?collection=premium',
  },
  {
    id: '02',
    title: 'Kurogane Trench',
    subtitle: '540gsm Biella virgin wool · Travertine gallery',
    tag: 'Seasonal Drop',
    image: '/campaign/hero-editorial.jpg',
    to: '/shop?collection=new',
  },
  {
    id: '03',
    title: 'Sabi Cashmere',
    subtitle: '7-gauge Mongolian knitwear in alabaster bone',
    tag: 'Community Favorite',
    image: '/campaign/look-cashmere.jpg',
    to: '/shop?collection=best',
  },
  {
    id: '04',
    title: 'Kanso Archive',
    subtitle: 'Bridle leather & Goodyear-welted footwear',
    tag: 'Archive Objects',
    image: '/campaign/look-object.jpg',
    to: '/shop?collection=trending',
  },
]

export default function Collections() {
  useHead({
    title: 'Curated Collections — TaioMei Atelier',
    description:
      'Explore TaioMei seasonal capsules, premium essentials, bespoke event editions, and limited drops.',
  })

  const [params, setParams] = useSearchParams()
  const initialId = params.get('collection') || COLLECTIONS[0].id
  const [selectedId, setSelectedId] = useState(() =>
    COLLECTIONS.some((c) => c.id === initialId) ? initialId : COLLECTIONS[0].id
  )
  const [quick, setQuick] = useState<Product | null>(null)

  const collectionsWithCounts = useMemo(
    () =>
      COLLECTIONS.map((col) => ({
        ...col,
        items: productsIn(col.id),
      })),
    []
  )

  const activeCollection =
    collectionsWithCounts.find((c) => c.id === selectedId) ?? collectionsWithCounts[0]

  const selectCollection = (id: string) => {
    setSelectedId(id)
    setParams({ collection: id })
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
              'radial-gradient(60% 70% at 70% 25%, rgba(198,168,124,0.09), transparent 72%)',
          }}
        />
        <div className="container-max section-pad py-12 sm:py-16 relative z-10">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#9E988E]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E03E36]" />
                FW26 Archive · Curated Editions
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight leading-[0.98] text-[#F2EFE9]">
                Curated{' '}
                <span className="block font-[family-name:var(--font-signature)] italic font-normal text-[#C6A87C] mt-1">
                  Collections.
                </span>
              </h1>

              <p className="text-sm sm:text-base text-[#9E988E] max-w-lg leading-relaxed">
                Twelve distinct edits crafted across technical outerwear, heavyweight jersey,
                tailored essentials, and bespoke commissions. Select any capsule below to preview
                pieces live.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 rounded-full bg-[#F2EFE9] px-6 py-3 text-xs font-semibold text-[#09090B] transition-[background-color,color,transform,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[#E03E36] hover:text-white hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(224,62,54,0.28)] active:scale-[0.98]"
                >
                  Shop All Pieces
                  <ArrowRight size={14} />
                </Link>
                <Link
                  to="/lookbook"
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-3 text-xs font-medium text-[#F2EFE9] transition-[background-color,border-color,transform,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-white/35 hover:bg-white/10 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(0,0,0,0.45)] active:scale-[0.98]"
                >
                  Runway Lookbook
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-2 gap-4">
              <Link
                to="/shop?collection=new"
                className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-white/10 bg-[#121216]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/campaign/hero-editorial.jpg"
                  alt="Seasonal Editorial Capsule"
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6A87C]">
                    Seasonal Edit
                  </span>
                  <p className="font-display text-base sm:text-lg font-medium text-[#F2EFE9] mt-0.5">
                    New Arrivals
                  </p>
                </div>
              </Link>

              <Link
                to="/shop?collection=premium"
                className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-white/10 bg-[#121216] mt-6"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/campaign/look-obsidian.jpg"
                  alt="Obsidian Atelier Capsule"
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6A87C]">
                    Atelier Craft
                  </span>
                  <p className="font-display text-base sm:text-lg font-medium text-[#F2EFE9] mt-0.5">
                    Premium Line
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ===== SIGNATURE CAPSULES ===== */}
      <section className="section-pad">
        <div className="container-max">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#9E988E]">
                FW26 Runway Capsules
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#F2EFE9] mt-1">
                Featured Editions
              </h2>
            </div>
            <Link
              to="/lookbook"
              className="inline-flex items-center gap-2.5 self-start sm:self-auto rounded-full bg-[#0E0E12] border border-white/15 hover:border-white/35 hover:bg-white/[0.06] pl-4 pr-2 py-1.5 text-xs font-medium tracking-wide text-[#F2EFE9] shrink-0 group active:scale-[0.97] transition-[background-color,border-color,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
            >
              <span>View Runway Film &amp; Looks</span>
              <span className="h-6 w-6 rounded-full bg-white/10 group-hover:bg-[#E03E36] grid place-items-center transition-colors duration-200">
                <ArrowRight
                  size={12}
                  className="text-[#F2EFE9] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5"
                />
              </span>
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {SIGNATURE_CAPSULES.map((cap, idx) => (
              <Reveal key={cap.id} delay={idx * 0.05}>
                <Link
                  to={cap.to}
                  className="group relative flex flex-col justify-end aspect-[3/4] overflow-hidden rounded-2xl border border-white/10 bg-[#121216] p-5 transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:border-[#C6A87C]/45 hover:shadow-[0_20px_48px_rgba(0,0,0,0.72)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cap.image}
                    alt={cap.title}
                    className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                  <div className="relative z-10 space-y-1.5">
                    <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-[#C6A87C]">
                      <span>Chapter {cap.id}</span>
                      <span>{cap.tag}</span>
                    </div>
                    <h3 className="font-display text-xl font-medium text-[#F2EFE9]">
                      {cap.title}
                    </h3>
                    <p className="text-xs text-[#C8C2B8] line-clamp-2">{cap.subtitle}</p>
                    <div className="pt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#F2EFE9] group-hover:text-[#E03E36] transition">
                      Explore Capsule <ArrowRight size={13} />
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ===== INTERACTIVE COLLECTION DIRECTORY & LIVE PREVIEW ===== */}
      <section className="section-pad pt-0">
        <div className="container-max">
          <div className="rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 sm:p-8 lg:p-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-white/10">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#9E988E]">
                  Complete Archive Index
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#F2EFE9] mt-1">
                  Browse by Collection
                </h2>
              </div>
              <Link
                to={`/shop?collection=${activeCollection.id}`}
                className="inline-flex items-center gap-2.5 self-start lg:self-auto rounded-full bg-[#0E0E12] border border-white/15 hover:border-white/35 hover:bg-white/[0.06] pl-4 pr-2 py-1.5 text-xs font-medium tracking-wide text-[#F2EFE9] shrink-0 group active:scale-[0.97] transition-[background-color,border-color,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
              >
                <span>Open {activeCollection.name} in Shop</span>
                <span className="h-6 w-6 rounded-full bg-white/10 group-hover:bg-[#E03E36] grid place-items-center transition-colors duration-200">
                  <ArrowRight
                    size={12}
                    className="text-[#F2EFE9] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5"
                  />
                </span>
              </Link>
            </div>

            {/* Collection selector grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 py-6">
              {collectionsWithCounts.map((col) => {
                const isActive = col.id === activeCollection.id
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => selectCollection(col.id)}
                    className={`text-left rounded-2xl border p-4 transition-[transform,border-color,background-color,box-shadow] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer hover:-translate-y-0.5 ${
                      isActive
                        ? 'border-[#C6A87C]/60 bg-white/[0.07] shadow-[0_12px_30px_rgba(0,0,0,0.45)]'
                        : 'border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.05] hover:shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-display text-sm font-medium text-[#F2EFE9]">
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: col.accent }}
                        />
                        {col.name}
                      </span>
                      <span className="font-mono text-[11px] text-[#9E988E]">
                        {col.items.length}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-[#9E988E] line-clamp-1">{col.blurb}</p>
                  </button>
                )
              })}
            </div>

            {/* Active Collection Live Preview */}
            <div className="pt-4 border-t border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div>
                  <h3 className="font-display text-xl font-medium text-[#F2EFE9]">
                    {activeCollection.name}
                  </h3>
                  <p className="text-xs text-[#9E988E] mt-0.5">
                    {activeCollection.blurb} · Showing{' '}
                    {Math.min(activeCollection.items.length, 8)} of {activeCollection.items.length}{' '}
                    pieces
                  </p>
                </div>
                <Link
                  to={`/shop?collection=${activeCollection.id}`}
                  className="inline-flex items-center gap-2.5 rounded-full bg-[#0E0E12] border border-white/15 hover:border-white/35 hover:bg-white/[0.06] pl-4 pr-2 py-1.5 text-xs font-medium tracking-wide text-[#F2EFE9] shrink-0 group active:scale-[0.97] transition-[background-color,border-color,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
                >
                  <span>View all {activeCollection.items.length} pieces</span>
                  <span className="h-6 w-6 rounded-full bg-white/10 group-hover:bg-[#E03E36] grid place-items-center transition-colors duration-200">
                    <ArrowRight
                      size={12}
                      className="text-[#F2EFE9] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5"
                    />
                  </span>
                </Link>
              </div>

              {activeCollection.items.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                  {activeCollection.items.slice(0, 8).map((p, i) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      index={i}
                      onQuickView={setQuick}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-10 text-center">
                  <p className="text-sm text-[#9E988E]">
                    New pieces for this capsule are arriving soon.
                  </p>
                  <Link
                    to="/shop"
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#F2EFE9] px-5 py-2 text-xs font-semibold text-[#09090B]"
                  >
                    Browse Full Catalog
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <QuickView product={quick} onClose={() => setQuick(null)} />
    </div>
  )
}
