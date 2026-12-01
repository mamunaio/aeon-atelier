import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Order, OrderStatus, EventQuoteRequest } from '../types'

const FLOW: OrderStatus[] = [
  'placed',
  'confirmed',
  'processing',
  'packed',
  'shipped',
  'out_for_delivery',
  'delivered',
]

interface OrderState {
  orders: Order[]
  quotes: EventQuoteRequest[]
  guestOrderCount: number

  createOrder: (o: Omit<Order, 'id' | 'status' | 'timeline' | 'placedAt'>) => Order
  advance: (id: string) => void
  setStatus: (id: string, status: OrderStatus) => void
  cancel: (id: string) => void
  addQuote: (q: Omit<EventQuoteRequest, 'id' | 'createdAt' | 'status'>) => EventQuoteRequest
  setQuoteStatus: (id: string, status: EventQuoteRequest['status']) => void
  syncFromServer: () => Promise<void>
}

function orderNumber(seq: number): string {
  return `TM-${(100000 + seq).toString()}`
}

function postJson(url: string, body: unknown, method: 'POST' | 'PATCH' = 'POST') {
  if (typeof window === 'undefined') return
  fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => {
    // keep optimistic local state if offline
  })
}

export const useOrders = create<OrderState>()(
  persist(
    (set, get) => ({
      orders: [],
      quotes: [],
      guestOrderCount: 0,

      createOrder: (o) => {
        const seq = get().orders.length + 1
        const now = new Date().toISOString()
        const order: Order = {
          ...o,
          id: orderNumber(seq),
          status: 'placed',
          placedAt: now,
          timeline: [{ status: 'placed', at: now, note: 'Order received' }],
        }
        set((s) => ({
          orders: [order, ...s.orders],
          guestOrderCount: o.guest ? s.guestOrderCount + 1 : s.guestOrderCount,
        }))
        postJson('/api/orders', order, 'POST')
        return order
      },

      advance: (id) =>
        set((s) => ({
          orders: s.orders.map((o) => {
            if (o.id !== id) return o
            const idx = FLOW.indexOf(o.status)
            if (idx < 0 || idx >= FLOW.length - 1) return o
            const next = FLOW[idx + 1]
            const updated: Order = {
              ...o,
              status: next,
              timeline: [...o.timeline, { status: next, at: new Date().toISOString() }],
            }
            postJson('/api/orders', { id, status: next, timeline: updated.timeline }, 'PATCH')
            return updated
          }),
        })),

      setStatus: (id, status) =>
        set((s) => ({
          orders: s.orders.map((o) => {
            if (o.id !== id) return o
            const updated: Order = {
              ...o,
              status,
              timeline: [...o.timeline, { status, at: new Date().toISOString() }],
            }
            postJson('/api/orders', { id, status, timeline: updated.timeline }, 'PATCH')
            return updated
          }),
        })),

      cancel: (id) =>
        set((s) => ({
          orders: s.orders.map((o) => {
            if (o.id !== id) return o
            const updated: Order = {
              ...o,
              status: 'cancelled',
              timeline: [
                ...o.timeline,
                { status: 'cancelled', at: new Date().toISOString(), note: 'Order cancelled' },
              ],
            }
            postJson(
              '/api/orders',
              { id, status: 'cancelled', timeline: updated.timeline },
              'PATCH'
            )
            return updated
          }),
        })),

      addQuote: (q) => {
        const quote: EventQuoteRequest = {
          ...q,
          id: `Q-${(1000 + get().quotes.length + 1).toString()}`,
          createdAt: new Date().toISOString(),
          status: 'new',
        }
        set((s) => ({ quotes: [quote, ...s.quotes] }))
        postJson('/api/events', quote, 'POST')
        return quote
      },

      setQuoteStatus: (id, status) => {
        set((s) => ({ quotes: s.quotes.map((q) => (q.id === id ? { ...q, status } : q)) }))
        postJson('/api/events', { id, status }, 'PATCH')
      },

      syncFromServer: async () => {
        try {
          const [ordRes, evtRes] = await Promise.all([
            fetch('/api/orders'),
            fetch('/api/events'),
          ])
          const ordData = (await ordRes.json()) as { ok?: boolean; orders?: Order[] }
          const evtData = (await evtRes.json()) as { ok?: boolean; quotes?: EventQuoteRequest[] }
          set((s) => ({
            orders:
              ordData.ok && Array.isArray(ordData.orders) && ordData.orders.length > 0
                ? ordData.orders
                : s.orders,
            quotes:
              evtData.ok && Array.isArray(evtData.quotes) && evtData.quotes.length > 0
                ? evtData.quotes
                : s.quotes,
          }))
        } catch {
          // ignore network errors
        }
      },
    }),
    { name: 'taiomei.orders' }
  )
)

export { FLOW as ORDER_FLOW }
