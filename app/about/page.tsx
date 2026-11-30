import type { Metadata } from 'next'
import { Suspense } from 'react'
import StaticPage from '../../views/StaticPage'
import { PageLoader } from '../../components/ui/PageLoader'

export const metadata: Metadata = {
  title: 'About TaioMei — Obsidian Bespoke Atelier',
  description:
    'TaioMei fuses heavyweight luxury materials with live 3D customization and global DDP delivery.',
  alternates: { canonical: '/about' },
}

export default function AboutPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <StaticPage forcedSlug="about" />
    </Suspense>
  )
}
