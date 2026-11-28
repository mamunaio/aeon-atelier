import { Suspense } from 'react'
import CustomizerStudio from '../../features/customizer/CustomizerStudio'
import { PageLoader } from '../../components/ui/PageLoader'

export default function Page() {
  return (
    <Suspense fallback={<PageLoader />}>
      <CustomizerStudio />
    </Suspense>
  )
}
