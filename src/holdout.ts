import { formation, type Deployment, type Shout } from './raids.ts'
import { laneClear, landing, transport, type Transport, type Ride } from './insertions.ts'
import type { Lane } from './maps/stronghold.ts'
import { call, type Line } from './announcer.ts'
import type { Position, Start } from './maps/plan.ts'
import {
  capacity,
  equip,
  modes,
  type Cloud,
  type Difficulty,
  type Player,
  type State,
  type Weapon,
} from './rules.ts'

export const overshieldMax = 100
export const regenDelay = 4.5,
  regenRate = 20
export const chargeDelay = regenDelay / 2,
  chargeRate = regenRate * 2

export function recover(p: Player, time: number, dt: number) {
  const quiet = time - p.hurtTime
  if (p.overshield !== undefined && p.overshield < overshieldMax && quiet > chargeDelay + 1e-9) {
    // Only the unblocked part of the tick counts. Snap the last fraction
    // to full so different tick rates give the same ready cue.
    const next = p.overshield + Math.min(dt, quiet - chargeDelay) * chargeRate
    p.overshield = next >= overshieldMax - 1e-7 ? overshieldMax : next
  }
  if (p.hp < 100 && quiet > regenDelay) p.hp = Math.min(100, p.hp + dt * regenRate)
}

