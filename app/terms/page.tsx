import type { Metadata } from 'next'
import { Suspense } from 'react'
import StaticPage from '../../views/StaticPage'
import { PageLoader } from '../../components/ui/PageLoader'

export const metadata: Metadata = {
  title: 'Terms of Service — TaioMei Atelier',
  description: 'Terms and conditions for ordering, custom commissions, and using TaioMei Atelier.',
  alternates: { canonical: '/terms' },
}

export default function TermsPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <StaticPage forcedSlug="terms" />
    </Suspense>
  )
}
