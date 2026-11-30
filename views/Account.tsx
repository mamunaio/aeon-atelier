'use client'

import { useState, useEffect } from 'react'
import { Link, useNavigate, useRegion } from '../lib/router'
import { motion, AnimatePresence } from 'framer-motion'
import {
  User as UserIcon,
  Package,
  Heart,
  Wand2,
  MapPin,
  SlidersHorizontal,
  Award,
  LogOut,
  Plus,
  Trash2,
  ChevronRight,
  Check,
  Star,
  Gift,
  Clock,
  ShoppingBag,
  Eye,
  ArrowRight,
} from 'lucide-react'
import { useAuth } from '../store/auth'
import { useOrders } from '../store/orders'
import { useWishlist } from '../store/wishlist'
import { useConfig } from '../store/config'
import { useUI } from '../store/ui'
import { useI18n } from '../i18n'
import { useHead } from '../lib/seo'
import { PRODUCT_BY_ID } from '../data/products'
import { getProductDemoPhotos } from '../data/productImages'
import { COUNTRIES } from '../data/countries'
import { ObsidianSelect } from '../components/ui/ObsidianSelect'
import { formatMoney, initials } from '../lib/format'
import type { Product } from '../types'

type TabKey = 'profile' | 'orders' | 'designs' | 'wishlist' | 'addresses' | 'style' | 'rewards'

const TIERS = ['Explorer', 'Insider', 'Icon'] as const
const TIER_THRESHOLD: Record<string, number> = { Explorer: 0, Insider: 500, Icon: 1500 }