export const raiders = {
  runner: { name: 'Runner', hp: 45, gun: 'pistol', tint: 0xf6a349 },
  rifleman: { name: 'Rifleman', hp: 70, gun: 'rifle', tint: 0xf35742 },
  breacher: { name: 'Breacher', hp: 85, gun: 'shotgun', tint: 0xff682b },
  marksman: { name: 'Marksman', hp: 60, gun: 'scout', tint: 0xd59bff },
  heavy: { name: 'Heavy', hp: 160, gun: 'rifle', tint: 0xffd55d },
  warden: { name: 'Warden', hp: 420, gun: 'launcher', tint: 0xff462e },
} as const satisfies Record<string, { name: string; hp: number; gun: Weapon; tint: number }>
export type Role = keyof typeof raiders
export type { Raider } from './raids.ts'
export type Wave = {
  number: number
  lives: number
  remaining: number
  total: number
  // Positive during the opening countdown or a resupply break.
  startsAt: number
  inbound?: Position & { at: number; gate: Lane; since: number }
  transport?: Transport
  shout?: Shout
  smoke?: Cloud[]
  wardenDown?: boolean
}
const waveNames: Line[] = ['one', 'two', 'three', 'four', 'fiveWave', 'six', 'seven', 'eight', 'final']
const pressure = {
  easy: { base: 0.143, ramp: 0.0052 },
  medium: { base: 0.19, ramp: 0.0068 },
  hard: { base: 0.26, ramp: 0.0102 },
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

export function armRaider(p: Player, role: Role, defenders: number, unit?: Deployment) {
  delete p.overshield
  delete p.breakTime
  const profile = raiders[role]
  const health = profile.hp + (role === 'warden' ? (defenders - 1) * 160 : 0)
  const rank = unit?.rank ?? (role === 'warden' ? 'warden' : role === 'runner' ? 'recruit' : 'regular')
  p.raider = {
    role,
    health,
    rank,
    lane: unit?.lane ?? 0,
    flank: unit?.flank ?? false,
    squad: unit?.squad ?? 0,
    // Nine direct rifle hits solo. Extra guns can focus a plate faster.
    ...(unit?.shieldBearer ? { shieldBearer: true, guard: 162 + 18 * Math.min(4, defenders - 1) } : {}),
    ...(unit?.spotter ? { spotter: true } : {}),
    ...(role === 'warden' ? { phase: 1 as const } : {}),
  }
  p.hp = health
  p.name =
    rank === 'captain' ? 'Captain' : unit?.shieldBearer ? 'Bulwark' : unit?.spotter ? 'Spotter' : profile.name
  p.slots = [equip(profile.gun), equip(role === 'warden' ? 'rifle' : 'pistol')]
  // Reserve magazines never turn a breacher or marksman into a rifleman.
  p.slots[0].reserve = -1
  p.shield = 0
  p.cooldown = 0.65
}

type Entry = { id: string; unit: Deployment; start: Start; ride?: Ride }
export const raidSlots = capacity + 9
export const waveCounts = [7, 8, 9, 11, 13, 15, 17, 19, 21]
export const waveSize = (n: number, players: number) =>
  waveCounts[n - 1] + (players - 1) * (n <= 3 ? 3 : n <= 6 ? 4 : 6)
export const waveBudget = (n: number, players: number) => (n <= 3 ? 4 : n <= 6 ? 5 : 6) + (players - 1)
function freeSlot(s: State, reserved?: string) {
  for (let slot = 0; slot < raidSlots; slot++) {
    const id = 'raid' + slot
    if (id !== reserved && !s.players.some(p => p.id === id)) return id
  }
}
function warning({ x, y, z, gate }: Start, since: number, delay: number) {
  return { x, y, z, at: since + delay, since, gate: gate ?? 0 }
}
// The host keeps the undeployed roster. Clients receive counters, a gate
// warning and the current transport schedule. Dead raiders keep their slot
// until both the death animation and their last projectile have finished.
export class Assault {
  private queue: Deployment[] = []
  private primary?: Lane
  private entry?: Entry
  private cap = 0
  private next = 0
  private passengers: { unit: Deployment; point: Position; at: number }[] = []
  private serial = 0
  private retry = 0
  private muster(s: State, wave: Wave, random: () => number) {
    const n = wave.number
    const size = squad(s).length
    const total = waveSize(n, size)
    this.cap = waveBudget(n, size)
    this.serial = 0
    this.retry = 0
    if (this.primary === undefined) this.primary = random() < 0.5 ? 0 : 1
    else if (n <= 3 || random() < 0.72) this.primary = this.primary === 0 ? 1 : 0
    this.queue = formation(s, total, this.primary)
    wave.total = total
  }
  // While one fireteam moves in through a normal gate, the next can be
  // in transit. Reserve its places and never duplicate a blocked arrival.
  private bringIn(s: State, wave: Wave, load: number, deploy: (entry: Entry) => void) {
    const t = s.time,
      v = wave.transport
    const first = this.passengers[0]
    if (first && t >= first.at) {
      const id = freeSlot(s, this.entry?.id)
      const arrival = v && landing(v, first.point, t, first.unit.role === 'marksman')
      if (!v || !arrival || arrival.ride.end > v.leave - 0.33 || !laneClear(s, first.point)) {
        this.passengers.shift()
        this.queue.push(first.unit)
      } else if (id && load + this.reserved() < this.cap) {
        this.passengers.shift()
        const next = this.passengers[0]
        if (next) next.at = Math.max(next.at, t + 0.32)
        first.unit.lane = v.lane
        deploy({ id, unit: first.unit, ...arrival })
        return true
      }
    }
    this.dispatch(s, wave, load)
    return false
  }
  private reserved() {
    return !this.entry ? 0 : this.entry.unit.rank === 'warden' ? 2 : 1
  }
  private dispatch(s: State, wave: Wave, load: number) {
    const t = s.time
    if (wave.transport || t < this.retry || this.passengers.length || this.queue.length < 3) return
    // The second and later groups ride in as places free up. Do not
    // wait for a whole squad's worth of simultaneous deaths. A warned
    // infantry arrival keeps its place even if a train arrives first.
    if (this.serial > Math.floor(wave.total / 13) || load + this.reserved() >= this.cap) return
    const lead = this.queue[0]
    const other = this.queue.find(p => p.squad !== lead.squad)
    if (!other) return
    const group = this.queue.filter(p => p.squad === other.squad)
    if (group.length < 2) return
    const vehicle = transport(s.map, wave.number, other.lane, t, this.serial)
    const clear = vehicle.points.filter(point => laneClear(s, point))
    if (clear.length < group.length) {
      this.retry = t + 3
      return
    }
    // Trains and boats can only unload on one side. If the patrol is
    // already using it, send the opening rifleman up the other approach.
    // Later waves have officers and stay together for their orders.
    if (wave.number === 1 && !this.serial && lead.lane === vehicle.lane && lead.lane !== other.lane) {
      const scout = this.queue.find(unit => unit.squad === lead.squad && unit.rank === 'regular')
      if (scout && scout !== this.entry?.unit) scout.lane = other.lane
    }
    this.queue = this.queue.filter(p => p.squad !== other.squad)
    wave.transport = vehicle
    this.retry = vehicle.end + 7.5
    this.serial++
    this.passengers = group.map((unit, i) => ({ unit, point: clear[i], at: vehicle.open + i * 0.32 }))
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
        if (p.overshield !== undefined) p.overshield = overshieldMax
        p.slots = [equip(p.slots[0].key), equip(p.slots[1].key)]
        p.reload = 0
      } else {
        p.eliminated = false
        p.respawn = 0.35
      }
    }
  }
  update(
    s: State,
    dt: number,
    random: () => number,
    choose: (lane: Lane, current?: Start) => Start,
    deploy: (entry: Entry) => void,
  ) {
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
    if (wave.transport && s.time >= wave.transport.end) delete wave.transport
    if (wave.startsAt) {
      // Start the long approach during resupply on the station and rig.
      // Keep the whole opening countdown and every second of safe time.
      const lead = wave.number === 1 || s.map === 'court' ? 0 : 2.42
      if (s.time < wave.startsAt - lead) return
      if (!this.queue.length) this.muster(s, wave, random)
      if (s.time < wave.startsAt) {
        this.dispatch(s, wave, 0)
        return
      }
      wave.startsAt = 0
      call(s, waveNames[wave.number - 1], 5)
      this.next = s.time
    }
    const alive = attackers.filter(p => p.hp).length
    wave.remaining = this.queue.length + this.passengers.length + alive
    if (!wave.remaining) {
      // Do not declare victory while a live grenade can still wipe out the squad.
      if (!s.grenades.length) this.clear(s, wave)
      return
    }
    const load = alive + Number(attackers.some(p => p.hp && p.raider?.role === 'warden'))
    if (this.bringIn(s, wave, load, deploy)) return
    if (this.entry && wave.inbound && s.time >= wave.inbound.at) {
      // Re-check a warned gate just before deployment. A changed spawn
      // gets its own warning even when it moved within the same entrance.
      const start = choose(this.entry.unit.lane, this.entry.start)
      if (start !== this.entry.start) {
        this.entry.start = start
        wave.inbound = warning(start, s.time, 0.75)
        return
      }
      const unit = this.entry.unit
      unit.lane = start.gate ?? unit.lane
      deploy(this.entry)
      this.entry = undefined
      wave.inbound = undefined
      this.queue.shift()
      this.next = s.time + Math.max(0.045, 0.27 - wave.number * 0.021 - (this.cap - 4) * 0.034)
      return
    }
    if (this.entry || !this.queue.length || load + this.passengers.length >= this.cap || s.time < this.next)
      return
    const id = freeSlot(s)
    if (!id) return
    const unit = this.queue[0],
      role = unit.role,
      start = choose(unit.lane)
    this.entry = { id, unit, start }
    wave.inbound = warning(start, s.time, role === 'warden' ? 2.1 : alive ? 0.72 : 0.92)
    if (role === 'warden' || role === 'heavy') call(s, role, 4)
  }
}
