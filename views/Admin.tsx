'use client'

import { useState, useMemo, useEffect } from 'react'
import { Link } from '../lib/router'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Package, ShoppingCart, Users, Megaphone, Settings as SettingsIcon, Globe,
  Plus, Trash2, Search, ArrowLeft, Check, X, TrendingUp, TrendingDown, ShoppingBag, Percent,
  Save, RotateCcw, CreditCard, Wallet, Banknote, Store, Sparkles, ChevronRight, Tag, Eye, Database, Mail, Lock, LogOut,
  Printer, Download, AlertTriangle, Wand2, History, Upload, Pencil, Shield,
} from 'lucide-react'
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts'
import { useConfig } from '../store/config'
import { useOrders } from '../store/orders'
import { useI18n, LOCALES } from '../i18n'
import { useUI } from '../store/ui'
import { useHead } from '../lib/seo'
import { PRODUCTS, bestSellers } from '../data/products'
import { getProductDemoPhotos } from '../data/productImages'
import { OverviewTab } from '../features/admin/OverviewTab'
import { PrintQueueTab } from '../features/admin/PrintQueueTab'
import { GeoCampaignsTab, AuditLogTab, type AuditEntry } from '../features/admin/RegionsAuditTabs'
import { EmailTab } from '../features/admin/EmailTab'
import { TeamTab } from '../features/admin/TeamTab'
import {
  getDefaultTabForRole,
  hasPermission,
  ROLE_META,
  type AdminPermission,
  type AdminSession,
} from '../lib/rbac'
import { exportOrdersCsv, printDdpInvoice } from '../features/admin/exportUtils'
import { ProductDrawer, type AdminProduct } from '../features/admin/ProductDrawer'
import { ObsidianSelect } from '../components/ui/ObsidianSelect'
import { CATEGORIES } from '../data/categories'
import { formatMoney } from '../lib/format'
import type { Product, OrderStatus, Coupon, PaymentMethodConfig, BusinessConfig, StockStatus } from '../types'

// ============================================================
// TaioMei Admin Console — self-contained layout (site chrome is
// hidden on /admin). Every business rule shown here is read
// from / written to the config store — nothing is hard-coded
// downstream. Analytics blend live order data with a stable
// deterministic baseline so the dashboard is never empty.
// ============================================================

type ViewKey =
  | 'dashboard'
  | 'products'
  | 'orders'
  | 'printQueue'
  | 'inquiries'
  | 'customers'
  | 'geo'
  | 'marketing'
  | 'email'
  | 'audit'
  | 'team'
  | 'settings'
  | 'languages'

const CAT_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]))

