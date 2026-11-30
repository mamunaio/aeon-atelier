'use client'

import { useState } from 'react'
import { ExternalLink, Globe, History, Save } from 'lucide-react'
import { Link } from '../../lib/router'
import { REGION_MAP, SUPPORTED_REGIONS, type RegionCode, type RegionConfig } from '../../data/regions'
import { useUI } from '../../store/ui'

export interface AuditEntry {
  id: string
  action: string
  at: string
  actor: string
}

export function GeoCampaignsTab({ onAction }: { onAction?: (msg: string) => void }) {
  const { pushToast } = useUI()
  const [regions, setRegions] = useState<Record<RegionCode, RegionConfig>>(() => {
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

  const updateField = (code: RegionCode, field: keyof RegionConfig, value: string) => {
    setRegions((prev) => ({
      ...prev,
      [code]: { ...prev[code], [field]: value },
    }))
  }

  const saveAll = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('taiomei.regionOverrides', JSON.stringify(regions))
    }
    pushToast({ kind: 'success', title: 'Geo-IP campaigns saved' })
    onAction?.('Updated Geo-IP regional campaigns')
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6A87C]">
            Localization · 7 Active Markets
          </p>
          <h1 className="font-display text-2xl font-medium text-[#F2EFE9] mt-1">
            Geo-IP Regional Campaigns
          </h1>
          <p className="text-xs text-[#8E8880] mt-1">
            Manage regional promo codes, cultural offers, and DDP delivery highlights
          </p>
        </div>
        <button type="button" onClick={saveAll} className="btn-primary btn-sm text-xs cursor-pointer">
          <Save size={13} /> Save Campaigns
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {SUPPORTED_REGIONS.map((code) => {
          const r = regions[code]
          return (
            <div
              key={code}
              className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.06]">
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
                <Link
                  to={`/${r.code}`}
                  className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] text-[#9E988E] hover:text-[#F2EFE9] transition"
                >
                  <Globe size={11} /> Preview <ExternalLink size={10} />
                </Link>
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
          Chronological record of console actions during this session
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
