import { getDb } from './mongodb'
import { PRODUCTS } from '../data/products'
import { sendLowStockAlertEmail } from './mailer'
import type { Order, Product, StockStatus } from '../types'

const COLLECTION = 'custom_products'
const LOW_STOCK_THRESHOLD = 10

export async function adjustInventoryForOrder(
  order: Order,
  direction: 'deduct' | 'restore'
) {
  if (!order?.items?.length) return

  const db = await getDb()
  const col = db.collection<Product>(COLLECTION)
  const alerts: Array<{
    id: string
    name: string
    prevCount: number
    nextCount: number
    stock: string
  }> = []

  for (const item of order.items) {
    const qty = Math.max(1, Number(item.qty) || 1)
    const existing = await col.findOne({ id: item.productId }, { projection: { _id: 0 } })
    const base = existing ?? PRODUCTS.find((p) => p.id === item.productId)
    if (!base) continue

    const prevCount = base.stockCount ?? 0
    const nextCount =
      direction === 'deduct' ? Math.max(0, prevCount - qty) : prevCount + qty

    let nextStock: StockStatus = base.stock
    if (nextCount === 0) {
      nextStock = 'out_of_stock'
    } else if (base.stock === 'out_of_stock' && nextCount > 0) {
      nextStock = 'in_stock'
    }

    await col.updateOne(
      { id: base.id },
      {
        $set: {
          ...base,
          stockCount: nextCount,
          stock: nextStock,
        },
      },
      { upsert: true }
    )

    if (
      direction === 'deduct' &&
      nextCount <= LOW_STOCK_THRESHOLD &&
      (prevCount > LOW_STOCK_THRESHOLD || nextCount === 0)
    ) {
      alerts.push({
        id: base.id,
        name: base.name,
        prevCount,
        nextCount,
        stock: nextStock,
      })
    }
  }

  if (alerts.length > 0) {
    await sendLowStockAlertEmail(order.id, alerts)
  }
}
