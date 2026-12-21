import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from './supabase'

type Profile = { id: string; display_name: string }
type AuthCtx = {
  ready: boolean
  session: Session | null
  user: User | null
  isAnon: boolean
  hasName: boolean
  setName: (n: string) => Promise<void>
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
    supabase.auth.getSession().then(async ({ data }) => {
      let s = data.session
      // No account yet? Quietly create an anonymous one so everything saves on this device.
      if (!s) {
        const name = localStorage.getItem('ym.guestName') || ''
        const res = await supabase.auth.signInAnonymously({ options: { data: { display_name: name } } })
        s = res.data.session
      }
      setSession(s)
      loadProfile(s?.user.id).finally(() => setReady(true))
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      setTimeout(() => loadProfile(s?.user.id), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const setGuestName = (n: string) => { setGuestNameState(n); localStorage.setItem('ym.guestName', n) }
  const isAnon = !!session?.user.is_anonymous
  const profName = profile?.display_name && profile.display_name !== 'Friend' ? profile.display_name : ''
  const hasName = !!(profName || guestName)
  const displayName = profName || guestName || (session?.user.email?.split('@')[0] ?? '') || 'Friend'
  const setName = async (n: string) => {
    const v = n.trim(); if (!v) return
    setGuestName(v)
    if (session) { await supabase.from('profiles').update({ display_name: v }).eq('id', session.user.id); await loadProfile(session.user.id) }
  }

  return (
    <Ctx.Provider value={{
      ready, session, user: session?.user ?? null, isAnon, hasName, setName, profile, guestName, setGuestName, displayName,
      refreshProfile: () => loadProfile(session?.user.id),
      signOut: async () => {
        await supabase.auth.signOut()
        const res = await supabase.auth.signInAnonymously()
        setSession(res.data.session)
      },
    }}>
      {children}
    </Ctx.Provider>
  )
}
