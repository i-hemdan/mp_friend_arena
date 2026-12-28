import type { Payload, Player, State } from './rules.ts'
import type { Position } from './maps/plan.ts'
import type { Lane } from './maps/stronghold.ts'
import type { Role } from './holdout.ts'
import type { Ride } from './insertions.ts'

export type Rank = 'recruit' | 'regular' | 'captain' | 'warden'
export type Deployment = {
  role: Role
  rank: Rank
  squad: number
  lane: Lane
  flank: boolean
  shieldBearer?: boolean
  spotter?: boolean
}
export type Raider = Deployment & {
  health: number
  ride?: Ride
  inserted?: boolean
  successor?: boolean
  promoted?: boolean
  guard?: number
  guardHit?: number
  plateTime?: number
  canister?: Payload
  phase?: 1 | 2 | 3
  action?:
    | 'signal'
    | 'rally'
    | 'scatter'
    | 'cover'
    | 'scope'
    | 'salvo'
    | 'throw'
    | 'blind'
    | 'charge'
    | 'freeze'
    | 'order'
    | 'watch'
    | 'drag'
    | 'wounded'
    | 'spot'
    | 'breach'
    | 'recover'
    | 'duel'
    | 'decoy'
    | 'promote'
    | 'brace'
    | 'stack'
    | 'screen'
  until?: number
}

const chatter = {
  order: ['mark', 'push', 'move', 'press'],
  flank: ['around', 'cut', 'flank'],
  panic: ['captain', 'back', 'got', 'run'],
  rush: ['goes', 'in', 'away'],
  protect: ['cover', 'fall', 'duck'],
  pin: ['moving', 'eyes', 'shot', 'here'],
  siege: ['clear', 'way', 'down', 'time', 'light', 'break', 'sight', 'hide'],
  shields: ['shields'],
  prepare: ['stack', 'watch'],
  breach: ['breach', 'gogo'],
  smoke: ['smoke'],
  rescue: ['rescue', 'backup'],
  retreat: ['withdraw'],
  grenade: ['grenade', 'frag'],
  lead: ['mymark', 'form'],
  spot: ['found'],
  afraid: ['wait', 'scared', 'no', 'getdown', 'hit', 'alone'],
  charge: ['comeon', 'cry'],
  advance: ['close', 'now', 'advance'],
  hunt: ['hunt', 'finish'],
}
export const squadSounds = Object.values(chatter)
  .flat()
  .map(clip => 'raid-' + clip)
export type Shout = Position & { at: number; clip: string }

// One spatial callout on the wire. Keep the world position after the
// speaker has died, and let a sudden loss cut across a routine order.
export function shout(s: State, p: Player, type: keyof typeof chatter) {
  const wave = s.wave!
  const lost = type === 'panic' || type === 'protect'
  const urgent = type === 'hunt' || type === 'shields' || type === 'advance'
  const routine = ['order', 'flank', 'rush', 'pin', 'siege'].includes(type)
  if (wave.shout) {
    const last = wave.shout.clip.slice(5),
      age = s.time - wave.shout.at
    // Protect the danger cue, even if a leader falls on the next tick.
    if (chatter.grenade.includes(last) && age < 1.18) return
    const wasLoss = chatter.panic.includes(last) || chatter.protect.includes(last)
    const follow = type === 'breach' && (chatter.prepare.includes(last) || last === 'mymark')
    if (
      type !== 'grenade' &&
      age < (follow ? 0.67 : urgent ? 0.58 : lost ? (wasLoss ? 1.12 : 0) : routine ? 3.1 : 1.72)
    )
      return
  }
  const captain = p.raider?.rank === 'captain'
  const choices =
    type === 'prepare' && !captain
      ? ['mymark']
      : type === 'breach'
        ? [captain ? 'breach' : 'gogo']
        : chatter[type]
  const index = (Math.floor(s.time * 17) + (p.raider?.squad ?? 0)) % choices.length
  wave.shout = { x: p.x, y: p.y + 1.48, z: p.z, clip: 'raid-' + choices[index], at: s.time }
}

