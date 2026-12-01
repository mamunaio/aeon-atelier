'use client'

import { useEffect, useState } from 'react'
import { ExternalLink, Globe, History, RotateCcw, Save, Trash2 } from 'lucide-react'
import { Link } from '../../lib/router'
import { REGION_MAP, SUPPORTED_REGIONS, type RegionCode, type RegionConfig } from '../../data/regions'
import { useUI } from '../../store/ui'

export interface AuditEntry {
  id: string
  action: string
  at: string
  actor: string
}

type GeoRegionItem = RegionConfig & { active?: boolean; deleted?: boolean }
type GeoMap = Record<RegionCode, GeoRegionItem>

export function GeoCampaignsTab({ onAction }: { onAction?: (msg: string) => void }) {
  const { pushToast } = useUI()
  const [regions, setRegions] = useState<GeoMap>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('taiomei.regionOverrides')
        if (raw) return { ...REGION_MAP, ...JSON.parse(raw) }
      } catch {
        // ignore
      }
    }
    return REGION_MAP
  })

  useEffect(() => {
    fetch('/api/config', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d: { ok?: boolean; regionOverrides?: Partial<GeoMap> | null }) => {
        if (d.ok && d.regionOverrides) {
          setRegions({ ...REGION_MAP, ...d.regionOverrides } as GeoMap)
        }
      })
      .catch(() => {})
  }, [])

  const persistRegions = async (next: GeoMap, toastTitle: string, logMsg: string) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('taiomei.regionOverrides', JSON.stringify(next))
    }
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ regionOverrides: next }),
      })
      if (!res.ok) throw new Error('Failed')
      pushToast({ kind: 'success', title: toastTitle })
    } catch {
      pushToast({ kind: 'info', title: 'Saved locally (MongoDB unreachable)' })
    }
    onAction?.(logMsg)
  }

  const updateField = (code: RegionCode, field: keyof RegionConfig, value: string) => {
    setRegions((prev) => ({
      ...prev,
      [code]: { ...prev[code], [field]: value },
    }))
  }

  const toggleActive = (code: RegionCode) => {
    const nextActive = regions[code]?.active === false
    const next: GeoMap = {
      ...regions,
      [code]: { ...regions[code], active: nextActive },
    }
    setRegions(next)
    void persistRegions(
      next,
      `${regions[code].country} campaign ${nextActive ? 'activated' : 'paused'}`,
      `${nextActive ? 'Activated' : 'Paused'} Geo campaign for ${regions[code].country}`
    )
  }

  const deleteRegion = (code: RegionCode) => {
    const next: GeoMap = {
      ...regions,
      [code]: { ...regions[code], deleted: true, active: false },
    }
    setRegions(next)
    void persistRegions(
      next,
      `${regions[code].country} campaign deleted`,
      `Deleted Geo campaign for ${regions[code].country}`
    )
  }

  const restoreDefaults = () => {
    setRegions(REGION_MAP)
    void persistRegions(REGION_MAP, 'Default regional campaigns restored', 'Restored default Geo campaigns')
  }

  const saveAll = () => {
    void persistRegions(regions, 'Geo-IP campaigns saved to MongoDB', 'Updated Geo-IP regional campaigns')
  }

  const visibleCodes = SUPPORTED_REGIONS.filter((c) => !regions[c]?.deleted)
  const activeCount = visibleCodes.filter((c) => regions[c]?.active !== false).length
  const hasDeleted = visibleCodes.length < SUPPORTED_REGIONS.length

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6A87C]">
            Localization · {activeCount} Active {activeCount === 1 ? 'Market' : 'Markets'}
          </p>
          <h1 className="font-display text-2xl font-medium text-[#F2EFE9] mt-1">
            Geo-IP Regional Campaigns
          </h1>
          <p className="text-xs text-[#8E8880] mt-1">
            Manage regional promo codes, cultural offers, and DDP delivery highlights
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasDeleted && (
            <button type="button" onClick={restoreDefaults} className="btn-ghost btn-sm text-xs cursor-pointer">
              <RotateCcw size={13} /> Restore Defaults
            </button>
          )}
          <button type="button" onClick={saveAll} className="btn-primary btn-sm text-xs cursor-pointer">
            <Save size={13} /> Save Campaigns
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {visibleCodes.map((code) => {
          const r = regions[code]
          const isActive = r.active !== false
          return (
            <div
              key={code}
              className={`rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-5 space-y-3 transition-opacity ${
                isActive ? '' : 'opacity-60'
              }`}
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.06] flex-wrap">
                <div className="flex items-center gap-2.5">
                  <span className="h-8 w-8 rounded-xl border border-[#C6A87C]/35 bg-[#C6A87C]/10 grid place-items-center font-mono text-xs font-semibold text-[#C6A87C] uppercase">
                    {r.label}
                  </span>
                  <div>
                    <div className="text-sm font-medium text-[#F2EFE9]">{r.country}</div>
                    <div className="font-mono text-[10px] text-[#8E8880]">
                      /{r.code} · {r.currency}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleActive(code)}
                    className={`text-[11px] px-2.5 py-1 rounded-full border cursor-pointer transition ${
                      isActive
                        ? 'text-emerald-300 border-emerald-400/30 bg-emerald-400/10'
                        : 'text-[#8E8880] border-white/15 bg-white/[0.03]'
                    }`}
                  >
                    {isActive ? 'Active' : 'Off'}
                  </button>
                  <Link
                    to={`/${r.code}`}
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-[#9E988E] hover:text-[#F2EFE9] transition"
                  >
                    <Globe size={11} /> Preview <ExternalLink size={10} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => deleteRegion(code)}
                    className="h-7 w-7 grid place-items-center rounded-lg text-[#8E8880] hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer transition"
                    title={`Delete ${r.country} campaign`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="label">Promo Code</label>
                  <input
                    value={r.promoCode}
                    onChange={(e) => updateField(code, 'promoCode', e.target.value.toUpperCase())}
                    className="input !py-2 text-xs font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="label">Delivery Highlight</label>
                  <input
                    value={r.deliveryHighlight}
                    onChange={(e) => updateField(code, 'deliveryHighlight', e.target.value)}
                    className="input !py-2 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Local Offer Banner</label>
                  <input
                    value={r.localOffer}
                    onChange={(e) => updateField(code, 'localOffer', e.target.value)}
                    className="input !py-2 text-xs"
                  />
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function AuditLogTab({ logs }: { logs: AuditEntry[] }) {
  return (
    <div className="space-y-5">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6A87C]">
          Security &amp; Governance
        </p>
        <h1 className="font-display text-2xl font-medium text-[#F2EFE9] mt-1">
          Admin Activity Audit Log
        </h1>
        <p className="text-xs text-[#8E8880] mt-1">
          Persistent MongoDB trail of executive console actions
        </p>
      </div>

      <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] divide-y divide-white/[0.06]">
        {logs.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#8E8880]">
            <History size={24} className="mx-auto text-[#8E8880] mb-2" />
            No admin actions recorded yet.
          </div>
        ) : (
          logs.map((entry) => (
            <div key={entry.id} className="flex items-center justify-between gap-4 px-5 py-3.5 text-xs">
              <div className="flex items-center gap-3 min-w-0">
                <span className="h-2 w-2 rounded-full bg-[#C6A87C] shrink-0" />
                <span className="text-[#F2EFE9] truncate">{entry.action}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0 font-mono text-[10px] text-[#8E8880]">
                <span>{entry.actor}</span>
                <span>
                  {new Date(entry.at).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
