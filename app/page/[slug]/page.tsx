import { Suspense } from 'react'
import { permanentRedirect } from 'next/navigation'
import StaticPage from '../../../views/StaticPage'
import { PageLoader } from '../../../components/ui/PageLoader'

const ROOT_SLUGS = new Set([
  'about',
  'delivery',
  'returns',
  'faq',
  'privacy',
  'terms',
  'contact',
])

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (ROOT_SLUGS.has(slug)) {
    permanentRedirect(`/${slug}`)
  }

  return (
    <Suspense fallback={<PageLoader />}>
      <StaticPage />
    </Suspense>
  )
}
