import type { Metadata } from 'next'
import { Suspense } from 'react'
import StaticPage from '../../views/StaticPage'
import { PageLoader } from '../../components/ui/PageLoader'

export const metadata: Metadata = {
  title: 'Delivery & Global DDP — TaioMei Atelier',
  description: 'Fast 1–3 day local dispatch and Delivered Duty Paid (DDP) global courier timelines.',
  alternates: { canonical: '/delivery' },
}

export default function DeliveryPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <StaticPage forcedSlug="delivery" />
    </Suspense>
  )
}
