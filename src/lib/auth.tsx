import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from './supabase'

type Profile = { id: string; display_name: string }
type AuthCtx = {
  ready: boolean
  session: Session | null
  user: User | null
  profile: Profile | null
  guestName: string
  setGuestName: (n: string) => void
  displayName: string
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}

const Ctx = createContext<AuthCtx>(null as unknown as AuthCtx)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [guestName, setGuestNameState] = useState(() => localStorage.getItem('ym.guestName') || '')

  const loadProfile = async (uid: string | undefined) => {
    if (!uid) { setProfile(null); return }
    const { data } = await supabase.from('profiles').select('id, display_name').eq('id', uid).maybeSingle()
    setProfile(data)
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      loadProfile(data.session?.user.id).finally(() => setReady(true))
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      setTimeout(() => loadProfile(s?.user.id), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const setGuestName = (n: string) => { setGuestNameState(n); localStorage.setItem('ym.guestName', n) }
  const displayName = profile?.display_name || (session?.user.email?.split('@')[0] ?? '') || guestName || 'Guest'

  return (
    <Ctx.Provider value={{
      ready, session, user: session?.user ?? null, profile, guestName, setGuestName, displayName,
      refreshProfile: () => loadProfile(session?.user.id),
      signOut: async () => { await supabase.auth.signOut() },
    }}>
      {children}
    </Ctx.Provider>
  )
}
