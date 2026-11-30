import type { Metadata } from 'next'
import { Suspense } from 'react'
import StaticPage from '../../views/StaticPage'
import { PageLoader } from '../../components/ui/PageLoader'

export const metadata: Metadata = {
  title: 'Frequently Asked Questions — TaioMei Atelier',
  description: 'Answers on 3D customization, sizing, DDP shipping, bulk orders, and returns.',
  alternates: { canonical: '/faq' },
}

export default function FaqPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <StaticPage forcedSlug="faq" />
    </Suspense>
  )
}
