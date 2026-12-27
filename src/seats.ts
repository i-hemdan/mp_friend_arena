import type { Match } from './game.ts'
import { announce } from './objectives.ts'
import { callsign, type Lobby } from './protocol.ts'
import { capacity, uniqueName, type Rules } from './rules.ts'

export const reservationSeconds = 60
export type Offer = Rules & {
  type: 'offer'
  round: number
  kind: 'rejoin' | 'replace' | 'spawn'
}
export type Admission =
  Offer | { type: 'welcome'; id: string; key: string } | { type: 'error'; message: string; wait?: number }

// Credentials stay on the host and the corresponding guest. A callsign,
// invite code or public player ID alone cannot reclaim someone's character.
type Owner = { key: string; until?: number }
function newKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('')
}

export class HostSeats {
  private lobby: Lobby
  private owners = new Map<string, Owner>()
  private nextGuest = 1
  round = 0
  match?: Match

  constructor(lobby: Lobby) {
    this.lobby = lobby
  }
  start(match: Match) {
    this.match = match
    this.round++
    match.waitForPlayers()
  }
  finish() {
    if (!this.match) return
    this.match = undefined
    for (const [id, owner] of this.owners) if (owner.until !== undefined) this.owners.delete(id)
  }
  drop(id: string, now = performance.now()) {
    const owner = this.owners.get(id)
    if (!owner || owner.until !== undefined) return
    this.lobby.members = this.lobby.members.filter(p => p.id !== id)
    if (!this.match || this.match.state.winner) {
      this.owners.delete(id)
      return
    }
    const state = this.match.state
    const p = state.players.find(p => p.id === id)!
    owner.until = now + reservationSeconds * 1000
    this.match.handoff(id, true, p.name)
    this.lobby.bots = state.players.filter(p => !p.raider).length - this.lobby.members.length
    announce(state, 'Bot covering for ' + p.name)
  }
  // Previewing a running match changes nothing. Recheck availability on
  // Enter, since another guest may have taken the last bot in the meantime.
  join(requested: string, key?: string, confirmed?: Offer, now = performance.now()): Admission {
    const existing = key && [...this.owners].find(([, owner]) => owner.key === key)?.[0]
    const { members } = this.lobby
    const match = this.match
    let id = existing
    if (match) {
      const { map, mode, difficulty, winner } = match.state
      const players = match.state.players.filter(p => !p.raider)
      if (winner)
        return { type: 'error', message: 'Round over. Try again when the host returns to the lobby.' }
      if (!id) {
        const bots = players.filter(p => p.bot)
        // Prefer regular fill bots, then stand-ins whose minute has passed.
        // Among equivalent choices put friends on the side with fewer humans.
        const until = (id: string) => this.owners.get(id)?.until ?? 0
        const available = bots.filter(p => until(p.id) <= now)
        const humans = (team: string) => players.filter(p => !p.bot && p.team === team).length
        id = available.sort(
          (a, b) =>
            Number(!!until(a.id)) - Number(!!until(b.id)) ||
            humans(a.team) - humans(b.team) ||
            until(a.id) - until(b.id),
        )[0]?.id
        if (!id && players.length >= capacity) {
          if (!bots.length) return { type: 'error', message: 'Match full. All six spots are taken.' }
          return {
            type: 'error',
            message: 'All bot spots are reserved for returning players.',
            wait: Math.ceil((Math.min(...bots.map(p => until(p.id))) - now) / 1000),
          }
        }
      }
      const kind = existing ? 'rejoin' : id ? 'replace' : 'spawn'
      if (confirmed?.round !== this.round || confirmed.kind !== kind)
        return { type: 'offer', round: this.round, map, mode, difficulty, kind }
    } else if (!id && members.length >= capacity) {
      return { type: 'error', message: 'Lobby full.' }
    }
    id ||= 'guest' + this.nextGuest++
    const players = match?.state.players ?? members
    const previous = players.find(p => p.id === id)
    const name = existing && previous ? previous.name : uniqueName(callsign(requested), players, id)
    const member = { id, name, bot: false, preference: previous?.preference }
    if (match) {
      if (previous) match.handoff(id, false, name)
      else match.addPlayer(member)
      announce(match.state, name + (existing ? ' rejoined' : ' joined'))
    }
    if (!members.some(p => p.id === id)) members.push(member)
    if (match) this.lobby.bots = match.state.players.filter(p => !p.raider).length - members.length
    const owner = { key: existing ? key! : newKey() }
    this.owners.set(id, owner)
    return { type: 'welcome', id, key: owner.key }
  }
}
