import { Suspense } from 'react'
import Collections from '../../views/Collections'
import { PageLoader } from '../../components/ui/PageLoader'

export default function CollectionsPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Collections />
    </Suspense>
  )
}
