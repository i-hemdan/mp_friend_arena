import type { Player, State } from './rules.ts'
import type { Position } from './maps/plan.ts'
import type { Lane } from './maps/stronghold.ts'
import type { Role } from './holdout.ts'

export type Rank = 'recruit' | 'regular' | 'captain' | 'warden'
export type Deployment = { role: Role; rank: Rank; squad: number; lane: Lane; flank: boolean }
export type Raider = Deployment & {
  health: number
  action?: 'signal' | 'rally' | 'scatter' | 'cover' | 'scope' | 'salvo'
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
  if (wave.shout && s.time - wave.shout.at < 3.1 && !lost) return
  const choices = chatter[type]
  const index = (Math.floor(s.time * 17) + (p.raider?.squad ?? 0)) % choices.length
  wave.shout = { x: p.x, y: p.y + 1.48, z: p.z, clip: 'raid-' + choices[index], at: s.time }
}

export function leaderLost(s: State, leader: Player) {
  const r = leader.raider
  if (!r || (r.rank !== 'captain' && r.rank !== 'warden')) return
  delete r.action
  delete r.until
  let recruit: Player | undefined, regular: Player | undefined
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
      other.action = 'cover'
      other.until = s.time + 1.5
      regular = p
    }
  }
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
    team++
  }
  return roster
}
