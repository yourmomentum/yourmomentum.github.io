import { useEffect, useRef, useState } from 'react'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from './supabase'

export const clientId = (() => {
  let id = sessionStorage.getItem('ym.cid')
  if (!id) { id = crypto.randomUUID(); sessionStorage.setItem('ym.cid', id) }
  return id
})()

export const AV_COLORS: [string, string][] = [['#FFE3C7', '#8F3712'], ['#FFD27A', '#5A3A08'], ['#F6B37E', '#5A2A0E'], ['#FCE2C8', '#8F3712'], ['#E9A06D', '#3D1A05'], ['#F6C9A6', '#5A2A0E']]
export const colorFor = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return AV_COLORS[h % AV_COLORS.length] }
export const initial = (n: string) => (n.trim()[0] || '?').toUpperCase()

/* ---------- Lobby: who is in which room (one shared channel) ---------- */
type LobbyState = { counts: Record<string, number>; people: Record<string, string[]> }
type Here = { room: string; name: string }
let lobby: RealtimeChannel | null = null
let lobbyState: LobbyState = { counts: {}, people: {} }
let lobbyReady = false
let here: Here | null = null
const listeners = new Set<(s: LobbyState) => void>()

function ensureLobby() {
  if (lobby) return
  lobby = supabase.channel('lobby', { config: { presence: { key: clientId } } })
  lobby.on('presence', { event: 'sync' }, () => {
    const next: LobbyState = { counts: {}, people: {} }
    Object.values(lobby!.presenceState<Here>()).forEach(([m]) => {
      if (!m?.room) return
      next.counts[m.room] = (next.counts[m.room] || 0) + 1
      if (m.name) (next.people[m.room] ??= []).push(m.name)
    })
    lobbyState = next
    listeners.forEach((l) => l(next))
  })
  lobby.subscribe((status) => {
    if (status === 'SUBSCRIBED') { lobbyReady = true; if (here) lobby!.track(here) }
  })
}

export function setLobbyRoom(room: string | null, name = '') {
  // Scheduled sessions can be invite only, so the lobby never says who is in one.
  ensureLobby(); here = room ? { room, name: room.startsWith('s-') ? '' : name } : null
  if (!lobbyReady) return
  if (here) lobby!.track(here); else lobby!.untrack()
}

export function useLobby() {
  const [state, setState] = useState<LobbyState>(lobbyState)
  useEffect(() => { ensureLobby(); listeners.add(setState); setState(lobbyState); return () => { listeners.delete(setState) } }, [])
  const total = Object.values(state.counts).reduce((a, b) => a + b, 0)
  return { ...state, total }
}

/* ---------- A single room ---------- */
export type Result = 'done' | 'part' | 'not'
// did: how the round that just ended went, kept while someone waits for the next one.
export type Member = { key: string; name: string; intent: string; status: 'wait' | 'focus' | 'check' | 'out'; did: { intent: string; result: Result } | null; loggedIn: boolean }
export type Cheer = { id: string; from: string; to: string }

export function useRoom(slug: string | null, me: Omit<Member, 'key'> | null) {
  const [members, setMembers] = useState<Member[]>([])
  const [cheers, setCheers] = useState<Cheer[]>([])
  const [cheersForMe, setCheersForMe] = useState<{ from: string; at: number } | null>(null)
  const ch = useRef<RealtimeChannel | null>(null)
  const meRef = useRef(me); meRef.current = me
  const joined = useRef(false)

  const push = (from: string, to: string) => setCheers((x) => [{ id: crypto.randomUUID(), from, to }, ...x].slice(0, 5))

  useEffect(() => {
    if (!slug) return
    const c = supabase.channel(`room:${slug}`, { config: { presence: { key: clientId }, broadcast: { self: false } } })
    ch.current = c
    c.on('presence', { event: 'sync' }, () => {
      const st = c.presenceState<Omit<Member, 'key'>>()
      setMembers(Object.entries(st).map(([key, metas]) => ({ key, ...metas[0] })).filter((m) => m.name))
    })
    c.on('broadcast', { event: 'cheer' }, ({ payload }) => {
      if (payload.to === clientId) setCheersForMe({ from: payload.from, at: Date.now() })
      else push(payload.from, payload.toName)
    })
    c.subscribe((status) => { if (status === 'SUBSCRIBED') { joined.current = true; if (meRef.current) c.track(meRef.current) } })
    return () => { joined.current = false; c.untrack(); supabase.removeChannel(c); ch.current = null; setMembers([]); setCheers([]) }
  }, [slug])

  // Re-track when my state changes.
  const meKey = me ? JSON.stringify(me) : ''
  useEffect(() => {
    if (!ch.current || !joined.current) return
    if (me) ch.current.track(me); else ch.current.untrack()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meKey])

  // Reading the join screen doesn't count as being in the room.
  const inRoom = slug && me ? slug : null, myName = me?.name
  useEffect(() => { setLobbyRoom(inRoom, myName); return () => setLobbyRoom(null) }, [inRoom, myName])

  const cheer = (to: { key: string; name: string }) => { ch.current?.send({ type: 'broadcast', event: 'cheer', payload: { to: to.key, toName: to.name, from: meRef.current?.name || 'Someone' } }) }

  return { members, cheers, cheersForMe, cheer }
}