export default function Account() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const { user, designs, signOut, removeDesign } = useAuth()
  const [tab, setTab] = useState<TabKey>('profile')

  useEffect(() => {
    if (!user) navigate('/account/signin', { replace: true })
  }, [user, navigate])

  useHead({ title: `${t('account.title')} — TaioMei`, description: 'Your TaioMei account.', path: '/account' })

  if (!user) return null

  const tabs: { key: TabKey; label: string; icon: typeof UserIcon }[] = [
    { key: 'profile', label: t('account.profile'), icon: UserIcon },
    { key: 'orders', label: t('account.orders'), icon: Package },
    { key: 'designs', label: t('account.designs'), icon: Wand2 },
    { key: 'wishlist', label: t('account.wishlist'), icon: Heart },
    { key: 'addresses', label: t('account.addresses'), icon: MapPin },
    { key: 'style', label: t('account.styleProfile'), icon: SlidersHorizontal },
    { key: 'rewards', label: t('account.rewards'), icon: Award },
  ]

  return (
    <div className="container-max section-pad">
      {/* Header */}
      <div className="rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 sm:p-8 mb-7 relative overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(55% 85% at 92% 0%, rgba(198,168,124,0.09), transparent 65%)',
          }}
        />
        <div className="relative z-10 flex items-center gap-4 sm:gap-5 flex-wrap">
          <div className="h-16 w-16 rounded-2xl border border-[#C6A87C]/40 bg-[#C6A87C]/15 grid place-items-center text-xl font-display font-medium text-[#C6A87C] shrink-0">
            {initials(user.name)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6A87C]">
              {t('account.welcome')}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#F2EFE9] mt-0.5 truncate">
              {user.name}
            </h1>
            <div className="flex items-center gap-3.5 mt-1.5 text-xs text-[#9E988E] flex-wrap">
              <span className="flex items-center gap-1 text-[#C6A87C]">
                <Award size={13} /> {user.tier}
              </span>
              <span className="flex items-center gap-1 text-[#F2EFE9]">
                <Star size={13} className="text-[#C6A87C]" /> {user.rewardPoints} {t('account.points')}
              </span>
              {user.phone && <span>{user.phone}</span>}
              {user.email && <span className="truncate">{user.email}</span>}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              signOut()
              navigate('/')
            }}
            className="btn-ghost btn-sm text-xs text-[#9E988E] hover:text-[#E03E36] cursor-pointer"
          >
            <LogOut size={14} /> {t('action.signOut')}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[240px_1fr] gap-7 items-start">
        {/* Sidebar Tabs */}
        <nav className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar lg:sticky lg:top-24 -mx-1 px-1">
          {tabs.map((tb) => {
            const active = tab === tb.key
            return (
              <button
                type="button"
                key={tb.key}
                onClick={() => setTab(tb.key)}
                className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-white/[0.08] text-[#F2EFE9] border border-[#C6A87C]/50'
                    : 'text-[#9E988E] hover:bg-white/[0.04] hover:text-[#F2EFE9] border border-transparent'
                }`}
              >
                <tb.icon size={15} className={active ? 'text-[#C6A87C]' : 'text-[#9E988E]'} />
                {tb.label}
              </button>
            )
          })}
        </nav>

        {/* Tab Content */}
        <div className="min-h-[300px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {tab === 'profile' && <ProfileTab />}
              {tab === 'orders' && <OrdersTab />}
              {tab === 'designs' && <DesignsTab designs={designs} onRemove={removeDesign} />}
              {tab === 'wishlist' && <WishlistTab />}
              {tab === 'addresses' && <AddressesTab />}
              {tab === 'style' && <StyleTab />}
              {tab === 'rewards' && <RewardsTab />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

function ProfileTab() {
  const { t } = useI18n()
  const { user } = useAuth()
  const { recentlyViewed } = useUI()
  if (!user) return null
  const recent = recentlyViewed.map((id) => PRODUCT_BY_ID[id]).filter(Boolean).slice(0, 6) as Product[]

  return (
    <div className="space-y-5">
      <Panel title={t('account.profile')}>
        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <Info label={t('checkout.name')} value={user.name} />
          <Info label={t('checkout.phone')} value={user.phone || '—'} />
          <Info label={t('checkout.email')} value={user.email || '—'} />
          <Info
            label={t('account.memberSince')}
            value={new Date(user.createdAt).toLocaleDateString('en-US', {
              month: 'long',
              year: 'numeric',
            })}
          />
          <Info label={t('account.tier')} value={user.tier} />
          <Info label={t('account.points')} value={`${user.rewardPoints}`} />
        </div>
      </Panel>

      {recent.length > 0 && (
        <Panel title={t('account.recent')} icon={Eye}>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
            {recent.map((p) => (
              <Link
                key={p.id}
                to={`/product/${p.slug}`}
                className="group rounded-xl border border-white/10 bg-[#121216] p-2 hover:border-[#C6A87C]/45 transition"
              >
                <div className="aspect-[4/5] rounded-lg overflow-hidden bg-[#0b0b0f]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getProductDemoPhotos(p.kind, 0)[0]}
                    alt={p.name}
                    className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                  />
                </div>
                <div className="text-[11px] text-[#9E988E] group-hover:text-[#F2EFE9] truncate mt-1.5">
                  {p.name}
                </div>
              </Link>
            ))}
          </div>
        </Panel>
      )}
    </div>
  )
}

function OrdersTab() {
  const { t } = useI18n()
  const { orders } = useOrders()
  if (orders.length === 0) return <Empty icon={Package} title={t('account.noOrders')} cta />
  return (
    <div className="space-y-3.5">
      {orders.map((o) => (
        <div
          key={o.id}
          className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-5 hover:border-white/20 transition-colors"
        >
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <div className="font-display text-base font-medium text-[#C6A87C]">{o.id}</div>
              <div className="text-xs text-[#9E988E] flex items-center gap-1 mt-0.5">
                <Clock size={11} />
                {new Date(o.placedAt).toLocaleDateString('en-US', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </div>
            </div>
            <span
              className={`rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-wider ${
                o.status === 'delivered'
                  ? 'text-emerald-400 border-emerald-500/35 bg-emerald-500/10'
                  : o.status === 'cancelled'
                  ? 'text-[#E03E36] border-[#E03E36]/35 bg-[#E03E36]/10'
                  : 'text-[#C6A87C] border-[#C6A87C]/35 bg-[#C6A87C]/10'
              }`}
            >
              {t(`status.${o.status}`)}
            </span>
          </div>
          <div className="flex items-center gap-2.5 mt-4">
            {o.items.slice(0, 4).map((item) => (
              <div
                key={item.id}
                className="h-12 w-10 rounded-lg border border-white/10 bg-[#141418] overflow-hidden shrink-0"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.previewImage || getProductDemoPhotos(item.kind, 0)[0]}
                  alt={item.name}
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
            {o.items.length > 4 && (
              <span className="text-xs text-[#9E988E]">+{o.items.length - 4}</span>
            )}
            <div className="ml-auto text-right">
              <div className="font-display text-sm font-medium text-[#F2EFE9]">
                {formatMoney(o.total)}
              </div>
              <Link
                to={`/track/${o.id}`}
                className="text-xs text-[#C6A87C] hover:text-[#F2EFE9] inline-flex items-center gap-0.5 mt-0.5 transition"
              >
                {t('action.trackOrder')} <ChevronRight size={12} />
              </Link>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function DesignsTab({
  designs,
  onRemove,
}: {
  designs: ReturnType<typeof useAuth.getState>['designs']
  onRemove: (id: string) => void
}) {
  const { t } = useI18n()
  if (designs.length === 0)
    return <Empty icon={Wand2} title={t('account.noDesigns')} ctaLabel={t('nav.customize')} ctaTo="/customize" />
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {designs.map((d) => {
        const product = PRODUCT_BY_ID[d.productId]
        return (
          <div
            key={d.id}
            className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-4 hover:border-[#C6A87C]/40 transition"
          >
            <div className="relative aspect-square rounded-xl border border-white/10 bg-[#141418] overflow-hidden mb-3">
              {product && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={getProductDemoPhotos(product.kind, 0)[0]}
                  alt={d.name}
                  className="h-full w-full object-cover"
                />
              )}
              <span className="absolute top-2 right-2 h-6 w-6 grid place-items-center rounded-full bg-[#E03E36] text-white">
                <Wand2 size={11} />
              </span>
            </div>
            <div className="font-display text-sm font-medium text-[#F2EFE9] truncate">{d.name}</div>
            <div className="text-xs text-[#9E988E] mt-0.5">
              {d.elements.length} elements · {d.colorName}
            </div>
            <div className="flex gap-2 mt-3.5">
              {product && (
                <Link to={`/customize?product=${product.slug}`} className="btn-primary btn-sm flex-1 text-xs">
                  Edit
                </Link>
              )}
              <button
                type="button"
                onClick={() => onRemove(d.id)}
                className="btn-ghost btn-sm px-3 text-[#9E988E] hover:text-[#E03E36] cursor-pointer"
                aria-label="Delete design"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function WishlistTab() {
  const { t } = useI18n()
  const { ids } = useWishlist()
  const products = ids.map((id) => PRODUCT_BY_ID[id]).filter(Boolean).slice(0, 8) as Product[]
  if (products.length === 0)
    return <Empty icon={Heart} title={t('wishlist.empty')} ctaLabel={t('action.shopNow')} ctaTo="/shop" />
  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {products.map((p) => (
          <Link
            key={p.id}
            to={`/product/${p.slug}`}
            className="group rounded-2xl border border-white/10 bg-[#0b0b0f] p-3 hover:border-[#C6A87C]/45 hover:-translate-y-0.5 transition-[transform,border-color] duration-200"
          >
            <div className="aspect-[4/5] rounded-xl overflow-hidden bg-[#141418]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getProductDemoPhotos(p.kind, 0)[0]}
                alt={p.name}
                className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
              />
            </div>
            <div className="text-xs font-medium text-[#F2EFE9] truncate mt-2.5">{p.name}</div>
            <div className="font-display text-xs text-[#C6A87C] mt-0.5">{formatMoney(p.price)}</div>
          </Link>
        ))}
      </div>
      <Link to="/wishlist" className="btn-ghost btn-sm mt-5 text-xs">
        <Heart size={13} /> {t('account.wishlist')} <ChevronRight size={13} />
      </Link>
    </>
  )
}

function AddressesTab() {
  const { t } = useI18n()
  const { config: regionConfig } = useRegion()
  const { user, addAddress, removeAddress } = useAuth()
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({
    label: 'Home',
    line: '',
    city: '',
    postal: '',
    country: regionConfig.country,
  })
  if (!user) return null

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    addAddress({ ...form, isDefault: user.addresses.length === 0 })
    setForm({ label: 'Home', line: '', city: '', postal: '', country: regionConfig.country })
    setAdding(false)
  }

  return (
    <div className="space-y-4">
      {user.addresses.length === 0 && !adding && <Empty icon={MapPin} title="No saved addresses" />}
      <div className="grid sm:grid-cols-2 gap-3.5">
        {user.addresses.map((a) => (
          <div key={a.id} className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-4">
            <div className="flex items-center justify-between">
              <span className="font-display text-sm font-medium text-[#F2EFE9] flex items-center gap-2">
                {a.label}
                {a.isDefault && (
                  <span className="rounded-full border border-[#C6A87C]/40 bg-[#C6A87C]/10 px-2 py-0.5 font-mono text-[10px] text-[#C6A87C]">
                    Default
                  </span>
                )}
              </span>
              <button
                type="button"
                onClick={() => removeAddress(a.id)}
                className="text-[#9E988E] hover:text-[#E03E36] transition cursor-pointer"
                aria-label="Remove address"
              >
                <Trash2 size={14} />
              </button>
            </div>
            <p className="text-xs text-[#9E988E] mt-1.5">{a.line}</p>
            <p className="text-xs text-[#9E988E]">
              {a.city} {a.postal}, {a.country}
            </p>
          </div>
        ))}
      </div>

      {adding ? (
        <form onSubmit={save} className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-5 space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Label</label>
              <input
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">{t('checkout.city')}</label>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="input"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label">{t('checkout.address')}</label>
              <input
                value={form.line}
                onChange={(e) => setForm({ ...form, line: e.target.value })}
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">{t('checkout.postal')}</label>
              <input
                value={form.postal}
                onChange={(e) => setForm({ ...form, postal: e.target.value })}
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">{t('checkout.country')}</label>
              <ObsidianSelect
                value={form.country}
                onChange={(v) => setForm({ ...form, country: v })}
                options={COUNTRIES}
                searchable
                searchPlaceholder="Search country..."
              />
            </div>
          </div>
          <div className="flex gap-2.5">
            <button type="submit" className="btn-primary btn-sm text-xs cursor-pointer">
              <Check size={13} /> {t('action.save')}
            </button>
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="btn-ghost btn-sm text-xs cursor-pointer"
            >
              {t('action.close')}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="btn-ghost btn-sm text-xs cursor-pointer"
        >
          <Plus size={14} /> Add address
        </button>
      )}
    </div>
  )
}

function StyleTab() {
  const { t } = useI18n()
  const { user } = useAuth()
  if (!user?.styleProfile) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-8 sm:p-10 text-center">
        <div className="h-14 w-14 rounded-full border border-white/10 bg-white/[0.03] grid place-items-center mx-auto mb-4">
          <SlidersHorizontal size={22} className="text-[#C6A87C]" />
        </div>
        <h3 className="font-display text-xl font-medium text-[#F2EFE9]">{t('survey.title')}</h3>
        <p className="text-xs sm:text-sm text-[#9E988E] mt-1.5 max-w-sm mx-auto">{t('survey.sub')}</p>
        <Link to="/survey" className="btn-primary mt-6 text-xs">
          {t('survey.start')} <ArrowRight size={14} />
        </Link>
      </div>
    )
  }
  const p = user.styleProfile
  return (
    <Panel title={t('survey.profileTitle')} icon={SlidersHorizontal}>
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10 mb-5 flex-wrap">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6A87C]">
            Style Signature
          </div>
          <div className="font-display text-xl font-medium text-[#F2EFE9] mt-0.5">
            {p.vibe}{' '}
            <span className="font-[family-name:var(--font-signature)] italic font-normal text-[#C6A87C]">
              · {p.boldness}
            </span>
          </div>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
        <Info label="Dress style" value={p.formality} />
        <Info label="Budget" value={`$${p.priceRange[0]}–$${p.priceRange[1]}`} />
        <Info label="Fits" value={p.fits.join(', ') || 'Flexible'} />
        <Info label="Colors" value={p.colors.join(', ') || 'Open'} />
      </div>
      <div className="flex flex-wrap gap-2.5 mt-6">
        <Link to="/shop" className="btn-primary btn-sm text-xs">
          <ShoppingBag size={13} /> {t('survey.shopProfile')}
        </Link>
        <Link to="/survey" className="btn-ghost btn-sm text-xs">
          {t('survey.retake')}
        </Link>
      </div>
    </Panel>
  )
}

function RewardsTab() {
  const { t } = useI18n()
  const { user } = useAuth()
  const { coupons } = useConfig()
  if (!user) return null
  const tierIdx = TIERS.indexOf(user.tier)
  const nextTier = TIERS[tierIdx + 1]
  const nextThreshold = nextTier ? TIER_THRESHOLD[nextTier] : TIER_THRESHOLD.Icon
  const progress = Math.min(100, (user.rewardPoints / nextThreshold) * 100)

  return (
    <div className="space-y-5">
      <Panel title={t('account.rewards')} icon={Award}>
        <div className="flex items-end justify-between mb-3">
          <div>
            <div className="font-display text-4xl font-medium text-[#C6A87C]">
              {user.rewardPoints}
            </div>
            <div className="text-xs text-[#9E988E]">{t('account.points')}</div>
          </div>
          <div className="text-right text-sm">
            <div className="text-[#C6A87C] flex items-center gap-1 justify-end font-medium">
              <Award size={15} /> {user.tier}
            </div>
            {nextTier && (
              <div className="text-xs text-[#9E988E] mt-0.5">
                {nextThreshold - user.rewardPoints} pts to {nextTier}
              </div>
            )}
          </div>
        </div>
        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-[#C6A87C] rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex justify-between font-mono text-[10px] uppercase tracking-wider text-[#9E988E] mt-2">
          {TIERS.map((tier) => (
            <span key={tier} className={user.tier === tier ? 'text-[#C6A87C]' : ''}>
              {tier}
            </span>
          ))}
        </div>
      </Panel>

      <Panel title={t('account.coupons')} icon={Gift}>
        <div className="grid sm:grid-cols-2 gap-3">
          {coupons
            .filter((c) => c.active)
            .map((c) => (
              <div
                key={c.code}
                className="relative rounded-xl border border-dashed border-white/20 bg-white/[0.02] p-4 overflow-hidden"
              >
                <div className="font-mono text-sm font-semibold text-[#C6A87C] tracking-wider">
                  {c.code}
                </div>
                <div className="text-xs text-[#9E988E] mt-0.5">{c.label}</div>
              </div>
            ))}
        </div>
      </Panel>
    </div>
  )
}

function Panel({
  title,
  icon: Icon,
  children,
}: {
  title: string
  icon?: typeof UserIcon
  children: React.ReactNode
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-5 sm:p-6">
      <h2 className="font-display text-base sm:text-lg font-medium text-[#F2EFE9] mb-4 flex items-center gap-2">
        {Icon && <Icon size={16} className="text-[#C6A87C]" />} {title}
      </h2>
      {children}
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between sm:block border-b sm:border-0 border-white/10 pb-2 sm:pb-0">
      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9E988E]">
        {label}
      </span>
      <div className="text-sm text-[#F2EFE9] sm:mt-0.5">{value}</div>
    </div>
  )
}

function Empty({
  icon: Icon,
  title,
  cta,
  ctaLabel,
  ctaTo,
}: {
  icon: typeof Package
  title: string
  cta?: boolean
  ctaLabel?: string
  ctaTo?: string
}) {
  const { t } = useI18n()
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0b0b0f] py-16 px-6 text-center">
      <div className="h-14 w-14 rounded-full border border-white/10 bg-white/[0.03] grid place-items-center mx-auto mb-4">
        <Icon size={24} className="text-[#9E988E]" />
      </div>
      <p className="text-sm text-[#9E988E]">{title}</p>
      {(cta || ctaTo) && (
        <Link to={ctaTo ?? '/shop'} className="btn-primary btn-sm mt-5 text-xs">
          {ctaLabel ?? t('action.shopNow')}
        </Link>
      )}
    </div>
  )
}
