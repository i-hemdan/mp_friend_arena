import type { Plan, Position, Start } from './maps/plan.ts'
import type { Lane } from './maps/stronghold.ts'
import { angleDelta, canWalk, distance, eyeOf, facing, gap, poses, visible } from './physics.ts'
import { hostile, type Player } from './rules.ts'

type Heat = Position & { time: number; weight: number }
export type SpawnChoice = {
  start: Start
  score: number
  exposed: number
  nearest: number
  dangerous: boolean
}
// Probe the edges facing the observer. A single ray to the centre can miss
// exposed shoulders at a door frame or the top of a helmet behind cover.
export function exposedAt(plan: Plan, eye: Position, s: Position) {
  const head = { ...s, y: s.y + poses.stand.eye },
    body = { ...s, y: s.y + 0.95 }
  if (visible(plan, eye, head) || visible(plan, eye, body)) return true
  const d = Math.max(0.001, distance(s, eye))
  const x = (s.z - eye.z) / d,
    z = (eye.x - s.x) / d
  for (const side of [-1, 1]) {
    if (
      visible(plan, eye, { x: s.x + side * x * 0.3, y: s.y + 1.43, z: s.z + side * z * 0.3 }) ||
      visible(plan, eye, { x: s.x + side * x * 0.19, y: s.y + 1.81, z: s.z + side * z * 0.19 })
    )
      return true
  }
  return false
}
function escapePoints(plan: Plan, s: Start) {
  const exits: Position[] = []
  for (const angle of [0, -0.72, 0.72])
    for (const reach of [2.8, 5]) {
      const p = { x: s.x - Math.sin(s.yaw + angle) * reach, y: s.y, z: s.z - Math.cos(s.yaw + angle) * reach }
      if (!canWalk(plan, s, p)) break
      exits.push({ ...p, y: p.y + poses.stand.eye })
    }
  return exits
}
function hazards(plan: Plan, s: Start, enemies: Player[], exits: Position[]) {
  let nearest = Infinity,
    exposed = 0,
    cost = 0
  for (const q of enemies) {
    const d = gap(q, s),
      eye = eyeOf(q)
    nearest = Math.min(nearest, d)
    const aim = Math.abs(angleDelta(q.yaw, facing(q, s)))
    const sight = exposedAt(plan, eye, s)
    if (sight) {
      exposed++
      cost += 80 + Math.max(0, 20 - d) * 3 + (aim < 0.85 ? 32 : 0) + (q.cooldown > 0 && aim < 0.3 ? 55 : 0)
    }
    // Penalise a watched exit even if the start itself is in cover.
    for (const probe of exits) {
      if (!visible(plan, eye, probe)) continue
      const trained = Math.abs(angleDelta(q.yaw, facing(q, probe))) < 0.38
      cost += (trained ? 23 : 9) / Math.sqrt(exits.length)
    }
    cost += Math.max(0, 12 - d) * 3.6 + Math.max(0, 5 - d) * 20
  }
  return { cost, nearest, exposed }
}
export class Spawns {
  private heat: Heat[] = []
  private recent = new Map<Start, number>()
  private exits = new Map<Start, Position[]>()
  private plan: Plan
  constructor(plan: Plan) {
    this.plan = plan
    for (const s of plan.spawns) this.exits.set(s, escapePoints(plan, s))
  }
  death(p: Position, t: number) {
    this.heat.push({ x: p.x, y: p.y, z: p.z, time: t, weight: 42 })
  }
  used(start: Start, time: number) {
    this.recent.set(start, time)
  }
  rank(p: Player, players: Player[], time: number) {
    this.heat = this.heat.filter(h => time - h.time < 10)
    const alive = players.filter(q => q !== p && q.hp > 0)
    const enemies = alive.filter(q => hostile(p, q)),
      friends = alive.filter(q => !hostile(p, q))
    const list: SpawnChoice[] = []
    for (const s of this.plan.spawns) {
      // Team modes never flip the map or use free-for-all flank locations.
      if (p.team !== 'free' && s.side !== p.team) continue
      if (alive.some(q => gap(s, q) < 1.55)) continue
      const { cost, nearest, exposed } = hazards(this.plan, s, enemies, this.exits.get(s)!)
      let score = Math.min(18, nearest) * 1.3 - cost
      const last = this.recent.get(s) ?? -100
      score -= Math.max(0, 12 - time + last) * 2.3
      for (const h of this.heat)
        score -= h.weight * (1 - (time - h.time) / 10) * Math.max(0, 1 - distance(s, h) / 9)
      if (friends.length) {
        const near = Math.min(...friends.map(f => distance(f, s)))
        score += near > 4 && near < 12 ? 8 : near <= 4 ? -12 : 0
      }
      const dangerous = exposed > 0 || nearest < 5.5
      list.push({ start: s, score, exposed, nearest, dangerous })
    }
    return list.sort((a, b) => Number(a.dangerous) - Number(b.dangerous) || b.score - a.score)
  }
  choose(p: Player, players: Player[], time: number, rng: () => number, lane?: Lane, warned?: Start) {
    const list = this.rank(p, players, time)
    if (!list.length) throw new Error('No unoccupied start on ' + this.plan.id)
    // Prefer the squad's gate unless doing so exposes the new arrival.
    // Preserve a valid warning instead of rolling another location on every tick.
    const open = lane === undefined ? [] : list.filter(c => c.start.gate === lane && !c.dangerous)
    const candidates = open.length ? open : list
    const best = candidates[0]
    if (warned) {
      const old = list.find(c => c.start === warned)
      if (
        old &&
        (!old.dangerous ||
          (best.dangerous && old.exposed <= best.exposed && old.nearest >= Math.min(3, best.nearest)))
      )
        return old
    }
    const safe = candidates.filter(
      s => s.dangerous === best.dangerous && s.score >= best.score - 6 && s.exposed === best.exposed,
    )
    return safe[Math.floor(rng() * safe.length)] ?? best
  }
}
