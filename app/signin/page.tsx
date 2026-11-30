import { permanentRedirect } from 'next/navigation'

export default function SignInRedirectPage() {
  permanentRedirect('/account/signin')
}
