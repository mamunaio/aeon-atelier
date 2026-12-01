'use client'

import { useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronRight,
  Clock,
  CreditCard,
  Download,
  Layers,
  MessageSquare,
  Package,
  Printer,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react'
import { useConfig } from '../../store/config'
import { useOrders } from '../../store/orders'
import { useI18n } from '../../i18n'
import { PRODUCTS, bestSellers } from '../../data/products'
import { getProductDemoPhotos } from '../../data/productImages'
import { formatMoney } from '../../lib/format'
import { ObsidianSelect } from '../../components/ui/ObsidianSelect'
import { exportOrdersCsv } from './exportUtils'

type RangeKey = '7D' | '30D' | '90D'
type DataMode = 'blended' | 'live'
type RegionScope = 'ALL' | 'US' | 'SG' | 'MY' | 'BD' | 'EU' | 'CN'

const REGION_OPTIONS: Array<{
  code: RegionScope
  label: string
  currency: string
  countries: string[]
}> = [
  { code: 'ALL', label: 'All Regions', currency: 'USD', countries: [] },
  { code: 'BD', label: 'Bangladesh (BD)', currency: 'BDT', countries: ['bangladesh', 'bd'] },
  { code: 'MY', label: 'Malaysia (MY)', currency: 'MYR', countries: ['malaysia', 'my'] },
  { code: 'SG', label: 'Singapore (SG)', currency: 'SGD', countries: ['singapore', 'sg'] },
  { code: 'US', label: 'United States (US)', currency: 'USD', countries: ['united states', 'usa', 'us'] },
  { code: 'EU', label: 'Europe (EU)', currency: 'EUR', countries: ['europe', 'eu', 'uk', 'germany', 'france'] },
  { code: 'CN', label: 'China (CN)', currency: 'CNY', countries: ['china', 'cn'] },
]

const REGION_COLORS = ['#C6A87C', '#F2EFE9', '#E03E36', '#10B981', '#8E8880', '#52525B']

const REGIONAL_MIX = [
  { name: 'United States', code: 'US', value: 34 },
  { name: 'Singapore', code: 'SG', value: 22 },
  { name: 'Malaysia', code: 'MY', value: 18 },
  { name: 'Bangladesh', code: 'BD', value: 12 },
  { name: 'Europe', code: 'EU', value: 9 },
  { name: 'China', code: 'CN', value: 5 },
]

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function OverviewTab({
  inquiryCount,
  onNavigate,
}: {
  inquiryCount: number
  onNavigate: (tab: 'orders' | 'products' | 'inquiries' | 'printQueue') => void
}) {
  const { t } = useI18n()
  const { config } = useConfig()
  const { orders, quotes, advance } = useOrders()
  const [range, setRange] = useState<RangeKey>('30D')
  const [regionScope, setRegionScope] = useState<RegionScope>('ALL')
  const [dataMode, setDataMode] = useState<DataMode>('blended')
  const pointsCount = range === '7D' ? 7 : range === '30D' ? 12 : 18
  const activeRegionMeta = REGION_OPTIONS.find((r) => r.code === regionScope) ?? REGION_OPTIONS[0]
  const sym = regionScope === 'ALL' ? (config.currency || 'USD') : activeRegionMeta.currency
  const regionWeight =
    regionScope === 'ALL'
      ? 1
      : (REGIONAL_MIX.find((r) => r.code === regionScope)?.value ?? 10) / 100

  const filteredOrders = useMemo(() => {
    if (regionScope === 'ALL') return orders
    return orders.filter((o) => {
      const c = o.customer.country.trim().toLowerCase()
      return activeRegionMeta.countries.some((m) => c.includes(m))
    })
  }, [orders, regionScope, activeRegionMeta.countries])

  const trend = useMemo(() => {
    const rng = mulberry32(range === '7D' ? 41 : range === '30D' ? 77 : 109)
    let base = (range === '7D' ? 3200 : range === '30D' ? 8600 : 12400) * regionWeight
    return Array.from({ length: pointsCount }, (_, i) => {
      base += (rng() - 0.3) * (range === '7D' ? 700 : 1700) * regionWeight
      const demoRev = Math.max(Math.round(2400 * regionWeight), Math.round(base + rng() * 1800 * regionWeight))
      const demoOrdersN = Math.max(1, Math.round(demoRev / (95 + rng() * 35)))
      const liveSlice = dataMode === 'live' && i === pointsCount - 1
        ? filteredOrders.reduce((s, o) => s + o.total, 0)
        : 0
      return {
        label: range === '7D' ? `D${i + 1}` : `W${i + 1}`,
        revenue: dataMode === 'live' ? liveSlice : demoRev,
        orders: dataMode === 'live' ? (i === pointsCount - 1 ? filteredOrders.length : 0) : demoOrdersN,
      }
    })
  }, [pointsCount, range, regionWeight, dataMode, filteredOrders])

  const realRevenue = filteredOrders.reduce((s, o) => s + o.total, 0)
  const baseRevenue = dataMode === 'live' ? 0 : trend.reduce((s, w) => s + w.revenue, 0)
  const baseOrders = dataMode === 'live' ? 0 : trend.reduce((s, w) => s + w.orders, 0)
  const totalRevenue = baseRevenue + realRevenue
  const totalOrders = baseOrders + filteredOrders.length
  const aov = totalOrders ? Math.round(totalRevenue / totalOrders) : 0
  const bespokeOrders = filteredOrders.filter((o) =>
    o.items.some((it) => Boolean(it.customizationLabel || it.customization?.length || it.previewImage))
  )
  const bespokeOrdersCount = bespokeOrders.length
  const rtwOrders = filteredOrders.filter(
    (o) => !o.items.some((it) => Boolean(it.customizationLabel || it.customization?.length || it.previewImage))
  )
  const liveBespokeAov = bespokeOrdersCount
    ? Math.round(bespokeOrders.reduce((s, o) => s + o.total, 0) / bespokeOrdersCount)
    : 0
  const liveRtwAov = rtwOrders.length
    ? Math.round(rtwOrders.reduce((s, o) => s + o.total, 0) / rtwOrders.length)
    : 0
  const bespokeSharePct =
    dataMode === 'live'
      ? filteredOrders.length
        ? Math.round((bespokeOrdersCount / filteredOrders.length) * 100)
        : 0
      : 38
  const bespokeAovDisplay = dataMode === 'live' ? liveBespokeAov : Math.round(aov * 1.24)
  const rtwAovDisplay = dataMode === 'live' ? liveRtwAov : Math.round(aov * 0.86)

  const customerMap = new Map<string, number>()
  filteredOrders.forEach((o) => {
    const key = (o.customer.email || o.customer.phone || o.customer.name).trim().toLowerCase()
    customerMap.set(key, (customerMap.get(key) ?? 0) + 1)
  })
  const uniqueCustomers = customerMap.size
  const repeatCustomers = Array.from(customerMap.values()).filter((c) => c > 1).length
  const liveRepeatRate = uniqueCustomers ? Math.round((repeatCustomers / uniqueCustomers) * 100) : 0
  const fulfilledCount = filteredOrders.filter(
    (o) => o.status === 'shipped' || o.status === 'out_for_delivery' || o.status === 'delivered'
  ).length
  const liveSlaPct = filteredOrders.length
    ? Math.round((fulfilledCount / filteredOrders.length) * 100)
    : 100

  // Step 4: TaioMei Atelier Intelligence calculations
  const pipelineStages = useMemo(() => {
    const stages = [
      { key: 'placed', statuses: ['placed'], label: 'Placed (Awaiting)', demoPct: 0.06, bar: 'bg-amber-400' },
      { key: 'confirmed', statuses: ['confirmed'], label: 'Confirmed', demoPct: 0.14, bar: 'bg-[#C6A87C]' },
      { key: 'processing', statuses: ['processing', 'packed'], label: 'Tailoring & Packed', demoPct: 0.18, bar: 'bg-violet-400' },
      { key: 'shipped', statuses: ['shipped', 'out_for_delivery'], label: 'Shipped & Transit', demoPct: 0.24, bar: 'bg-sky-400' },
      { key: 'delivered', statuses: ['delivered'], label: 'Delivered', demoPct: 0.38, bar: 'bg-emerald-400' },
    ] as const

    const raw = stages.map((st) => {
      const liveCount = filteredOrders.filter((o) =>
        (st.statuses as readonly string[]).includes(o.status)
      ).length
      const demoCount = dataMode === 'live' ? 0 : Math.round(baseOrders * st.demoPct)
      return { ...st, count: liveCount + demoCount }
    })
    const sum = raw.reduce((s, x) => s + x.count, 0)
    return raw.map((x) => ({
      ...x,
      pct: sum ? Math.round((x.count / sum) * 100) : 0,
    }))
  }, [filteredOrders, dataMode, baseOrders])

  const { topStudioFabric, topStudioColor } = useMemo(() => {
    if (dataMode === 'blended' && bespokeOrders.length === 0) {
      return { topStudioFabric: 'Pima Cotton (42%)', topStudioColor: 'Obsidian' }
    }
    const fabricCounts = new Map<string, number>()
    const colorCounts = new Map<string, number>()
    bespokeOrders.forEach((o) =>
      o.items.forEach((it) => {
        if (it.fabric) fabricCounts.set(it.fabric, (fabricCounts.get(it.fabric) ?? 0) + it.qty)
        if (it.colorName) colorCounts.set(it.colorName, (colorCounts.get(it.colorName) ?? 0) + it.qty)
      })
    )
    const bestFab = Array.from(fabricCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0]
    const bestCol = Array.from(colorCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0]
    return {
      topStudioFabric: bestFab ?? (dataMode === 'live' ? 'No bespoke data' : 'Pima Cotton (42%)'),
      topStudioColor: bestCol ?? (dataMode === 'live' ? 'No bespoke data' : 'Obsidian'),
    }
  }, [bespokeOrders, dataMode])

  const paymentChannels = useMemo(() => {
    const liveCard = filteredOrders.filter((o) => /card|stripe|visa|master/i.test(o.payment)).length
    const liveWallet = filteredOrders.filter((o) => /wallet|bkash|nagad|ssl|grab|tng/i.test(o.payment)).length
    const liveCod = Math.max(0, filteredOrders.length - liveCard - liveWallet)

    const cardCount = liveCard + (dataMode === 'live' ? 0 : Math.round(baseOrders * 0.54))
    const walletCount = liveWallet + (dataMode === 'live' ? 0 : Math.round(baseOrders * 0.28))
    const codCount = liveCod + (dataMode === 'live' ? 0 : Math.round(baseOrders * 0.18))
    const total = cardCount + walletCount + codCount

    return [
      { label: 'Card / Stripe', count: cardCount, pct: total ? Math.round((cardCount / total) * 100) : 0, bar: 'bg-[#C6A87C]' },
      { label: 'Mobile Wallet / SSL', count: walletCount, pct: total ? Math.round((walletCount / total) * 100) : 0, bar: 'bg-emerald-400' },
      { label: 'Cash on Delivery', count: codCount, pct: total ? Math.round((codCount / total) * 100) : 0, bar: 'bg-[#8E8880]' },
    ]
  }, [filteredOrders, dataMode, baseOrders])

  const cancelRatePct = useMemo(() => {
    if (dataMode === 'blended') return '0.9%'
    if (!filteredOrders.length) return '0.0%'
    const cancelled = filteredOrders.filter((o) => o.status === 'cancelled').length
    return `${((cancelled / filteredOrders.length) * 100).toFixed(1)}%`
  }, [filteredOrders, dataMode])

  const openRequests = quotes.filter((q) => q.status === 'new').length + inquiryCount
  const pendingOrdersCount = filteredOrders.filter((o) => o.status === 'placed').length
  const printQueueCount = filteredOrders.filter(
    (o) =>
      o.status !== 'delivered' &&
      o.status !== 'cancelled' &&
      o.items.some((it) => Boolean(it.customizationLabel || it.customization?.length || it.previewImage))
  ).length
  const lowStockCount = useMemo(
    () => PRODUCTS.filter((p) => p.stock !== 'in_stock' || (p.stockCount ?? 0) <= 10).length,
    []
  )

  const urgentItems = [
    {
      key: 'pending',
      label: 'Pending Orders',
      count: pendingOrdersCount,
      hint: pendingOrdersCount > 0 ? 'Awaiting confirmation' : 'All orders confirmed',
      icon: Clock,
      tone: pendingOrdersCount > 0 ? 'amber' : 'clear',
      tab: 'orders' as const,
    },
    {
      key: 'print',
      label: '3D Print Queue',
      count: printQueueCount,
      hint: printQueueCount > 0 ? 'Bespoke jobs active' : 'Queue is clear',
      icon: Printer,
      tone: printQueueCount > 0 ? 'gold' : 'clear',
      tab: 'printQueue' as const,
    },
    {
      key: 'stock',
      label: 'Stock Alerts',
      count: lowStockCount,
      hint: lowStockCount > 0 ? 'Low or out of stock' : 'Catalog healthy',
      icon: AlertTriangle,
      tone: lowStockCount > 0 ? 'crimson' : 'clear',
      tab: 'products' as const,
    },
    {
      key: 'care',
      label: 'Client Care',
      count: openRequests,
      hint: openRequests > 0 ? 'New quotes & inquiries' : 'Inbox clear',
      icon: MessageSquare,
      tone: openRequests > 0 ? 'amber' : 'clear',
      tab: 'inquiries' as const,
    },
  ]

  const topProducts = bestSellers(5)

  return (
    <div className="space-y-6">
      {/* Executive Header + Command Bar */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#C6A87C]">
            Executive Overview · {dataMode === 'live' ? 'Live Telemetry Only' : 'Blended Telemetry'}
            {regionScope !== 'ALL' ? ` · ${regionScope}` : ''}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#F2EFE9] mt-1">
            Atelier Performance
          </h1>
        </div>

        {/* Command Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Region Scope */}
          <div className="w-[180px]">
            <ObsidianSelect
              value={activeRegionMeta.label}
              onChange={(label) => {
                const found = REGION_OPTIONS.find((r) => r.label === label)
                if (found) setRegionScope(found.code)
              }}
              options={REGION_OPTIONS.map((r) => r.label)}
            />
          </div>

          {/* Demo + Live vs Live Only */}
          <div
            className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#0B0B0F] p-1"
            role="group"
            aria-label="Data mode"
          >
            <button
              type="button"
              onClick={() => setDataMode('blended')}
              className={`px-3 py-1 rounded-full font-mono text-[11px] transition cursor-pointer ${
                dataMode === 'blended'
                  ? 'bg-[#C6A87C] text-[#09090B] font-semibold'
                  : 'text-[#8E8880] hover:text-[#F2EFE9]'
              }`}
            >
              Demo + Live
            </button>
            <button
              type="button"
              onClick={() => setDataMode('live')}
              className={`px-3 py-1 rounded-full font-mono text-[11px] transition cursor-pointer ${
                dataMode === 'live'
                  ? 'bg-emerald-500 text-[#09090B] font-semibold'
                  : 'text-[#8E8880] hover:text-[#F2EFE9]'
              }`}
            >
              Live Only
            </button>
          </div>

          {/* Timeframe */}
          <div className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#0B0B0F] p-1">
            {(['7D', '30D', '90D'] as RangeKey[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1 rounded-full font-mono text-[11px] transition cursor-pointer ${
                  range === r
                    ? 'bg-[#F2EFE9] text-[#09090B] font-semibold'
                    : 'text-[#8E8880] hover:text-[#F2EFE9]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {/* Quick Export */}
          <button
            type="button"
            onClick={() => exportOrdersCsv(filteredOrders, sym)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0B0B0F] px-3.5 py-2 font-mono text-[11px] text-[#F2EFE9] hover:border-[#C6A87C]/50 hover:text-[#C6A87C] transition cursor-pointer"
          >
            <Download size={13} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Urgent Action Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {urgentItems.map((item) => {
          const Icon = item.icon
          const toneStyle =
            item.tone === 'crimson'
              ? 'border-[#E03E36]/30 bg-[#E03E36]/[0.06] hover:border-[#E03E36]/55'
              : item.tone === 'gold'
              ? 'border-[#C6A87C]/30 bg-[#C6A87C]/[0.06] hover:border-[#C6A87C]/55'
              : item.tone === 'amber'
              ? 'border-amber-400/25 bg-amber-400/[0.05] hover:border-amber-400/50'
              : 'border-white/[0.08] bg-[#0B0B0F] hover:border-white/20'

          const badgeColor =
            item.tone === 'crimson'
              ? 'text-[#E03E36] bg-[#E03E36]/15'
              : item.tone === 'gold'
              ? 'text-[#C6A87C] bg-[#C6A87C]/15'
              : item.tone === 'amber'
              ? 'text-amber-300 bg-amber-400/15'
              : 'text-emerald-400 bg-emerald-400/10'

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onNavigate(item.tab)}
              className={`group flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition cursor-pointer ${toneStyle}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`h-9 w-9 rounded-xl grid place-items-center shrink-0 ${badgeColor}`}>
                  <Icon size={16} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-semibold text-[#F2EFE9] tabular-nums">
                      {item.count}
                    </span>
                    <span className="text-xs font-medium text-[#F2EFE9] truncate">{item.label}</span>
                  </div>
                  <p className="text-[11px] text-[#8E8880] truncate">{item.hint}</p>
                </div>
              </div>
              <ChevronRight
                size={15}
                className="text-[#8E8880] group-hover:text-[#F2EFE9] group-hover:translate-x-0.5 transition shrink-0"
              />
            </button>
          )
        })}
      </div>

      {/* 4 Executive KPI Bento Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Gross Revenue"
          value={formatMoney(totalRevenue, sym)}
          delta={dataMode === 'live' ? 'Live' : '+18.4%'}
          sub={
            dataMode === 'live'
              ? `${filteredOrders.length} live MongoDB orders`
              : `Live ${formatMoney(realRevenue, sym)} · Baseline ${formatMoney(baseRevenue, sym)}`
          }
          icon={TrendingUp}
          accent="gold"
        />
        <KpiCard
          label="Total Orders"
          value={totalOrders.toLocaleString()}
          delta={dataMode === 'live' ? 'Live' : '+12.1%'}
          sub={`${bespokeSharePct}% 3D Bespoke · Avg Dispatch 24h`}
          icon={ShoppingBag}
          accent="emerald"
        />
        <KpiCard
          label="Average Order Value"
          value={formatMoney(aov, sym)}
          delta={dataMode === 'live' ? `${bespokeOrdersCount} bespoke` : '+6.2%'}
          sub={`Bespoke ${formatMoney(bespokeAovDisplay, sym)} · RTW ${formatMoney(rtwAovDisplay, sym)}`}
          icon={Layers}
          accent="gold"
        />
        <KpiCard
          label="Repeat Client & SLA"
          value={dataMode === 'live' ? `${liveRepeatRate}%` : '34.8%'}
          delta={dataMode === 'live' ? `${liveSlaPct}% SLA` : '+4.6%'}
          sub={
            dataMode === 'live'
              ? `${uniqueCustomers} unique ${uniqueCustomers === 1 ? 'client' : 'clients'} · ${fulfilledCount} fulfilled`
              : `98.4% On-time DDP · ${uniqueCustomers || 814} ${uniqueCustomers === 1 ? 'client' : 'clients'}`
          }
          icon={Users}
          accent="emerald"
        />
      </div>

      {/* Primary Analytics Bento: 8 + 4 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Revenue Velocity */}
        <div className="lg:col-span-8 rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-base font-medium text-[#F2EFE9]">
                Revenue &amp; Order Velocity
              </h2>
              <p className="text-xs text-[#8E8880] mt-0.5">
                Blended {range} revenue trajectory across all global storefronts
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-mono text-[#8E8880]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#C6A87C]" /> Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#E03E36]" /> Orders
              </span>
            </div>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="taioGoldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C6A87C" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#C6A87C" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#8E8880', fontSize: 11 }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#8E8880', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B0B0F',
                    border: '1px solid rgba(255,255,255,0.14)',
                    borderRadius: '12px',
                    color: '#F2EFE9',
                    fontSize: '12px',
                    boxShadow: '0 16px 40px rgba(0,0,0,0.75)',
                  }}
                  itemStyle={{ color: '#F2EFE9' }}
                  labelStyle={{ color: '#C6A87C', marginBottom: '2px' }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#C6A87C"
                  strokeWidth={2}
                  fill="url(#taioGoldGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Regional Revenue Mix */}
        <div className="lg:col-span-4 rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-medium text-[#F2EFE9]">
              Regional Market Share
            </h2>
            <p className="text-xs text-[#8E8880] mt-0.5">Geo-IP localized storefront demand</p>
          </div>

          <div className="h-[170px] w-full my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={REGIONAL_MIX}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={72}
                  paddingAngle={3}
                  stroke="none"
                  isAnimationActive={false}
                >
                  {REGIONAL_MIX.map((entry, idx) => (
                    <Cell key={entry.code} fill={REGION_COLORS[idx % REGION_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [`${value ?? 0}%`, String(name ?? '')]}
                  contentStyle={{
                    backgroundColor: '#0B0B0F',
                    border: '1px solid rgba(255,255,255,0.14)',
                    borderRadius: '12px',
                    color: '#F2EFE9',
                    fontSize: '12px',
                    boxShadow: '0 16px 40px rgba(0,0,0,0.75)',
                  }}
                  itemStyle={{ color: '#F2EFE9', fontWeight: 500 }}
                  labelStyle={{ color: '#C6A87C' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs pt-2 border-t border-white/[0.06]">
            {REGIONAL_MIX.map((r, idx) => (
              <div key={r.code} className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[#9E988E] truncate">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: REGION_COLORS[idx % REGION_COLORS.length] }}
                  />
                  {r.code}
                </span>
                <span className="font-mono text-[#F2EFE9] tabular-nums">{r.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* TaioMei Atelier Intelligence: 3-Column Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 1. Order Pipeline Funnel */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-medium text-[#F2EFE9]">
                Order Pipeline Funnel
              </h2>
              <p className="text-xs text-[#8E8880] mt-0.5">Live stage distribution &amp; bottlenecks</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="inline-flex items-center gap-1 text-[11px] text-[#C6A87C] hover:text-[#F2EFE9] transition cursor-pointer shrink-0"
            >
              Orders <ArrowUpRight size={12} />
            </button>
          </div>

          <div className="space-y-3">
            {pipelineStages.map((st) => (
              <div key={st.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#9E988E]">{st.label}</span>
                  <span className="font-mono text-[#F2EFE9] tabular-nums">
                    {st.count.toLocaleString()} <span className="text-[#6E6860]">({st.pct}%)</span>
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${st.bar}`}
                    style={{ width: `${Math.max(st.pct, st.count > 0 ? 4 : 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2. 3D Bespoke Studio vs RTW Mix */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-medium text-[#F2EFE9] flex items-center gap-1.5">
                <Sparkles size={14} className="text-[#C6A87C]" />
                3D Bespoke vs RTW
              </h2>
              <p className="text-xs text-[#8E8880] mt-0.5">Custom studio share &amp; top materials</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('printQueue')}
              className="inline-flex items-center gap-1 text-[11px] text-[#C6A87C] hover:text-[#F2EFE9] transition cursor-pointer shrink-0"
            >
              3D Queue <ArrowUpRight size={12} />
            </button>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#C6A87C] font-medium">3D Bespoke · {bespokeSharePct}%</span>
              <span className="text-[#9E9880]">Ready-to-Wear · {100 - bespokeSharePct}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white/[0.08] overflow-hidden flex">
              <div
                className="h-full bg-[#C6A87C] transition-all duration-500"
                style={{ width: `${bespokeSharePct}%` }}
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-white/[0.06] text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#8E8880]">Top Studio Fabric</span>
              <span className="font-medium text-[#F2EFE9]">{topStudioFabric}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8E8880]">Top Colorway</span>
              <span className="font-medium text-[#F2EFE9]">{topStudioColor}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8E8880]">Active Print Jobs</span>
              <span className="font-mono text-[#C6A87C] tabular-nums">{printQueueCount} queued</span>
            </div>
          </div>
        </div>

        {/* 3. Payment & Channel Breakdown */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-medium text-[#F2EFE9] flex items-center gap-1.5">
                <CreditCard size={14} className="text-[#C6A87C]" />
                Payment &amp; Channel Mix
              </h2>
              <p className="text-xs text-[#8E8880] mt-0.5">Checkout settlement distribution</p>
            </div>
            <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
              DDP Insured
            </span>
          </div>

          <div className="space-y-3">
            {paymentChannels.map((ch) => (
              <div key={ch.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#9E988E]">{ch.label}</span>
                  <span className="font-mono text-[#F2EFE9] tabular-nums">
                    {ch.pct}% <span className="text-[#6E6860]">({ch.count.toLocaleString()})</span>
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${ch.bar}`}
                    style={{ width: `${Math.max(ch.pct, ch.count > 0 ? 4 : 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] text-xs">
            <span className="text-[#8E8880]">Refund / Cancel Rate</span>
            <span className="font-mono text-emerald-300 tabular-nums">{cancelRatePct}</span>
          </div>
        </div>
      </div>

      {/* Operations Bento: 7 + 5 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Live Fulfillment Queue */}
        <div className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-medium text-[#F2EFE9]">
                Live Fulfillment Queue
              </h2>
              <p className="text-xs text-[#8E8880] mt-0.5">
                Recent MongoDB orders ready for dispatch progression
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="inline-flex items-center gap-1 text-xs text-[#C6A87C] hover:text-[#F2EFE9] transition cursor-pointer"
            >
              All Orders <ArrowUpRight size={13} />
            </button>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-8 text-center">
              <Package size={24} className="mx-auto text-[#8E8880] mb-2" />
              <p className="text-xs text-[#8E8880]">
                {regionScope === 'ALL'
                  ? 'No live orders placed yet. New checkouts appear here immediately.'
                  : `No live orders found for ${activeRegionMeta.label}.`}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredOrders.slice(0, 5).map((o) => {
                const isBespoke = o.items.some((it) =>
                  Boolean(it.customizationLabel || it.customization?.length || it.previewImage)
                )
                const units = o.items.reduce((s, it) => s + it.qty, 0)
                return (
                  <div
                    key={o.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 hover:border-white/15 transition"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold text-[#C6A87C]">{o.id}</span>
                        <span className="text-xs text-[#F2EFE9] truncate">{o.customer.name}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider border ${
                            isBespoke
                              ? 'border-[#C6A87C]/35 bg-[#C6A87C]/10 text-[#C6A87C]'
                              : 'border-white/10 bg-white/[0.04] text-[#9E988E]'
                          }`}
                        >
                          {isBespoke ? '3D Bespoke' : 'RTW'}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#8E8880] mt-0.5">
                        {o.customer.country} · {units} {units === 1 ? 'unit' : 'units'} · {o.payment} ·{' '}
                        {formatMoney(o.total, sym)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] uppercase text-[#F2EFE9]">
                        {t(`status.${o.status}`)}
                      </span>
                      {o.status !== 'delivered' && o.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => advance(o.id)}
                          className="rounded-full bg-[#F2EFE9] px-2.5 py-1 text-[10px] font-semibold text-[#09090B] hover:bg-[#E03E36] hover:text-white transition cursor-pointer inline-flex items-center gap-0.5"
                        >
                          Advance <ChevronRight size={11} />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Top Performing Silhouettes */}
        <div className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-medium text-[#F2EFE9]">
                Top Silhouettes
              </h2>
              <p className="text-xs text-[#8E8880] mt-0.5">Highest velocity catalog pieces</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="inline-flex items-center gap-1 text-xs text-[#C6A87C] hover:text-[#F2EFE9] transition cursor-pointer"
            >
              Catalog <ArrowUpRight size={13} />
            </button>
          </div>

          <div className="space-y-2.5">
            {topProducts.map((p, idx) => {
              const liveSold = filteredOrders.reduce(
                (s, o) =>
                  s + o.items.filter((it) => it.productId === p.id).reduce((q, it) => q + it.qty, 0),
                0
              )
              const soldDisplay = dataMode === 'live' ? liveSold : liveSold + (5 - idx) * 28 + 42
              const stockCount = p.stockCount ?? 0
              const stockTone =
                p.stock === 'out_of_stock'
                  ? { dot: 'bg-[#E03E36]', text: 'text-[#E03E36]', label: 'Out' }
                  : p.stock === 'made_on_request' || stockCount <= 10
                  ? { dot: 'bg-amber-400', text: 'text-amber-300', label: `Low (${stockCount})` }
                  : { dot: 'bg-emerald-400', text: 'text-emerald-400', label: `In Stock (${stockCount})` }

              return (
                <div
                  key={p.id}
                  className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-2.5 hover:border-white/15 transition"
                >
                  <div className="relative h-11 w-10 rounded-lg overflow-hidden bg-[#141418] border border-white/10 shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getProductDemoPhotos(p.kind, 0)[0]}
                      alt={p.name}
                      className="h-full w-full object-cover brightness-90 contrast-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/15" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-[#F2EFE9] truncate">{p.name}</div>
                    <div className="text-[11px] font-mono text-[#8E8880]">
                      {formatMoney(p.price, sym)} · {soldDisplay} sold · ★ {p.rating}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[10px] font-mono uppercase shrink-0 ${stockTone.text}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${stockTone.dot}`} />
                    {stockTone.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

function KpiCard({
  label,
  value,
  delta,
  sub,
  icon: Icon,
  accent,
}: {
  label: string
  value: string
  delta: string
  sub: string
  icon: typeof TrendingUp
  accent: 'gold' | 'emerald' | 'crimson'
}) {
  const badgeCls =
    accent === 'emerald'
      ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
      : accent === 'crimson'
      ? 'text-[#E03E36] border-[#E03E36]/30 bg-[#E03E36]/10'
      : 'text-[#C6A87C] border-[#C6A87C]/30 bg-[#C6A87C]/10'

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-5 hover:border-[#C6A87C]/35 transition-colors">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8E8880]">
          {label}
        </span>
        <div className="h-8 w-8 rounded-xl border border-white/10 bg-white/[0.03] grid place-items-center">
          <Icon size={14} className="text-[#C6A87C]" />
        </div>
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <div className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#F2EFE9] tabular-nums">
          {value}
        </div>
        <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${badgeCls}`}>
          {delta}
        </span>
      </div>
      <div className="mt-2 text-[11px] text-[#8E8880]">{sub}</div>
    </div>
  )
}
