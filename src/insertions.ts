import { maps, type MapId } from './maps/index.ts'
import type { Plan, Position, Start } from './maps/plan.ts'
import type { Lane } from './maps/stronghold.ts'
import type { Raider } from './raids.ts'
import { clamp, distance } from './physics.ts'
import type { Player, State } from './rules.ts'

export type ArrivalKind = 'train' | 'boat' | 'rappel' | 'air'
export type Transport = {
  kind: ArrivalKind
  lane: Lane
  time: number
  open: number
  leave: number
  end: number
  points: Position[]
}
export type Ride = { kind: ArrivalKind; start: number; end: number; to: Position; watchAt?: number }
export const vehicleNames = {
  train: 'Troop train',
  rappel: 'Cliff ropes',
  boat: 'Boarding party',
  air: 'Air assault',
}
const point = (x: number, z: number, y = 0) => ({ x, y, z })

// World-space marks are shared by the vehicle models, the host and
// minimap warnings. A convoy advertises its actual exits before moving.
export const trainX = 18.3,
  cars = [10.24, 23.76],
  doorOffset = 2.62
export const berth = 34.5,
  ladders = [1, 4.5, 8]
export const dropZone = point(-26.1, 13.2)
export const ledges = [
  [point(-38.45, -14), point(-38.45, -10.95), point(-38.45, -8.04)],
  [point(1.55, -8.54), point(4.46, -8.54), point(7.27, -8.54)],
]
const platforms = cars.flatMap(z => [
  point(trainX - 3.05, z - doorOffset),
  point(trainX - 3.05, z + doorOffset),
])
const exits = {
  train: [platforms[0], platforms[2], platforms[1], platforms[3]],
  boat: ladders.map(z => point(berth - 0.99, z)),
  air: [-2.2, 0, 2.2].map(dx => point(dropZone.x + dx, dropZone.z)),
}
export function insertionSites(map: Plan['id']) {
  if (map === 'metro') return exits.train
  if (map === 'court') return ledges.flat()
  if (map === 'storm') return [...exits.boat, ...exits.air]
  return []
}
export function transport(map: MapId, n: number, lane: Lane, time: number, serial: number): Transport {
  let kind: ArrivalKind
  if (map === 'metro') {
    kind = 'train'
    lane = 1
  } else if (map === 'court') {
    kind = 'rappel'
  } else if ((n >= 3 && (n + serial) % 3 === 0) || (n === 9 && serial === 0)) {
    kind = 'air'
    lane = 0
  } else {
    kind = 'boat'
    lane = 1
  }
  const points = kind === 'rappel' ? ledges[lane] : exits[kind]
  const open = time + (kind === 'train' ? 3.2 : kind === 'air' ? 3.4 : kind === 'boat' ? 2.8 : 1.94)
  const leave = open + (kind === 'train' ? 5.5 : 5.1)
  return { kind, lane, points, time, open, leave, end: leave + (kind === 'rappel' ? 0.77 : 3.5) }
}
export function laneClear(s: State, at: Position) {
  return !s.players.some(p => p.hp && distance(at, p) < (p.raider ? 1.1 : 6.8))
}
const firingStop = 1.89
export function hanging(ride: Ride, t: number) {
  return ride.watchAt !== undefined && t >= ride.watchAt && t < ride.watchAt + firingStop
}
export function rideProgress(ride: Ride, t: number) {
  const pause = ride.watchAt === undefined ? 0 : clamp(t - ride.watchAt, 0, firingStop)
  return clamp(
    (t - ride.start - pause) / (ride.end - ride.start - (ride.watchAt === undefined ? 0 : firingStop)),
    0,
    1,
  )
}
export function landing(
  v: Transport,
  at: Position,
  t: number,
  marksman = false,
): { ride: Ride; start: Start } {
  const { kind } = v
  const duration = kind === 'train' ? 0.92 : kind === 'boat' ? 2.35 : kind === 'rappel' ? 2.02 : 1.82
  const ride: Ride = { kind, start: t, end: t + duration, to: at }
  if (marksman && kind === 'rappel' && ride.end + firingStop <= v.leave - 0.33) {
    ride.watchAt = t + 0.64
    ride.end += firingStop
  }
  const yaw = kind === 'rappel' ? (v.lane === 1 ? 0 : Math.PI / 2) : kind === 'air' ? 0 : Math.PI / 2
  return { ride, start: { ...ridePosition(ride, t), side: 'red', gate: v.lane, yaw } }
}
export const smooth = (x: number) => {
  x = clamp(x, 0, 1)
  return x * x * (3 - 2 * x)
}
export function ridePosition(r: Ride, time: number) {
  const k = rideProgress(r, time)
  const { x, z } = r.to
  if (k === 1) return point(x, z, r.to.y)
  if (r.kind === 'boat')
    return point(
      x + 1.43 * (1 - smooth((k - 0.64) / 0.36)),
      z,
      -2.61 + 3.12 * smooth(k / 0.78) - 0.51 * smooth((k - 0.84) / 0.16),
    )
  if (r.kind === 'train') return point(x + 2.14 * (1 - k), z, 0.825 * (1 - smooth((k - 0.485) / 0.46)))
  const sway = Math.sin(Math.PI * k)
  const side = x < 0
  const kick =
    r.kind === 'rappel'
      ? (sway * (0.38 + 0.27 * Math.sin(4 * Math.PI * k)) - 0.31) * (1 - smooth((k - 0.78) / 0.18))
      : 0
  return point(
    x + (side ? kick : 0),
    z + (side ? 0 : kick),
    (r.kind === 'air' ? 6.45 : 8.91) * (1 - smooth(k)),
  )
}
export function disembark(p: Player, time: number) {
  const r = p.raider!,
    ride = r.ride
  if (!ride) return false
  Object.assign(p, ridePosition(ride, time))
  if (ride.kind === 'rappel') {
    const face = ride.to.x < 0 ? Math.PI / 2 : 0
    if (ride.watchAt === undefined) p.yaw = face + Math.PI * smooth((rideProgress(ride, time) - 0.73) / 0.24)
    else if (time <= ride.watchAt) p.yaw = face + Math.PI * smooth((time - ride.start - 0.19) / 0.45)
    else if (!hanging(ride, time) && r.action === 'scope') {
      delete r.action
      delete r.until
    }
  }
  p.grounded = time >= ride.end
  if (p.grounded) {
    delete r.ride
    r.inserted = true
    p.cooldown = 0.38
    return false
  }
  return true
}

