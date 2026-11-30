import type { Metadata } from 'next'
import { Suspense } from 'react'
import Contact from '../../views/Contact'
import { PageLoader } from '../../components/ui/PageLoader'

export const metadata: Metadata = {
  title: 'Contact TaioMei Atelier — Client Concierge & Support',
  description:
    'Contact TaioMei Atelier for order tracking, bespoke 3D customization, sizing advice, and private event commissions.',
  alternates: {
    canonical: '/contact',
  },
}

export default function ContactPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Contact />
    </Suspense>
  )
}
