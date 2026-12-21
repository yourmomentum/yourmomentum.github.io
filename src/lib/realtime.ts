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
type LobbyState = Record<string, number>
let lobby: RealtimeChannel | null = null
let lobbyCounts: LobbyState = {}
let lobbyReady = false
let myRoom: string | null = null
const listeners = new Set<(s: LobbyState) => void>()

function ensureLobby() {
  if (lobby) return
  lobby = supabase.channel('lobby', { config: { presence: { key: clientId } } })
  lobby.on('presence', { event: 'sync' }, () => {
    const st = lobby!.presenceState<{ room: string | null }>()
    const counts: LobbyState = {}
    Object.values(st).forEach((metas) => { const r = metas[0]?.room; if (r) counts[r] = (counts[r] || 0) + 1 })
    lobbyCounts = counts
    listeners.forEach((l) => l(counts))
  })
  lobby.subscribe((status) => {
    if (status === 'SUBSCRIBED') { lobbyReady = true; if (myRoom) lobby!.track({ room: myRoom }) }
  })
}

export function setLobbyRoom(room: string | null) {
  ensureLobby(); myRoom = room
  if (!lobbyReady) return
  if (room) lobby!.track({ room }); else lobby!.untrack()
}

export function useLobby() {
  const [counts, setCounts] = useState<LobbyState>(lobbyCounts)
  useEffect(() => { ensureLobby(); listeners.add(setCounts); setCounts(lobbyCounts); return () => { listeners.delete(setCounts) } }, [])
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  return { counts, total }
}

/* ---------- A single room ---------- */
export type Member = { key: string; name: string; intent: string; status: 'intent' | 'focus' | 'done' | 'part' | 'not'; endsAt: number | null; loggedIn: boolean }
export type FeedItem = { id: string; who: string; whoKey: string; what: string; kind: 'join' | 'done' | 'going' | 'cheer'; at: number }

export function useRoom(slug: string | null, me: Omit<Member, 'key'> | null) {
  const [members, setMembers] = useState<Member[]>([])
  const [feed, setFeed] = useState<FeedItem[]>([])
  const [cheersForMe, setCheersForMe] = useState<{ from: string; at: number } | null>(null)
  const ch = useRef<RealtimeChannel | null>(null)
  const meRef = useRef(me); meRef.current = me
  const joined = useRef(false)

  const push = (f: Omit<FeedItem, 'id' | 'at'>) => setFeed((x) => [{ ...f, id: crypto.randomUUID(), at: Date.now() }, ...x].slice(0, 40))

  useEffect(() => {
    if (!slug) return
    const c = supabase.channel(`room:${slug}`, { config: { presence: { key: clientId }, broadcast: { self: false } } })
    ch.current = c
    c.on('presence', { event: 'sync' }, () => {
      const st = c.presenceState<Omit<Member, 'key'>>()
      setMembers(Object.entries(st).map(([key, metas]) => ({ key, ...metas[0] })).filter((m) => m.name))
    })
    c.on('presence', { event: 'join' }, ({ key, newPresences }) => {
      const p = newPresences[0] as unknown as Member | undefined
      if (!p || key === clientId || !p.name) return
      if (p.status === 'focus') push({ who: p.name, whoKey: key, what: p.intent ? `is focusing on "${p.intent}"` : 'started focusing', kind: 'join' })
    })
    c.on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
      const p = leftPresences[0] as unknown as Member | undefined
      if (p?.name && key !== clientId) push({ who: p.name, whoKey: key, what: 'left the room', kind: 'going' })
    })
    c.on('broadcast', { event: 'checkin' }, ({ payload }) => {
      const r = payload.result as string
      push({ who: payload.name, whoKey: payload.key, what: r === 'done' ? `finished "${payload.intent}"` : r === 'part' ? 'checked in: partly done' : 'checked in: not this time, and that\u2019s okay', kind: r === 'done' ? 'done' : 'going' })
    })
    c.on('broadcast', { event: 'cheer' }, ({ payload }) => {
      if (payload.to === clientId) setCheersForMe({ from: payload.from, at: Date.now() })
      else push({ who: payload.from, whoKey: payload.fromKey, what: `cheered ${payload.toName}`, kind: 'cheer' })
    })
    c.subscribe((status) => { if (status === 'SUBSCRIBED') { joined.current = true; if (meRef.current) c.track(meRef.current) } })
    setLobbyRoom(slug)
    return () => { joined.current = false; c.untrack(); supabase.removeChannel(c); ch.current = null; setLobbyRoom(null); setMembers([]); setFeed([]) }
  }, [slug])

  // Re-track when my state changes.
  const meKey = me ? JSON.stringify(me) : ''
  useEffect(() => {
    if (!ch.current || !joined.current) return
    if (me) ch.current.track(me); else ch.current.untrack()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meKey])

  const sendCheckin = (result: string, intent: string) => { const m = meRef.current; ch.current?.send({ type: 'broadcast', event: 'checkin', payload: { key: clientId, name: m?.name, result, intent } }) }
  const cheer = (to: Member | { key: string; name: string }) => { const m = meRef.current; ch.current?.send({ type: 'broadcast', event: 'cheer', payload: { to: to.key, toName: to.name, from: m?.name || 'Someone', fromKey: clientId } }) }

  return { members, feed, cheersForMe, sendCheckin, cheer }
}
