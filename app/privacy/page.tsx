import type { Metadata } from 'next'
import { Suspense } from 'react'
import StaticPage from '../../views/StaticPage'
import { PageLoader } from '../../components/ui/PageLoader'

export const metadata: Metadata = {
  title: 'Privacy Policy — TaioMei Atelier',
  description: 'How TaioMei Atelier protects your personal data, designs, and order history.',
  alternates: { canonical: '/privacy' },
}

export default function PrivacyPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <StaticPage forcedSlug="privacy" />
    </Suspense>
  )
}
