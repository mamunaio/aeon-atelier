import type { Metadata } from 'next'
import { Suspense } from 'react'
import SignUp from '../../views/SignUp'
import { PageLoader } from '../../components/ui/PageLoader'

export const metadata: Metadata = {
  title: 'Create Account — TaioMei Atelier',
  description:
    'Create your TaioMei Atelier account to track orders, save custom 3D designs, and unlock private drops.',
  alternates: {
    canonical: '/signup',
  },
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <SignUp />
    </Suspense>
  )
}