// deterministic RNG so charts are stable across reloads (no flicker)
function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const CHART = {
  grid: 'rgba(255,255,255,0.06)',
  tick: { fill: '#64748b', fontSize: 11 },
  axisLine: { stroke: 'rgba(255,255,255,0.08)' },
  tooltip: { background: 'rgba(13,13,20,0.94)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12, color: '#e2e8f0', fontSize: 12, boxShadow: '0 8px 30px rgba(0,0,0,0.4)' } as React.CSSProperties,
}
const PIE_COLORS = ['#7b4dff', '#12d3e0', '#d4af37', '#ff5da2', '#3f9e5e', '#f59e0b']

export default function Admin() {
  const { t } = useI18n()
  const [view, setView] = useState<ViewKey>('dashboard')
  const [dbOnline, setDbOnline] = useState<boolean | null>(null)
  const [authed, setAuthed] = useState<boolean | null>(null)
  const [session, setSession] = useState<AdminSession | null>(null)
  const [staffEmail, setStaffEmail] = useState('')
  const [passcode, setPasscode] = useState('')
  const [authError, setAuthError] = useState('')
  const [inquiryCount, setInquiryCount] = useState(0)
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([])
  const [createToken, setCreateToken] = useState(0)
  const syncFromServer = useOrders((s) => s.syncFromServer)
  const ordersCount = useOrders((s) => s.orders.length)

  const logAction = (action: string, actorOverride?: AdminSession | null) => {
    const active = actorOverride ?? session
    const actorLabel = active
      ? `${active.name} (${ROLE_META[active.role].label})`
      : 'Studio Admin'
    const entry: AuditEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      action,
      at: new Date().toISOString(),
      actor: actorLabel,
    }
    setAuditLogs((prev) => [entry, ...prev].slice(0, 100))
    fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    }).catch(() => {})
  }

  useEffect(() => {
    fetch('/api/admin/auth')
      .then((r) => r.json())
      .then((d: { authed?: boolean; session?: AdminSession | null }) => {
        setAuthed(Boolean(d.authed))
        setSession(d.session ?? null)
      })
      .catch(() => {
        setAuthed(false)
        setSession(null)
      })
  }, [])

  useEffect(() => {
    if (!authed || !session) return
    if (hasPermission(session.role, 'orders:view')) {
      syncFromServer()
    }
    fetch('/api/health')
      .then((r) => r.json())
      .then((d: { ok?: boolean }) => setDbOnline(Boolean(d.ok)))
      .catch(() => setDbOnline(false))
    if (hasPermission(session.role, 'inquiries:view')) {
      fetch('/api/contact')
        .then((r) => r.json())
        .then((d: { ok?: boolean; inquiries?: unknown[] }) => {
          if (d.ok && Array.isArray(d.inquiries)) setInquiryCount(d.inquiries.length)
        })
        .catch(() => {})
    }
    if (hasPermission(session.role, 'audit:view')) {
      fetch('/api/audit', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d: { ok?: boolean; logs?: AuditEntry[] }) => {
          if (d.ok && Array.isArray(d.logs)) setAuditLogs(d.logs)
        })
        .catch(() => {})
    }
  }, [authed, session, syncFromServer])

  const submitAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthError('')
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: staffEmail.trim() || undefined,
          passcode,
        }),
      })
      const data = (await res.json()) as {
        ok?: boolean
        session?: AdminSession | null
        error?: string
      }
      if (data.ok && data.session) {
        setSession(data.session)
        setAuthed(true)
        setPasscode('')
        setView(getDefaultTabForRole(data.session.role))
        logAction('Unlocked Executive Console', data.session)
      } else {
        setAuthError(data.error || 'Invalid credentials')
      }
    } catch {
      setAuthError('Could not verify credentials')
    }
  }

  const logoutAdmin = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' }).catch(() => {})
    setAuthed(false)
    setSession(null)
  }
  useHead({ title: `${t('admin.title')} — TaioMei`, description: 'TaioMei business console', path: '/admin' })

  const allNavGroups: {
    group: string
    items: {
      key: ViewKey
      label: string
      icon: typeof LayoutDashboard
      permission: AdminPermission
      badge?: number
    }[]
  }[] = [
    {
      group: 'Core',
      items: [
        { key: 'dashboard', label: t('admin.dashboard'), icon: LayoutDashboard, permission: 'dashboard:view' },
        { key: 'orders', label: t('admin.orders'), icon: ShoppingCart, permission: 'orders:view', badge: ordersCount || undefined },
        { key: 'printQueue', label: '3D Print Queue', icon: Wand2, permission: 'printQueue:view' },
        { key: 'products', label: t('admin.products'), icon: Package, permission: 'products:view' },
      ],
    },
    {
      group: 'Client Care',
      items: [
        { key: 'inquiries', label: 'Inquiries', icon: Mail, permission: 'inquiries:view', badge: inquiryCount || undefined },
        { key: 'customers', label: t('admin.customers'), icon: Users, permission: 'customers:view' },
      ],
    },
    {
      group: 'Growth & System',
      items: [
        { key: 'geo', label: 'Geo Campaigns', icon: Globe, permission: 'geo:manage' },
        { key: 'marketing', label: t('admin.marketing'), icon: Megaphone, permission: 'marketing:manage' },
        { key: 'email', label: 'Email & SMTP', icon: Mail, permission: 'email:manage' },
        { key: 'audit', label: 'Audit Log', icon: History, permission: 'audit:view' },
        { key: 'team', label: 'Team & Roles', icon: Shield, permission: 'team:manage' },
        { key: 'settings', label: t('admin.settings'), icon: SettingsIcon, permission: 'settings:manage' },
        { key: 'languages', label: t('admin.languages'), icon: Globe, permission: 'languages:manage' },
      ],
    },
  ]

  const navGroups = allNavGroups
    .map((g) => ({
      ...g,
      items: g.items.filter((it) => hasPermission(session?.role, it.permission)),
    }))
    .filter((g) => g.items.length > 0)

  const allowedKeys = navGroups.flatMap((g) => g.items.map((i) => i.key))
  useEffect(() => {
    if (session && allowedKeys.length > 0 && !allowedKeys.includes(view)) {
      setView(getDefaultTabForRole(session.role))
    }
  }, [session, view, allowedKeys])
  const activeNavLabel = navGroups.flatMap((g) => g.items).find((i) => i.key === view)?.label ?? 'Console'

  if (authed === null) {
    return (
      <div className="min-h-screen bg-[#09090B] grid place-items-center text-xs font-mono text-[#9E988E]">
        Verifying admin session…
      </div>
    )
  }

  if (!authed) {
    return (
      <div className="min-h-screen bg-[#09090B] grid place-items-center p-4">
        <form
          onSubmit={submitAuth}
          className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#0b0b0f] p-7 text-center shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
        >
          <div className="h-12 w-12 rounded-2xl border border-[#C6A87C]/35 bg-[#C6A87C]/10 grid place-items-center mx-auto mb-4">
            <Lock size={20} className="text-[#C6A87C]" />
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6A87C]">
            TaioMei Console
          </p>
          <h1 className="font-display text-2xl font-medium text-[#F2EFE9] mt-1">Admin Access</h1>
          <p className="text-xs text-[#9E988E] mt-1">
            Staff email + passcode, or leave email blank for Master Passcode.
          </p>
          <input
            type="email"
            value={staffEmail}
            onChange={(e) => setStaffEmail(e.target.value)}
            placeholder="Staff email (optional for Owner)"
            className="input mt-5 text-center"
          />
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Passcode (default: TAIOMEI2026)"
            className="input mt-2.5 text-center"
            required
          />
          {authError && <p className="text-xs text-[#E03E36] mt-2">{authError}</p>}
          <button type="submit" className="btn-primary w-full mt-4 text-xs cursor-pointer">
            Unlock Console
          </button>
          <Link to="/" className="inline-block text-xs text-[#9E988E] hover:text-[#F2EFE9] mt-4">
            ← Return to store
          </Link>
        </form>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#070709] text-[#F2EFE9]">
      <div className="lg:grid lg:grid-cols-[256px_1fr]">
        {/* Executive Sidebar */}
        <aside className="lg:h-screen lg:sticky lg:top-0 border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#0B0B0F] flex flex-col">
          <div className="p-5 border-b border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between">
              <Link to="/" className="flex items-center">
                <img
                  src="/logo-white-text.png"
                  alt="TaioMei"
                  className="h-7 w-auto max-w-[120px] object-contain"
                  onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/logo.png' }}
                />
              </Link>
              <span className="rounded-full border border-[#C6A87C]/35 bg-[#C6A87C]/10 px-2 py-0.5 text-[9px] uppercase tracking-widest text-[#C6A87C] font-mono">
                Executive
              </span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.02] px-2.5 py-1">
              <span className={`h-1.5 w-1.5 rounded-full ${dbOnline ? 'bg-emerald-400' : 'bg-[#8E8880]'}`} />
              <Database size={11} className={dbOnline ? 'text-emerald-400' : 'text-[#8E8880]'} />
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#9E988E]">
                {dbOnline === null ? 'DB Checking' : dbOnline ? 'MongoDB Live' : 'Local Mode'}
              </span>
            </div>
          </div>

          <nav className="flex lg:flex-col gap-4 p-3.5 overflow-x-auto no-scrollbar flex-1">
            {navGroups.map((grp) => (
              <div key={grp.group} className="flex lg:flex-col gap-1 shrink-0">
                <div className="hidden lg:block px-3 pb-1 font-mono text-[9px] uppercase tracking-[0.2em] text-[#6E6860]">
                  {grp.group}
                </div>
                {grp.items.map((n) => {
                  const active = view === n.key
                  return (
                    <button
                      key={n.key}
                      type="button"
                      onClick={() => setView(n.key)}
                      className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                        active
                          ? 'bg-white/[0.07] text-[#F2EFE9] border border-[#C6A87C]/45'
                          : 'text-[#8E8880] hover:bg-white/[0.04] hover:text-[#F2EFE9] border border-transparent'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <n.icon size={15} className={active ? 'text-[#C6A87C]' : 'text-[#8E8880]'} />
                        {n.label}
                      </span>
                      {n.badge !== undefined && (
                        <span className="rounded-full bg-[#C6A87C]/15 px-2 py-0.5 font-mono text-[10px] text-[#C6A87C]">
                          {n.badge}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            ))}
          </nav>

          <div className="p-3.5 border-t border-white/[0.08] hidden lg:block space-y-2">
            {session && (
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2">
                <div className="text-xs font-medium text-[#F2EFE9] truncate">{session.name}</div>
                <div className="font-mono text-[9px] uppercase tracking-wider text-[#C6A87C]">
                  {ROLE_META[session.role].label}
                </div>
              </div>
            )}
            <Link to="/" className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs text-[#9E988E] hover:text-[#F2EFE9] hover:bg-white/5 transition"><Store size={14} /> View Storefront</Link>
            <button type="button" onClick={logoutAdmin} className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs text-[#9E988E] hover:text-[#E03E36] hover:bg-white/5 cursor-pointer transition"><LogOut size={14} /> Lock Console</button>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex flex-col min-w-0">
          {/* Top Command Bar */}
          <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#070709]/85 backdrop-blur-xl px-5 sm:px-8 h-14 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8E8880]">
                TaioMei
              </span>
              <span className="text-[#6E6860]">/</span>
              <span className="font-medium text-[#F2EFE9]">{activeNavLabel}</span>
            </div>
            <div className="flex items-center gap-2.5">
              {hasPermission(session?.role, 'products:write') && (
                <button
                  type="button"
                  onClick={() => {
                    setView('products')
                    setCreateToken((n) => n + 1)
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#F2EFE9] px-3.5 py-1.5 text-[11px] font-semibold text-[#09090B] hover:bg-[#E03E36] hover:text-white transition cursor-pointer"
                >
                  <Plus size={12} /> New Product
                </button>
              )}
              <Link
                to="/"
                className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-[#9E988E] hover:text-[#F2EFE9] hover:border-white/25 transition"
              >
                Storefront ↗
              </Link>
              <button
                type="button"
                onClick={logoutAdmin}
                className="lg:hidden rounded-full border border-white/10 bg-white/[0.03] p-1.5 text-[#9E988E] hover:text-[#E03E36] cursor-pointer"
                aria-label="Lock console"
              >
                <LogOut size={14} />
              </button>
            </div>
          </header>

          <main className="p-5 sm:p-8 max-w-[1400px] w-full mx-auto">
            <AnimatePresence mode="wait">
              <motion.div key={view} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
                {view === 'dashboard' && (
                  <OverviewTab
                    inquiryCount={inquiryCount}
                    onNavigate={(tab) => setView(tab)}
                  />
                )}
                {view === 'products' && <Products onAction={logAction} createToken={createToken} />}
                {view === 'orders' && <Orders onAction={logAction} />}
                {view === 'printQueue' && <PrintQueueTab onAction={logAction} />}
                {view === 'inquiries' && <InquiriesView />}
                {view === 'customers' && <Customers />}
                {view === 'geo' && <GeoCampaignsTab onAction={logAction} />}
                {view === 'marketing' && <Marketing />}
                {view === 'email' && <EmailTab onAction={logAction} />}
                {view === 'audit' && <AuditLogTab logs={auditLogs} />}
                {view === 'team' && <TeamTab onAction={logAction} />}
                {view === 'settings' && <Settings />}
                {view === 'languages' && <LanguagesView />}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
  )
}

// ---------------- Dashboard ----------------
function Dashboard() {
  const { t } = useI18n()
  const { config } = useConfig()
  const { orders } = useOrders()
  const sym = config.currencySymbol

  // Deterministic 12-week baseline (stable across reloads)
  const trend = useMemo(() => {
    const rng = mulberry32(77)
    let base = 8600
    return Array.from({ length: 12 }, (_, i) => {
      base += (rng() - 0.32) * 1700
      const revenue = Math.max(4200, Math.round(base + rng() * 2400))
      const ordersN = Math.round(revenue / (95 + rng() * 40))
      return { label: `W${i + 1}`, revenue, orders: ordersN }
    })
  }, [])

  const realRevenue = orders.reduce((s, o) => s + o.total, 0)
  const baseRevenue = trend.reduce((s, w) => s + w.revenue, 0)
  const baseOrders = trend.reduce((s, w) => s + w.orders, 0)
  const totalSales = baseRevenue + realRevenue
  const totalOrders = baseOrders + orders.length
  const customers = Math.round(totalOrders * 0.72)
  const conversion = ((totalOrders / (totalOrders * 27 + 400)) * 100)
  const wowRevenue = ((trend[11].revenue - trend[10].revenue) / trend[10].revenue) * 100
  const wowOrders = ((trend[11].orders - trend[10].orders) / trend[10].orders) * 100

  // Catalog composition by group
  const groupData = useMemo(() => {
    const g: Record<string, number> = {}
    PRODUCTS.forEach((p) => { const grp = CAT_BY_ID[p.category]?.group ?? 'apparel'; g[grp] = (g[grp] ?? 0) + 1 })
    return Object.entries(g).map(([name, value]) => ({ name: name[0].toUpperCase() + name.slice(1), value }))
  }, [])

  // Popular colors across catalog
  const colorData = useMemo(() => {
    const c: Record<string, { count: number; hex: string }> = {}
    PRODUCTS.forEach((p) => p.colors.forEach((col) => {
      c[col.name] = { count: (c[col.name]?.count ?? 0) + 1, hex: col.hex }
    }))
    return Object.entries(c).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.count - a.count).slice(0, 6)
  }, [])

  // Popular sizes
  const sizeData = useMemo(() => {
    const s: Record<string, number> = {}
    PRODUCTS.forEach((p) => p.sizes.forEach((sz) => { s[sz] = (s[sz] ?? 0) + 1 }))
    const order = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL']
    return Object.entries(s).map(([name, value]) => ({ name, value }))
      .sort((a, b) => (order.indexOf(a.name) - order.indexOf(b.name)) || b.value - a.value)
  }, [])

  const topSellers = useMemo(() => bestSellers(6), [])

  // Order status distribution (live)
  const statusData = useMemo(() => {
    const s: Record<string, number> = {}
    orders.forEach((o) => { s[o.status] = (s[o.status] ?? 0) + 1 })
    return Object.entries(s).map(([status, value]) => ({ name: t(`status.${status}`), value }))
  }, [orders, t])

  return (
    <div className="space-y-6">
      <Header title={t('admin.dashboard')} sub="Performance at a glance — live orders blended with trailing 12-week baseline." />

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi icon={TrendingUp} label={t('admin.totalSales')} value={formatMoney(totalSales, sym)} delta={wowRevenue} />
        <Kpi icon={ShoppingBag} label={t('admin.totalOrders')} value={totalOrders.toLocaleString()} delta={wowOrders} />
        <Kpi icon={Users} label={t('admin.customers2')} value={customers.toLocaleString()} delta={5.4} />
        <Kpi icon={Percent} label={t('admin.conversion')} value={`${conversion.toFixed(1)}%`} delta={1.2} />
      </div>

      {/* Revenue trend */}
      <Panel title={t('admin.revenue')} icon={TrendingUp}>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7b4dff" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#7b4dff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} vertical={false} />
              <XAxis dataKey="label" tick={CHART.tick} tickLine={false} axisLine={CHART.axisLine} />
              <YAxis tick={CHART.tick} tickLine={false} axisLine={false} width={48} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip contentStyle={CHART.tooltip} formatter={(v) => [formatMoney(Number(v ?? 0), sym), t('admin.revenue')]} cursor={{ stroke: 'rgba(255,255,255,0.15)' }} />
              <Area type="monotone" dataKey="revenue" stroke="#a98bff" strokeWidth={2} fill="url(#rev)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Best sellers */}
        <Panel title={t('admin.bestSellers')} icon={ShoppingBag}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={topSellers.map((p) => ({ name: p.name, value: p.popularity }))} margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} horizontal={false} />
                <XAxis type="number" tick={CHART.tick} tickLine={false} axisLine={CHART.axisLine} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} tickLine={false} axisLine={false} width={78} />
                <Tooltip contentStyle={CHART.tooltip} cursor={{ fill: 'rgba(255,255,255,0.04)' }} formatter={(v) => [`${v ?? 0} pts`, 'Popularity']} />
                <Bar dataKey="value" fill="#12d3e0" radius={[0, 6, 6, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        {/* Catalog composition */}
        <Panel title="Catalog composition" icon={Package}>
          <div className="h-64 flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={groupData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={3} stroke="none">
                  {groupData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={CHART.tooltip} formatter={(v, n) => [`${v ?? 0} products`, String(n ?? '')]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-1.5 pr-2">
              {groupData.map((g, i) => (
                <div key={g.name} className="flex items-center gap-2 text-xs">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                  <span className="text-slate-300">{g.name}</span>
                  <span className="text-slate-500 ml-auto">{g.value}</span>
                </div>
              ))}
            </div>
          </div>
        </Panel>

        {/* Popular colors */}
        <Panel title={t('admin.popularColors')} icon={Sparkles}>
          <div className="space-y-2.5">
            {colorData.map((c) => {
              const max = colorData[0].count
              return (
                <div key={c.name} className="flex items-center gap-3">
                  <span className="h-6 w-6 rounded-lg border border-white/15 shrink-0" style={{ background: c.hex }} />
                  <span className="text-sm text-slate-300 w-28 truncate">{c.name}</span>
                  <div className="flex-1 h-2 rounded-full bg-white/8 overflow-hidden"><div className="h-full rounded-full bg-[#C6A87C] text-[#09090B]" style={{ width: `${(c.count / max) * 100}%` }} /></div>
                  <span className="text-xs text-slate-500 w-8 text-right">{c.count}</span>
                </div>
              )
            })}
          </div>
        </Panel>

        {/* Popular sizes / order status */}
        <Panel title={statusData.length ? t('status.placed').replace(/.*/, 'Order status') : t('admin.popularSizes')} icon={statusData.length ? ShoppingCart : TrendingUp}>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData.length ? statusData : sizeData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={CHART.axisLine} interval={0} angle={statusData.length ? -12 : 0} textAnchor={statusData.length ? 'end' : 'middle'} height={statusData.length ? 40 : 30} />
                <YAxis tick={CHART.tick} tickLine={false} axisLine={false} width={30} allowDecimals={false} />
                <Tooltip contentStyle={CHART.tooltip} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <Bar dataKey="value" fill="#d4af37" radius={[6, 6, 0, 0]} barSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {!statusData.length && <p className="text-xs text-slate-500 mt-1">Distribution of available sizes across the catalog. Live order-status mix appears here once orders arrive.</p>}
        </Panel>
      </div>
    </div>
  )
}

// ---------------- Products ----------------
const NEW_STYLES = ['Signature', 'Street', 'Minimal', 'Bold', 'Heritage']
function makeDraftProduct(form: { name: string; category: string; price: number; stock: StockStatus; image?: string }): Product & { customImage?: string } {
  const cat = CAT_BY_ID[form.category] ?? CATEGORIES[0]
  const id = `adm-${Date.now()}`
  return {
    id, slug: `${form.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${id.slice(-4)}`,
    name: form.name, brand: 'TaioMei', category: form.category, collections: ['new'],
    gender: 'unisex', kind: cat.kind, description: 'Newly added by admin.', price: form.price,
    currency: 'MYR', rating: 0, reviewCount: 0,
    colors: [{ name: 'Obsidian', hex: '#0e0e12' }, { name: 'Arctic White', hex: '#f5f6fa' }],
    sizes: ['S', 'M', 'L', 'XL'], fabrics: ['Premium Cotton'],
    styles: NEW_STYLES.map((s, i) => ({ id: `s${i}`, name: s, tagline: 'Fresh cut', silhouette: cat.kind, accent: PIE_COLORS[i % PIE_COLORS.length], fit: 'classic' as const })),
    stock: form.stock, stockCount: form.stock === 'in_stock' ? 100 : 0, customizable: true,
    tags: ['new'], reviews: [], createdAt: new Date().toISOString(), popularity: 40, palette: ['#C6A87C', '#0B0B0F'],
    customImage: form.image || undefined,
  }
}

function Products({ onAction, createToken = 0 }: { onAction?: (msg: string) => void; createToken?: number }) {
  const { t } = useI18n()
  const { config } = useConfig()
  const { pushToast } = useUI()
  const [q, setQ] = useState('')
  const [added, setAdded] = useState<AdminProduct[]>([])
  const [hidden, setHidden] = useState<string[]>([])
  const [stockOverride, setStockOverride] = useState<Record<string, StockStatus>>({})
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null)

  useEffect(() => {
    if (createToken > 0) {
      setEditingProduct(null)
      setDrawerOpen(true)
    }
  }, [createToken])

  useEffect(() => {
    fetch('/api/products')
      .then((r) => r.json())
      .then((d: { ok?: boolean; products?: AdminProduct[] }) => {
        if (d.ok && Array.isArray(d.products)) setAdded(d.products)
      })
      .catch(() => {})
  }, [])

  const list = useMemo(() => {
    const addedIds = new Set(added.map((p) => p.id))
    const all = [...added, ...PRODUCTS.filter((p) => !addedIds.has(p.id))].filter((p) => !hidden.includes(p.id))
    const term = q.trim().toLowerCase()
    return (term ? all.filter((p) => p.name.toLowerCase().includes(term) || (CAT_BY_ID[p.category]?.name.toLowerCase().includes(term))) : all).slice(0, 60)
  }, [added, hidden, q])

  const startCreate = () => {
    setEditingProduct(null)
    setDrawerOpen(true)
  }

  const startEdit = (p: AdminProduct) => {
    setEditingProduct(p)
    setDrawerOpen(true)
  }

  const removeProduct = (p: Product) => {
    const isCustom = added.some((a) => a.id === p.id)
    if (isCustom) {
      setAdded((prev) => prev.filter((a) => a.id !== p.id))
      fetch(`/api/products?id=${encodeURIComponent(p.id)}`, { method: 'DELETE' }).catch(() => {})
      pushToast({ kind: 'info', title: 'Product deleted from MongoDB', desc: p.name })
      onAction?.(`Deleted product "${p.name}" from MongoDB`)
    } else {
      setHidden((h) => [...h, p.id])
      pushToast({ kind: 'info', title: 'Catalog item archived', desc: p.name })
      onAction?.(`Archived catalog item "${p.name}"`)
    }
  }

  const handleSaveDrawer = (saved: AdminProduct, isEdit: boolean) => {
    setAdded((prev) => [saved, ...prev.filter((x) => x.id !== saved.id)])
    fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(saved),
    }).catch(() => {})
    pushToast({
      kind: 'success',
      title: isEdit ? 'Product updated in MongoDB' : 'Product published to MongoDB',
      desc: saved.name,
    })
    onAction?.(`${isEdit ? 'Updated' : 'Published'} "${saved.name}"`)
    setDrawerOpen(false)
    setEditingProduct(null)
  }

  const lowStockCount = [...added, ...PRODUCTS].filter((p) => (stockOverride[p.id] ?? p.stock) === 'out_of_stock' || p.stockCount <= 15).length

  return (
    <div className="space-y-5">
      <Header title={t('admin.products')} sub={`${PRODUCTS.length + added.length} products in catalog`}
        action={<button type="button" onClick={startCreate} className="btn-primary btn-sm text-xs cursor-pointer"><Plus size={15} /> {t('admin.addProduct')}</button>} />

      {lowStockCount > 0 && (
        <div className="rounded-2xl border border-[#C6A87C]/35 bg-[#C6A87C]/10 px-4 py-3 flex items-center justify-between gap-3 text-xs text-[#F2EFE9]">
          <span className="flex items-center gap-2">
            <AlertTriangle size={15} className="text-[#C6A87C] shrink-0" />
            <span><strong>{lowStockCount}</strong> catalog items are low-stock or out of stock. Review stock status below.</span>
          </span>
        </div>
      )}

      <ProductDrawer
        open={drawerOpen}
        product={editingProduct}
        currencySymbol={config.currencySymbol}
        onClose={() => {
          setDrawerOpen(false)
          setEditingProduct(null)
        }}
        onSave={handleSaveDrawer}
      />

      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" className="input !pl-9 !py-2" />
      </div>

      <div className="border border-white/10 bg-[#0b0b0f] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500 border-b border-white/8">
                <th className="p-3 font-medium">Product</th><th className="p-3 font-medium">Category</th>
                <th className="p-3 font-medium">Price</th><th className="p-3 font-medium">Stock</th>
                <th className="p-3 font-medium">Styles</th><th className="p-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => {
                const stock = stockOverride[p.id] ?? p.stock
                return (
                  <tr key={p.id} className="border-b border-white/5 hover:bg-white/[0.02]">
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={(p as Product & { customImage?: string }).customImage || getProductDemoPhotos(p.kind, 0)[0]}
                          alt={p.name}
                          className="h-9 w-8 rounded-lg object-cover border border-white/10 bg-[#141418] shrink-0"
                        />
                        <span className="text-slate-200 truncate max-w-[180px]">{p.name}</span>
                      </div>
                    </td>
                    <td className="p-3 text-slate-400">{CAT_BY_ID[p.category]?.name ?? p.category}</td>
                    <td className="p-3 text-slate-200">{formatMoney(p.price, config.currencySymbol)}</td>
                    <td className="p-3">
                      <select value={stock} onChange={(e) => {
                        const nextStock = e.target.value as StockStatus
                        setStockOverride((s) => ({ ...s, [p.id]: nextStock }))
                        const updated = { ...p, stock: nextStock, stockCount: nextStock === 'in_stock' ? Math.max(p.stockCount, 50) : 0 }
                        setAdded((prev) => prev.some((a) => a.id === p.id) ? prev.map((a) => a.id === p.id ? updated : a) : [updated, ...prev])
                        fetch('/api/products', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updated) }).catch(() => {})
                        onAction?.(`Updated stock for "${p.name}" to ${nextStock}`)
                      }}
                        className={`bg-transparent text-xs rounded-lg px-2 py-1 border ${stock === 'in_stock' ? 'text-emerald-300 border-emerald-400/30' : stock === 'made_on_request' ? 'text-amber-300 border-amber-400/30' : 'text-rose-300 border-rose-400/30'}`}>
                        <option value="in_stock" className="bg-void-900 text-slate-200">In stock</option>
                        <option value="made_on_request" className="bg-void-900 text-slate-200">On request</option>
                        <option value="out_of_stock" className="bg-void-900 text-slate-200">Out of stock</option>
                      </select>
                    </td>
                    <td className="p-3 text-slate-400">{p.styles.length}</td>
                    <td className="p-3 text-right">
                      <div className="flex items-center gap-1 justify-end">
                        <Link to={`/product/${p.slug}`} className="h-7 w-7 grid place-items-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white" title="View"><Eye size={14} /></Link>
                        <button type="button" onClick={() => startEdit(p)} className="h-7 w-7 grid place-items-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-[#C6A87C] cursor-pointer" title="Edit"><Pencil size={13} /></button>
                        <button type="button" onClick={() => removeProduct(p)} className="h-7 w-7 grid place-items-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer" title="Delete / Archive"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
      {hidden.length > 0 && <button onClick={() => setHidden([])} className="text-xs text-slate-500 hover:text-white flex items-center gap-1"><RotateCcw size={12} /> Restore {hidden.length} archived</button>}
    </div>
  )
}

// ---------------- Orders ----------------
const ALL_STATUS: OrderStatus[] = ['placed', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled']
function Orders({ onAction }: { onAction?: (msg: string) => void }) {
  const { t } = useI18n()
  const { config } = useConfig()
  const { orders, quotes, advance, setStatus, cancel, setQuoteStatus } = useOrders()

  return (
    <div className="space-y-6">
      <Header
        title={t('admin.orders')}
        sub={`${orders.length} orders · ${quotes.length} quote requests`}
        action={
          orders.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                exportOrdersCsv(orders, config.currencySymbol)
                onAction?.('Exported orders CSV report')
              }}
              className="btn-ghost btn-sm text-xs cursor-pointer"
            >
              <Download size={14} /> Export CSV
            </button>
          ) : undefined
        }
      />

      {orders.length === 0 ? (
        <div className="border border-white/10 bg-[#0b0b0f] rounded-2xl py-14 text-center text-slate-400">
          <ShoppingCart size={30} className="mx-auto mb-3 text-slate-600" />
          No orders yet. Orders placed through checkout appear here in real time.
        </div>
      ) : (
        <div className="border border-white/10 bg-[#0b0b0f] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-white/8">
                  <th className="p-3 font-medium">Order</th><th className="p-3 font-medium">Customer</th>
                  <th className="p-3 font-medium">Total</th><th className="p-3 font-medium">Status</th>
                  <th className="p-3 font-medium text-right">Manage</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b border-white/5 hover:bg-white/[0.02]">
                    <td className="p-3"><div className="text-slate-200 font-medium">{o.id}</div><div className="text-xs text-slate-500">{new Date(o.placedAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })} · {o.items.length} {o.items.length === 1 ? t('cart.item') : t('cart.items')}</div></td>
                    <td className="p-3"><div className="text-slate-300">{o.customer.name}</div><div className="text-xs text-slate-500">{o.customer.city} {o.guest && <span className="text-amber-300/80">· guest</span>}</div></td>
                    <td className="p-3 text-slate-200">{formatMoney(o.total, config.currencySymbol)}</td>
                    <td className="p-3">
                      <select value={o.status} onChange={(e) => setStatus(o.id, e.target.value as OrderStatus)}
                        className={`bg-transparent text-xs rounded-lg px-2 py-1.5 border ${o.status === 'delivered' ? 'text-emerald-300 border-emerald-400/30' : o.status === 'cancelled' ? 'text-rose-300 border-rose-400/30' : 'text-[#C6A87C] border-cyber-400/30'}`}>
                        {ALL_STATUS.map((s) => <option key={s} value={s} className="bg-void-900 text-slate-200">{t(`status.${s}`)}</option>)}
                      </select>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1 justify-end">
                        <button onClick={() => printDdpInvoice(o, config.currencySymbol)} className="h-7 w-7 grid place-items-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-[#C6A87C] cursor-pointer" title="Print DDP Invoice"><Printer size={14} /></button>
                        <button onClick={() => { advance(o.id); onAction?.(`Advanced order ${o.id}`) }} disabled={o.status === 'delivered' || o.status === 'cancelled'} className="btn-ghost btn-sm !py-1 disabled:opacity-30" title="Advance to next stage"><ChevronRight size={14} /> Advance</button>
                        <button onClick={() => { cancel(o.id); onAction?.(`Cancelled order ${o.id}`) }} disabled={o.status === 'cancelled'} className="h-7 w-7 grid place-items-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-30" title="Cancel"><X size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Event / bulk quotes */}
      <div>
        <h2 className="font-display text-lg font-semibold mb-3 flex items-center gap-2"><Tag size={17} className="text-gold-400" /> Event & bulk quote requests</h2>
        {quotes.length === 0 ? (
          <div className="glass rounded-2xl p-5 text-sm text-slate-500">No quote requests yet. Submissions from the Events page land here.</div>
        ) : (
          <div className="space-y-2">
            {quotes.map((q) => (
              <div key={q.id} className="border border-white/10 bg-[#0b0b0f] rounded-xl p-4 flex items-center gap-4 flex-wrap">
                <div className="flex-1 min-w-[180px]">
                  <div className="text-slate-200 font-medium">{q.eventType} · {q.quantity} pcs</div>
                  <div className="text-xs text-slate-500">{q.id} · {q.contactName} · {q.productType} · {q.location || '—'}</div>
                </div>
                <select value={q.status} onChange={(e) => setQuoteStatus(q.id, e.target.value as typeof q.status)} className="input !py-1.5 !w-auto text-xs">
                  {(['new', 'reviewing', 'quoted', 'won'] as const).map((s) => <option key={s} value={s} className="bg-void-900">{s[0].toUpperCase() + s.slice(1)}</option>)}
                </select>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ---------------- Customers (derived from orders) ----------------
function Customers() {
  const { t } = useI18n()
  const { config } = useConfig()
  const { orders } = useOrders()

  const customers = useMemo(() => {
    const map = new Map<string, { name: string; contact: string; orders: number; spend: number; guest: boolean }>()
    orders.forEach((o) => {
      const key = o.customer.email || o.customer.phone || o.customer.name
      const prev = map.get(key)
      map.set(key, {
        name: o.customer.name,
        contact: o.customer.email || o.customer.phone,
        orders: (prev?.orders ?? 0) + 1,
        spend: (prev?.spend ?? 0) + o.total,
        guest: o.guest,
      })
    })
    return [...map.values()].sort((a, b) => b.spend - a.spend)
  }, [orders])

  return (
    <div className="space-y-5">
      <Header title={t('admin.customers')} sub="Derived from order history — segmented by lifetime value." />
      {customers.length === 0 ? (
        <div className="border border-white/10 bg-[#0b0b0f] rounded-2xl py-14 text-center text-slate-400"><Users size={30} className="mx-auto mb-3 text-slate-600" /> Customer profiles build automatically as orders are placed.</div>
      ) : (
        <div className="border border-white/10 bg-[#0b0b0f] rounded-2xl overflow-hidden">
          <table className="w-full min-w-[520px] text-sm">
            <thead><tr className="text-left text-xs text-slate-500 border-b border-white/8"><th className="p-3 font-medium">Customer</th><th className="p-3 font-medium">Contact</th><th className="p-3 font-medium">Orders</th><th className="p-3 font-medium">Lifetime spend</th></tr></thead>
            <tbody>
              {customers.map((c, i) => (
                <tr key={i} className="border-b border-white/5 hover:bg-white/[0.02]">
                  <td className="p-3"><div className="flex items-center gap-2.5"><span className="h-8 w-8 rounded-full bg-[#C6A87C] text-[#09090B] grid place-items-center text-xs font-bold text-white">{c.name.slice(0, 1)}</span><span className="text-slate-200">{c.name}</span>{c.guest && <span className="chip text-[10px] text-amber-300 border-amber-400/30">guest</span>}</div></td>
                  <td className="p-3 text-slate-400">{c.contact}</td>
                  <td className="p-3 text-slate-300">{c.orders}</td>
                  <td className="p-3 font-display font-semibold text-gradient">{formatMoney(c.spend, config.currencySymbol)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ---------------- Marketing (coupons) ----------------
function Marketing() {
  const { t } = useI18n()
  const { coupons, addCoupon, toggleCoupon, removeCoupon } = useConfig()
  const { pushToast } = useUI()
  const [form, setForm] = useState<Coupon>({ code: '', type: 'percent', value: 10, minSpend: 0, label: '', active: true })

  const typeLabels: Record<Coupon['type'], string> = {
    percent: 'Percent %',
    fixed: 'Fixed amount',
    shipping: 'Free shipping',
  }

  const add = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.code.trim()) return
    addCoupon({ ...form, code: form.code.toUpperCase().trim(), label: form.label || `${form.value}${form.type === 'percent' ? '%' : ''} promo` })
    pushToast({ kind: 'success', title: 'Coupon saved', desc: form.code.toUpperCase() })
    setForm({ code: '', type: 'percent', value: 10, minSpend: 0, label: '', active: true })
  }

  return (
    <div className="space-y-5">
      <Header title={t('admin.marketing')} sub="Create and manage discount codes. Codes validate live at checkout." />

      <form onSubmit={add} className="border border-white/10 bg-[#0b0b0f] rounded-2xl p-5 grid sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
        <div><label className="label">Code</label><input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="input uppercase" placeholder="SAVE20" required /></div>
        <div><label className="label">Type</label>
          <ObsidianSelect
            value={typeLabels[form.type]}
            onChange={(label) => {
              const entry = (Object.entries(typeLabels) as Array<[Coupon['type'], string]>).find(([, v]) => v === label)
              if (entry) setForm({ ...form, type: entry[0] })
            }}
            options={Object.values(typeLabels)}
          />
        </div>
        <div><label className="label">Value</label><input type="number" min={0} value={form.value} onChange={(e) => setForm({ ...form, value: +e.target.value })} disabled={form.type === 'shipping'} className="input disabled:opacity-40" /></div>
        <div><label className="label">Min spend</label><input type="number" min={0} value={form.minSpend} onChange={(e) => setForm({ ...form, minSpend: +e.target.value })} className="input" /></div>
        <div className="lg:col-span-2"><label className="label">Label</label><input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} className="input" placeholder="Shown to customers" /></div>
        <div className="lg:col-span-6"><button type="submit" className="btn-primary btn-sm cursor-pointer"><Plus size={15} /> Add coupon</button></div>
      </form>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {coupons.map((c) => (
          <div key={c.code} className={`relative border border-white/10 bg-[#0b0b0f] rounded-2xl p-4 border-dashed ${c.active ? 'border-cyber-400/30' : 'border-white/10 opacity-60'}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-display font-bold text-gradient tracking-wider text-lg">{c.code}</div>
                <div className="text-xs text-slate-400 mt-0.5 truncate">{c.label}</div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {c.type === 'percent' ? `${c.value}% off` : c.type === 'fixed' ? `${formatMoney(c.value)} off` : 'Free shipping'}
                  {c.minSpend > 0 && ` · min ${formatMoney(c.minSpend)}`}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleCoupon(c.code)}
                  className={`text-xs px-2.5 py-1 rounded-full border cursor-pointer transition ${c.active ? 'text-emerald-300 border-emerald-400/30 bg-emerald-400/10' : 'text-slate-400 border-white/15'}`}
                >
                  {c.active ? 'Active' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    removeCoupon(c.code)
                    pushToast({ kind: 'info', title: 'Coupon deleted', desc: c.code })
                  }}
                  className="h-7 w-7 grid place-items-center rounded-lg text-slate-500 hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer transition"
                  title={`Delete ${c.code}`}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ---------------- Settings (business rules + payments) ----------------
const PAY_ICON: Record<PaymentMethodConfig['kind'], typeof CreditCard> = { card: CreditCard, ewallet: Wallet, bank: Banknote, cod: Banknote, gateway: CreditCard }
function Settings() {
  const { t } = useI18n()
  const { config, setConfig, setPayment, reset } = useConfig()
  const { pushToast } = useUI()
  const [draft, setDraft] = useState<BusinessConfig>(config)
  const [newPay, setNewPay] = useState({ label: '', kind: 'ewallet' as PaymentMethodConfig['kind'] })

  useEffect(() => {
    setDraft(config)
  }, [config])

  const num = (k: keyof BusinessConfig) => (e: React.ChangeEvent<HTMLInputElement>) => setDraft({ ...draft, [k]: +e.target.value })

  const saveRules = () => {
    setConfig({
      guestOrderMaxValue: draft.guestOrderMaxValue, maxGuestOrders: draft.maxGuestOrders,
      maxOrdersPerCustomer: draft.maxOrdersPerCustomer, requireOtp: draft.requireOtp, fraudCheckEnabled: draft.fraudCheckEnabled,
      inStockMinDays: draft.inStockMinDays, inStockMaxDays: draft.inStockMaxDays,
      requestMinDays: draft.requestMinDays, requestMaxDays: draft.requestMaxDays,
      freeShippingThreshold: draft.freeShippingThreshold, flatShipping: draft.flatShipping, currencySymbol: draft.currencySymbol,
    })
    pushToast({ kind: 'success', title: t('admin.saved') })
  }

  const addPayment = () => {
    if (!newPay.label.trim()) return
    const id = newPay.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    setConfig({ payments: [...config.payments, { id, label: newPay.label, enabled: true, kind: newPay.kind }] })
    setNewPay({ label: '', kind: 'ewallet' })
    pushToast({ kind: 'success', title: 'Payment method added', desc: newPay.label })
  }
  const removePayment = (id: string) => setConfig({ payments: config.payments.filter((p) => p.id !== id) })

  const payKindLabels: Record<PaymentMethodConfig['kind'], string> = {
    card: 'Card',
    ewallet: 'E-wallet',
    bank: 'Bank',
    cod: 'Cash on delivery',
    gateway: 'Gateway',
  }

  return (
    <div className="space-y-6">
      <Header
        title={t('admin.settings')}
        sub={t('admin.businessRules') + ' — every value here overrides checkout & delivery logic. Nothing is hard-coded.'}
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                reset()
                pushToast({ kind: 'info', title: 'Reset to defaults' })
              }}
              className="btn-ghost btn-sm cursor-pointer"
            >
              <RotateCcw size={14} /> Reset
            </button>
            <button type="button" onClick={saveRules} className="btn-primary btn-sm cursor-pointer">
              <Save size={14} /> {t('admin.save')}
            </button>
          </div>
        }
      />

      {/* Guest & account rules */}
      <Panel title="Guest & account rules" icon={Users}>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Field label={`Account required above (${draft.currencySymbol})`} hint="Orders over this value need a verified account">
            <input type="number" min={0} value={draft.guestOrderMaxValue} onChange={num('guestOrderMaxValue')} className="input" />
          </Field>
          <Field label="Max guest orders" hint="Per device before sign-up is required">
            <input type="number" min={0} value={draft.maxGuestOrders} onChange={num('maxGuestOrders')} className="input" />
          </Field>
          <Field label="Max orders / customer" hint="Fraud safety ceiling">
            <input type="number" min={0} value={draft.maxOrdersPerCustomer} onChange={num('maxOrdersPerCustomer')} className="input" />
          </Field>
          <Field label="Currency symbol" hint="Displayed with all prices">
            <input value={draft.currencySymbol} onChange={(e) => setDraft({ ...draft, currencySymbol: e.target.value })} className="input" />
          </Field>
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[#F2EFE9]">Require OTP verification</div>
              <div className="text-[11px] text-[#8E8880]">Verify phone above guest limit</div>
            </div>
            <Toggle checked={draft.requireOtp} onChange={(v) => setDraft({ ...draft, requireOtp: v })} />
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[#F2EFE9]">Fraud check enabled</div>
              <div className="text-[11px] text-[#8E8880]">Screen high-velocity orders</div>
            </div>
            <Toggle checked={draft.fraudCheckEnabled} onChange={(v) => setDraft({ ...draft, fraudCheckEnabled: v })} />
          </div>
        </div>
      </Panel>

      {/* Delivery & shipping */}
      <Panel title="Delivery & shipping" icon={Package}>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="In-stock delivery (days)">
            <div className="flex items-center gap-2"><input type="number" min={0} value={draft.inStockMinDays} onChange={num('inStockMinDays')} className="input" /><span className="text-slate-500">–</span><input type="number" min={0} value={draft.inStockMaxDays} onChange={num('inStockMaxDays')} className="input" /></div>
          </Field>
          <Field label="On-request delivery (days)">
            <div className="flex items-center gap-2"><input type="number" min={0} value={draft.requestMinDays} onChange={num('requestMinDays')} className="input" /><span className="text-slate-500">–</span><input type="number" min={0} value={draft.requestMaxDays} onChange={num('requestMaxDays')} className="input" /></div>
          </Field>
          <Field label={`Free shipping threshold (${draft.currencySymbol})`}>
            <input type="number" min={0} value={draft.freeShippingThreshold} onChange={num('freeShippingThreshold')} className="input" />
          </Field>
          <Field label={`Flat shipping fee (${draft.currencySymbol})`}>
            <input type="number" min={0} value={draft.flatShipping} onChange={num('flatShipping')} className="input" />
          </Field>
        </div>
      </Panel>

      {/* Payments */}
      <Panel title="Payment methods" icon={CreditCard}>
        <p className="text-xs text-slate-500 mb-4">Toggle providers on/off or add your own. Only enabled methods appear at checkout — no provider is hard-coded.</p>
        <div className="space-y-2">
          {config.payments.map((p) => {
            const Icon = PAY_ICON[p.kind]
            return (
              <div key={p.id} className="flex items-center gap-3 glass rounded-xl p-3">
                <div className="h-9 w-9 rounded-lg bg-white/5 grid place-items-center shrink-0"><Icon size={17} className="text-[#C6A87C]" /></div>
                <div className="flex-1 min-w-0"><div className="text-sm text-slate-200">{p.label}</div><div className="text-xs text-slate-500 capitalize">{p.kind}</div></div>
                <button onClick={() => removePayment(p.id)} className="h-7 w-7 grid place-items-center rounded-lg text-slate-500 hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"><Trash2 size={13} /></button>
                <Toggle checked={p.enabled} onChange={(v) => setPayment(p.id, v)} />
              </div>
            )
          })}
        </div>
        <div className="flex items-end gap-2.5 mt-4 pt-4 border-t border-white/8 flex-wrap">
          <div className="flex-1 min-w-[180px]"><label className="label">New method name</label><input value={newPay.label} onChange={(e) => setNewPay({ ...newPay, label: e.target.value })} className="input" placeholder="e.g. PayPal, Apple Pay" /></div>
          <div className="w-44"><label className="label">Type</label>
            <ObsidianSelect
              value={payKindLabels[newPay.kind]}
              onChange={(label) => {
                const entry = (Object.entries(payKindLabels) as Array<[PaymentMethodConfig['kind'], string]>).find(([, v]) => v === label)
                if (entry) setNewPay({ ...newPay, kind: entry[0] })
              }}
              options={Object.values(payKindLabels)}
            />
          </div>
          <button type="button" onClick={addPayment} className="btn-ghost btn-sm h-[42px] cursor-pointer"><Plus size={15} /> Add</button>
        </div>
      </Panel>
    </div>
  )
}

// ---------------- Languages ----------------
function LanguagesView() {
  const { t } = useI18n()
  const usage: Record<string, number> = useMemo(() => {
    try { return JSON.parse(localStorage.getItem('taiomei.langUsage') || '{}') } catch { return {} }
  }, [])
  const total = Object.values(usage).reduce((s, n) => s + n, 0) || 1

  return (
    <div className="space-y-5">
      <Header title={t('admin.languages')} sub="All five storefront languages are live. Usage reflects real selections on this device." />
      <Panel title={t('admin.langUsage')} icon={Globe}>
        <div className="space-y-3">
          {LOCALES.map((l) => {
            const count = usage[l.code] ?? 0
            const pct = Math.round((count / total) * 100)
            return (
              <div key={l.code} className="flex items-center gap-3">
                <span className="w-16 text-sm font-medium text-slate-200">{l.short}</span>
                <span className="w-32 text-xs text-slate-500 hidden sm:block">{l.label}</span>
                <div className="flex-1 h-2.5 rounded-full bg-white/8 overflow-hidden"><div className="h-full rounded-full bg-[#C6A87C] text-[#09090B]" style={{ width: `${pct}%` }} /></div>
                <span className="w-20 text-right text-xs text-slate-400">{count} · {pct}%</span>
              </div>
            )
          })}
        </div>
      </Panel>
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {LOCALES.map((l) => (
          <div key={l.code} className="border border-white/10 bg-[#0b0b0f] rounded-2xl p-4 text-center">
            <div className="font-display text-2xl font-bold text-gradient">{l.short}</div>
            <div className="text-xs text-slate-400 mt-1">{l.label}</div>
            <div className="chip text-[10px] text-emerald-300 border-emerald-400/30 mt-2 inline-flex"><Check size={11} /> Active</div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ---------------- shared bits ----------------
function Header({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 flex-wrap">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">{title}</h1>
        {sub && <p className="text-slate-400 text-sm mt-1 max-w-2xl">{sub}</p>}
      </div>
      {action}
    </div>
  )
}
function Panel({ title, icon: Icon, children }: { title: string; icon?: typeof LayoutDashboard; children: React.ReactNode }) {
  return (
    <div className="border border-white/10 bg-[#0b0b0f] rounded-2xl p-5">
      <h2 className="font-medium mb-4 flex items-center gap-2 text-slate-200">{Icon && <Icon size={17} className="text-[#C6A87C]" />} {title}</h2>
      {children}
    </div>
  )
}
function Kpi({ icon: Icon, label, value, delta }: { icon: typeof TrendingUp; label: string; value: string; delta?: number }) {
  const up = (delta ?? 0) >= 0
  return (
    <div className="border border-white/10 bg-[#0b0b0f] rounded-2xl p-4">
      <div className="flex items-center justify-between">
        <div className="h-9 w-9 rounded-xl bg-[#C6A87C]/15 grid place-items-center"><Icon size={17} className="text-[#C6A87C]" /></div>
        {delta != null && (
          <span className={`text-xs flex items-center gap-0.5 ${up ? 'text-emerald-300' : 'text-rose-300'}`}>
            {up ? <TrendingUp size={12} /> : <TrendingDown size={12} />} {Math.abs(delta).toFixed(1)}%
          </span>
        )}
      </div>
      <div className="font-display text-2xl font-bold mt-3">{value}</div>
      <div className="text-xs text-slate-500 mt-0.5">{label}</div>
    </div>
  )
}
function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="text-[11px] text-slate-500 mt-1">{hint}</p>}
    </div>
  )
}
function Toggle({ label, checked, onChange }: { label?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer select-none shrink-0">
      <button type="button" onClick={() => onChange(!checked)} className={`relative h-6 w-11 rounded-full transition-colors shrink-0 ${checked ? 'bg-[#C6A87C]' : 'bg-white/15'}`}>
        <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
      </button>
      {label && <span className="text-sm text-slate-300">{label}</span>}
    </label>
  )
}


// ---------------- Inquiries (MongoDB) ----------------
interface InquiryRow {
  id: string
  name: string
  email: string
  topic: string
  orderRef?: string
  message: string
  createdAt: string
  status: 'new' | 'replied'
}

function InquiriesView() {
  const [rows, setRows] = useState<InquiryRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/contact')
      .then((r) => r.json())
      .then((d: { ok?: boolean; inquiries?: InquiryRow[] }) => {
        if (d.ok && Array.isArray(d.inquiries)) setRows(d.inquiries)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const markReplied = async (id: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'replied' } : r)))
    await fetch('/api/contact', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: 'replied' }),
    }).catch(() => {})
  }

  return (
    <div className="space-y-5">
      <Header title="Client Inquiries" sub={`${rows.length} messages from /contact in MongoDB`} />
      {loading ? (
        <div className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-8 text-center text-xs text-[#9E988E]">
          Loading inquiries…
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-10 text-center text-xs text-[#9E988E]">
          No inquiries yet. Submissions from /contact appear here automatically.
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <div key={r.id} className="rounded-2xl border border-white/10 bg-[#0b0b0f] p-5 space-y-2">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <span className="font-display text-sm font-medium text-[#F2EFE9]">{r.name}</span>
                  <span className="text-xs text-[#9E988E] ml-2">{r.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 font-mono text-[10px] text-[#C6A87C]">
                    {r.topic}
                  </span>
                  {r.status === 'new' ? (
                    <button
                      type="button"
                      onClick={() => markReplied(r.id)}
                      className="rounded-full bg-[#F2EFE9] px-3 py-1 text-[10px] font-semibold text-[#09090B] hover:bg-[#E03E36] hover:text-white transition cursor-pointer"
                    >
                      Mark Replied
                    </button>
                  ) : (
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] text-emerald-400">
                      Replied
                    </span>
                  )}
                </div>
              </div>
              {r.orderRef && (
                <div className="font-mono text-[10px] text-[#9E988E]">Order Ref: {r.orderRef}</div>
              )}
              <p className="text-xs text-[#C8C2B8] leading-relaxed">{r.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
