import { permanentRedirect } from 'next/navigation'

export default function LoginRedirectPage() {
  permanentRedirect('/account/signin')
}
