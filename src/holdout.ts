import { call, type Line } from './announcer.ts'
import type { Position, Start } from './maps/plan.ts'
import { gap } from './physics.ts'
import { capacity, equip, modes, type Difficulty, type Player, type State, type Weapon } from './rules.ts'

export const raiders = {
  runner: { name: 'Runner', hp: 45, gun: 'pistol', tint: 0xf6a349 },
  rifleman: { name: 'Rifleman', hp: 70, gun: 'rifle', tint: 0xf35742 },
  breacher: { name: 'Breacher', hp: 85, gun: 'shotgun', tint: 0xff682b },
  marksman: { name: 'Marksman', hp: 60, gun: 'scout', tint: 0xd59bff },
  heavy: { name: 'Heavy', hp: 160, gun: 'rifle', tint: 0xffd55d },
  warden: { name: 'Warden', hp: 420, gun: 'launcher', tint: 0xff462e },
} as const satisfies Record<string, { name: string; hp: number; gun: Weapon; tint: number }>
export type Role = keyof typeof raiders
export type Raider = { role: Role; health: number }
export type Wave = {
  number: number
  lives: number
  remaining: number
  total: number
  // Positive during the opening countdown or a resupply break.
  startsAt: number
  inbound?: Position & { at: number }
  wardenDown?: boolean
}
const waveNames: Line[] = ['one', 'two', 'three', 'four', 'fiveWave', 'six', 'seven', 'eight', 'final']
const patterns: Role[][] = [
  ['runner', 'runner', 'rifleman'],
  ['runner', 'breacher', 'rifleman', 'runner'],
  ['rifleman', 'runner', 'rifleman', 'breacher'],
  ['marksman', 'runner', 'runner', 'rifleman'],
  ['breacher', 'runner', 'breacher', 'rifleman'],
  ['rifleman', 'marksman', 'runner', 'breacher', 'rifleman'],
  ['marksman', 'breacher', 'rifleman', 'runner', 'heavy'],
  ['breacher', 'rifleman', 'heavy', 'runner', 'marksman', 'breacher'],
  ['rifleman', 'runner', 'breacher', 'heavy', 'marksman', 'rifleman'],
]
const pressure = {
  easy: { base: 0.24, ramp: 0.01 },
  medium: { base: 0.36, ramp: 0.016 },
  hard: { base: 0.42, ramp: 0.0125 },
}
export function raidDamage(difficulty: Difficulty, wave: number, damage: number) {
  const { base, ramp } = pressure[difficulty]
  return Math.max(1, Math.round(damage * (base + (wave - 1) * ramp)))
}

function squad(s: State) {
  return s.players.filter(p => !p.raider)
}

// Keep the same teammate in view across network snapshots. A paid respawn
// can temporarily leave no one alive even though the squad is still in play.
export function spectatorTarget(s: State, viewer: Player, current?: string, cycle = false) {
  if (!viewer.eliminated || s.time - viewer.hurtTime < 0.9) return
  const available = s.players.filter(p => p.hp && !p.raider && p.id !== viewer.id)
  const active = available.findIndex(p => p.id === current)
  if (active < 0) return available[0]
  return available[cycle ? (active + 1) % available.length : active]
}

export function initialWave(size: number): Wave {
  return { number: 1, lives: 3 + size, remaining: 0, total: 0, startsAt: 6 }
}

export function lostDefender(s: State, p: Player) {
  const wave = s.wave!
  if (wave.startsAt) return
  if (!wave.lives) {
    p.eliminated = true
    p.respawn = 0
    if (squad(s).filter(q => !q.eliminated).length === 1) call(s, 'lastStand', 5)
    return
  }
  if (!--wave.lives) call(s, 'noLives', 5)
}

export function armRaider(p: Player, role: Role, defenders: number) {
  const profile = raiders[role]
  const health = profile.hp + (role === 'warden' ? (defenders - 1) * 160 : 0)
  p.raider = { role, health }
  p.hp = health
  p.name = profile.name
  p.slots = [equip(profile.gun), equip(role === 'warden' ? 'rifle' : 'pistol')]
  // Reserve magazines never turn a breacher or marksman into a rifleman.
  p.slots[0].reserve = -1
  p.shield = 0
  p.cooldown = 0.65
}

