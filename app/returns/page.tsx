import type { Metadata } from 'next'
import { Suspense } from 'react'
import StaticPage from '../../views/StaticPage'
import { PageLoader } from '../../components/ui/PageLoader'

export const metadata: Metadata = {
  title: 'Returns & Fit Guarantee — TaioMei Atelier',
  description: '14-day unworn returns, free size exchanges, and our First-Order Fit Guarantee.',
  alternates: { canonical: '/returns' },
}

export default function ReturnsPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <StaticPage forcedSlug="returns" />
    </Suspense>
  )
}
