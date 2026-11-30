'use client'

import { Download, ChevronRight, Wand2 } from 'lucide-react'
import { useOrders } from '../../store/orders'
import { useI18n } from '../../i18n'
import { getProductDemoPhotos } from '../../data/productImages'

export function PrintQueueTab({ onAction }: { onAction?: (msg: string) => void }) {
  const { t } = useI18n()
  const { orders, advance } = useOrders()

  const customJobs = orders.flatMap((order) =>
    order.items
      .filter((it) => Boolean(it.customizationLabel || it.customization?.length || it.previewImage))
      .map((item) => ({ order, item }))
  )

  return (
    <div className="space-y-5">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C6A87C]">
          Production · 3D Studio Queue
        </p>
        <h1 className="font-display text-2xl font-medium text-[#F2EFE9] mt-1">
          Bespoke Print &amp; Embroidery Queue
        </h1>
        <p className="text-xs text-[#8E8880] mt-1">
          {customJobs.length} custom garment jobs across active orders
        </p>
      </div>

      {customJobs.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-12 text-center">
          <Wand2 size={26} className="mx-auto text-[#C6A87C] mb-3" />
          <p className="text-sm text-[#F2EFE9]">No custom 3D print jobs in queue</p>
          <p className="text-xs text-[#8E8880] mt-1">
            Orders placed from the /customize 3D Studio will appear here with artwork previews.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {customJobs.map(({ order, item }) => {
            const imgSrc = item.previewImage || getProductDemoPhotos(item.kind, 0)[0]
            return (
              <div
                key={`${order.id}-${item.id}`}
                className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-4 flex flex-col justify-between gap-4"
              >
                <div className="flex gap-3.5">
                  <div className="h-24 w-20 rounded-xl border border-white/10 bg-[#141418] overflow-hidden shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imgSrc} alt={item.name} className="h-full w-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#C6A87C]">
                        {order.id}
                      </span>
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[9px] uppercase text-[#F2EFE9]">
                        {t(`status.${order.status}`)}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-[#F2EFE9] truncate mt-1">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-[#8E8880] mt-0.5">
                      {item.colorName} · Size {item.size} · ×{item.qty}
                    </div>
                    {item.customizationLabel && (
                      <div className="mt-1.5 text-[11px] font-mono text-[#E03E36] truncate">
                        {item.customizationLabel}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-white/[0.06]">
                  <a
                    href={imgSrc}
                    download={`${order.id}-${item.name.toLowerCase().replace(/\s+/g, '-')}.png`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.03] px-3 py-2 text-xs text-[#F2EFE9] hover:border-[#C6A87C]/50 transition"
                  >
                    <Download size={13} /> Artwork
                  </a>
                  {order.status !== 'delivered' && order.status !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={() => {
                        advance(order.id)
                        onAction?.(`Advanced print job ${order.id}`)
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-[#F2EFE9] px-3 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E03E36] hover:text-white transition cursor-pointer"
                    >
                      Next Stage <ChevronRight size={13} />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