// Vehicle exits land part-way into an approach. Join the lane at its
// nearest safe bend so a boarding party never doubles back to the pier.
export function approach(plan: Plan, r: Raider, alternate: boolean) {
  const gate = plan.front!.gates[r.lane]
  const regular = gate.routes[alternate ? 1 : 0]
  if (!r.inserted) return regular
  if (plan.id === 'metro') return regular.slice(1)
  if (plan.id === 'storm') {
    if (!r.lane) return alternate ? regular.slice(2) : [point(-19, 15.85), ...regular.slice(3)]
    return [point(29.46, 1.75), point(29.46, -1.9), point(22.5, -2.8), ...gate.routes[0].slice(3)]
  }
  if (!r.lane) return [point(-37, -5.5), point(-33.5, 0.45), ...gate.routes[1].slice(3)]
  return alternate
    ? [
        point(0.65, -7.5),
        point(-3.65, -5.65),
        point(-5.5, 4.5),
        point(2.5, 8.8),
        point(7.5, 11),
        gate.routes[0].at(-1)!,
      ]
    : [point(5.03, -7.25), point(6.2, -2.12), point(8.9, 4.7), ...regular.slice(3)]
}

// The motion curve used by the wheels must also drive bullet occlusion.
export const travel = (v: Transport, t: number) => {
  if (t < v.open) return (1 - clamp((t - v.time) / (v.open - v.time), 0, 1)) ** 2
  if (t > v.leave) return clamp((t - v.leave) / (v.end - v.leave), 0, 1) ** 1.75
  return 0
}
export function trainOffset(v: Transport, t: number) {
  return travel(v, t) * 28.1
}
export function doors(v: Transport, t: number) {
  return smooth((t - v.open + 0.43) / 0.43) * (1 - smooth((t - v.leave + 0.47) / 0.47))
}

// Keep a static raised track separate from the two moving hulls. Only
// a match-local copy of Last Stop receives these blocks.
export class Railway {
  private base: number
  private plan: Plan
  constructor(plan: Plan) {
    this.plan = plan
    this.base = plan.blocks.length
  }
  tick(s: State) {
    const v = s.wave?.transport,
      t = s.time,
      b = this.plan.blocks
    b.length = this.base
    if (v?.kind !== 'train' || t > v.end) return
    for (const car of cars) {
      const z = car + trainOffset(v, t)
      if (z - 6.59 > this.plan.halfZ) continue
      const add = (x: number, w: number, a: number, h: number, bottom = 0.59, top = 3.88) => {
        b.push({
          x,
          z: z + (a + h) / 2,
          w,
          d: h - a,
          top,
          bottom,
          surface: 'metal',
          kind: 'wall',
          model: 'carriage',
        })
      }
      // Trace the moving leaves and the recessed vestibule. A defender
      // on the platform can hit a soldier as soon as the doors part.
      const open = 0.87 * doors(v, t)
      if (open < 0.001) {
        add(trainX, 3.56, -6.59, 6.59)
        continue
      }
      add(trainX + 0.76, 2.04, -6.59, 6.59)
      const side = trainX - 1.02
      add(side, 1.52, -6.59, 6.59, 0.59, 0.82)
      add(side, 1.52, -6.59, 6.59, 3.12)
      add(side, 1.52, -6.59, -doorOffset - open, 0.82, 3.12)
      add(side, 1.52, -doorOffset + open, doorOffset - open, 0.82, 3.12)
      add(side, 1.52, doorOffset + open, 6.59, 0.82, 3.12)
    }
  }
}

// A late joiner receives just the timetable. Reconstruct the same solids
// for prediction, pickup prompts, debris and sound at the snapshot time.
const snapshots = new WeakMap<State, { time: number; train: Transport; plan: Plan }>()
export function collisionPlan(s: State) {
  const base = maps[s.map],
    train = s.wave?.transport
  if (train?.kind !== 'train') return base
  const previous = snapshots.get(s)
  if (previous?.time === s.time && previous.train === train) return previous.plan
  const plan = { ...base, blocks: [...base.blocks] }
  new Railway(plan).tick(s)
  snapshots.set(s, { time: s.time, train, plan })
  return plan
}
