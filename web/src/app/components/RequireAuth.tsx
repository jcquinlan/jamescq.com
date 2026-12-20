import { useEffect } from 'react'
import { useSession } from '../lib/auth-client'

export default function RequireAuth({ children }: { children: React.ReactNode }) {
  const { data: session, isPending } = useSession()
  const signedOut = !isPending && !session

  // A full page load, not a change of route: the header is drawn by Astro, and
  // /login has the public one.
  useEffect(() => {
    if (signedOut) window.location.replace('/login')
  }, [signedOut])

  if (isPending || signedOut) return null

  return <>{children}</>
}