type Entry = { id: string; role: Role; start: Start }
const slots = capacity + 2
function warning({ x, y, z }: Start, at: number) {
  return { x, y, z, at }
}
// Hold the actual wave roster on the host. Only the status counters and
// one short, telegraphed approach cross the network. Dead raiders keep their
// slot until both the death animation and their last projectile have finished.
export class Assault {
  private queue: Role[] = []
  private entry?: Entry
  private cap = 0
  private next = 0
  private begin(s: State, wave: Wave) {
    const n = wave.number
    const extra = squad(s).length - 1
    const total = n + 3 + extra * (2 + Math.floor((n - 1) / 3))
    // The second and third sectors add heavier weapons. Keep the number
    // of simultaneous attackers at most two above the squad size.
    this.cap = (n < 4 ? 2 : 3) + extra
    const mix = patterns[n - 1]
    this.queue = Array.from({ length: total }, (_, i) => mix[i % mix.length])
    if (n === modes.holdout.limit) this.queue[1] = 'warden'
    else if (n % 3 === 0) this.queue[Math.floor(total * 0.48)] = 'heavy'
    if (n === 6) this.queue[total - 1] = 'heavy'
    wave.remaining = wave.total = total
    wave.startsAt = 0
    call(s, waveNames[n - 1], 5)
    this.next = s.time
  }
  private clear(s: State, wave: Wave) {
    s.score.blue = wave.number
    if (wave.number === modes.holdout.limit) {
      s.winner = 'blue'
      return
    }
    const checkpoint = wave.number % 3 === 0
    if (checkpoint) {
      wave.lives += Math.max(3, squad(s).length)
      call(s, 'secured', 5, undefined, 'reinforce')
    } else {
      const aside = wave.number === 5 ? 'breathe' : wave.lives === 0 ? 'standing' : undefined
      call(s, 'cleared', 4, undefined, aside)
    }
    wave.number++
    wave.startsAt = s.time + (checkpoint ? 12 : 8)
    for (const pad of s.pads) pad.remaining = 0
    for (const p of squad(s)) {
      if (p.hp) {
        p.hp = 100
        p.slots = [equip(p.slots[0].key), equip(p.slots[1].key)]
        p.reload = 0
      } else {
        p.eliminated = false
        p.respawn = 0.35
      }
    }
  }
  update(s: State, dt: number, choose: () => Start, deploy: (entry: Entry) => void) {
    const wave = s.wave!
    if (!s.players.some(p => !p.raider && !p.eliminated)) {
      s.winner = 'red'
      return
    }
    const attackers = s.players.filter(p => p.raider)
    for (const dead of attackers) {
      if (!dead.hp && (dead.respawn -= dt) <= 0 && !s.grenades.some(g => g.owner === dead.id))
        s.players.splice(s.players.indexOf(dead), 1)
    }
    if (wave.startsAt) {
      if (s.time < wave.startsAt) return
      this.begin(s, wave)
    }
    const alive = attackers.filter(p => p.hp).length
    wave.remaining = this.queue.length + alive
    if (!wave.remaining) {
      // Do not declare victory while a live grenade can still wipe out the squad.
      if (!s.grenades.length) this.clear(s, wave)
      return
    }
    if (this.entry && wave.inbound && s.time >= wave.inbound.at) {
      // A player can run into the warned position before deployment.
      if (s.players.some(p => p.hp && gap(p, this.entry!.start) < 1.55)) {
        this.entry.start = choose()
        wave.inbound = warning(this.entry.start, s.time + 0.75)
        return
      }
      deploy(this.entry)
      this.entry = undefined
      wave.inbound = undefined
      this.queue.shift()
      this.next = s.time + Math.max(0.08, 1.05 - wave.number * 0.08 - (this.cap - 2) * 0.16)
      return
    }
    // The Warden occupies two places in an assault. His escort rushes in
    // when he falls. A solo player can duel him with one flanker at a time.
    const load = alive + Number(attackers.some(p => p.hp && p.raider?.role === 'warden'))
    if (this.entry || !this.queue.length || load >= this.cap || s.time < this.next) return
    let slot = 0
    while (slot < slots && s.players.some(p => p.id === 'raid' + slot)) slot++
    if (slot >= slots) return
    const role = this.queue[0],
      start = choose()
    this.entry = { id: 'raid' + slot, role, start }
    wave.inbound = warning(start, s.time + (role === 'warden' ? 2.1 : 0.92))
    if (role === 'warden' || role === 'heavy') call(s, role, 4)
  }
}