export function leaderLost(s: State, leader: Player) {
  const r = leader.raider
  if (!r || (r.rank !== 'captain' && r.rank !== 'warden')) return
  delete r.action
  delete r.until
  let recruit: Player | undefined, regular: Player | undefined, successor: Player | undefined
  for (const p of s.players) {
    const other = p.raider
    if (!p.hp || !other || p === leader || other.squad !== r.squad) continue
    // Only this fireteam loses its order. A regular covers the escape
    // while recruits put their heads down and run.
    if (Math.hypot(p.x - leader.x, p.z - leader.z) > 34) continue
    if (other.rank === 'recruit') {
      other.action = 'scatter'
      other.until = s.time + 2.35 + (other.squad % 4) * 0.16
      recruit = p
    } else if (other.rank === 'regular') {
      delete other.canister
      other.action = 'cover'
      other.until = s.time + 1.5
      regular = p
      if (!other.guard && other.role !== 'marksman') successor ??= p
    }
  }
  if (successor && r.rank === 'captain' && !r.promoted) successor.raider!.successor = true
  if (recruit) shout(s, recruit, 'panic')
  else if (regular) shout(s, regular, 'protect')
}

// Group the roster before picking a start. Each entry still costs a real slot.
// Rank is independent of equipment. E.g. the same R30 can be carried by a
// nervous conscript, disciplined covering rifleman, leader or heavy.
export function formation(s: State, total: number, primary: Lane): Deployment[] {
  const n = s.wave!.number
  const groupSize = n < 4 ? 2 : 3
  const roster: Deployment[] = []
  let team = 0
  while (roster.length < total) {
    const boss = n === 9 && team === 0
    const squad = n * 100 + team
    const lane: Lane = team % 2 === 0 ? primary : primary === 0 ? 1 : 0
    const count = Math.min(total - roster.length, boss ? 2 : groupSize)
    const officer = !boss && n >= 2 && count >= 2 && (team % 2 === 0 || n >= 6)
    const aim = n === 4 ? team === 0 : n >= 5 && team % 3 === 1
    const heavy = (n === 3 && team === 1) || (n === 6 && team % 2 === 0) || (n >= 7 && !boss)
    const kit: Role[] =
      s.map === 'metro'
        ? ['breacher', 'runner', 'rifleman']
        : s.map === 'storm'
          ? ['rifleman', 'runner', 'breacher']
          : ['runner', 'breacher', 'rifleman']
    for (let i = 0; i < count; i++) {
      let rank: Rank = 'regular',
        role: Role = kit[(team + i + n) % kit.length],
        flank = false
      if (boss && i === 0) {
        rank = 'warden'
        role = 'warden'
      } else if (officer && i === 0) {
        rank = 'captain'
        role = n >= 5 && team % 3 === 1 ? 'breacher' : 'rifleman'
      } else if ((i === 1 && (officer || boss)) || (n === 1 && i === 0)) {
        rank = 'recruit'
        role = boss || n < 3 ? 'runner' : n === 6 || n === 8 ? 'breacher' : kit[(team + n) % 3]
        flank = n >= 3
      } else if (aim && i === (officer ? 2 : 0)) role = 'marksman'
      else if (heavy && (i === 0 || i === 2)) role = 'heavy'
      else if (n === 1) role = team % 2 ? 'runner' : 'rifleman'
      else if (n === 2 && team === 1) role = i === 0 ? 'breacher' : 'rifleman'
      else if (n === 5) role = 'breacher'
      else flank = role === 'breacher'
      roster.push({ role, rank, squad, lane, flank })
    }
    const group = roster.slice(-count)
    const sniper = group.find(u => u.role === 'marksman')
    if (sniper) {
      const mate = group.find(u => u !== sniper && u.rank !== 'captain')
      if (mate) Object.assign(mate, { rank: 'regular', role: 'rifleman', spotter: true, flank: false })
    }
    const bearer = group.find(u => u.role === 'heavy')
    if (bearer && (n === 3 || team % 3 !== 2)) bearer.shieldBearer = true
    team++
  }
  return roster
}
