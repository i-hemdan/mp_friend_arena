import type { Plan, Position } from './maps/plan.ts'
import { along, clamp, direction, distance, eyeOf, gap, inside, traceMap } from './physics.ts'
import type { Cloud, Grenade, Payload, Player, State } from './rules.ts'

export const panelWidth = 1.37,
  panelDepth = 0.543,
  panelHeight = 1.53,
  panelBottom = 0.391
export const windup = 0.94
// Resolve the closest plane intersection before the operator or followers.
// There is no protection at the sides or below the bottom edge.
export function shieldHit(p: Player, origin: Position, dir: Position, pad = 0) {
  if (!p.raider?.guard || !p.hp || p.raider.ride) return Infinity
  const dx = -Math.sin(p.yaw),
    dz = -Math.cos(p.yaw)
  const along = dir.x * dx + dir.z * dz
  if (Math.abs(along) < 0.001) return Infinity
  const ox = origin.x - p.x,
    oz = origin.z - p.z
  const t = (panelDepth - ox * dx - oz * dz) / along
  if (t < 0) return Infinity
  const y = origin.y + dir.y * t - p.y
  if (y < panelBottom - pad || y > panelBottom + panelHeight + pad) return Infinity
  return Math.abs((ox + dir.x * t) * dz - (oz + dir.z * t) * dx) < panelWidth / 2 + pad ? t : Infinity
}
export const cloudLife = 6.25
export function cloudShape(c: Cloud, t: number) {
  const age = t - c.time
  const build = clamp(age / 0.82, 0, 1)
  const fade = clamp((cloudLife - age) / 1.44, 0, 1)
  return {
    x: c.x + Math.max(0, age) * 0.073,
    z: c.z,
    y: c.y + 1.06 * build,
    radius: (0.34 + 2.68 * build) * Math.sqrt(fade),
    alpha: build * fade,
  }
}
// The same expanding volumes drive the visual smoke and the sight test.
// Integrate only the segment between the two eyes, including when inside.
export function smokeDepth(s: State, from: Position, to: Position) {
  const clouds = s.wave?.smoke
  if (!clouds?.length) return 0
  const length = gap(from, to)
  if (length < 0.001) return 0
  const dx = (to.x - from.x) / length,
    dy = (to.y - from.y) / length,
    dz = (to.z - from.z) / length
  let sum = 0
  for (const c of clouds) {
    const o = cloudShape(c, s.time)
    const x = o.x - from.x,
      y = o.y - from.y,
      z = o.z - from.z
    const u = x * dx + y * dy + z * dz
    const r2 = o.radius ** 2 - (x * x + y * y + z * z - u * u)
    if (r2 <= 0) continue
    const half = Math.sqrt(r2)
    sum += Math.max(0, Math.min(length, u + half) - Math.max(0, u - half)) * o.alpha
  }
  return sum
}

function canister(s: State, p: Player, aim: Position, payload: Payload): Grenade {
  const from = eyeOf(p)
  const k = Math.min(1, 18 / Math.max(0.01, distance(from, aim)))
  const sec = clamp(distance(from, aim) / 13, 0.77, 1.35)
  const velocity = {
    x: ((aim.x - from.x) * k) / sec,
    z: ((aim.z - from.z) * k) / sec,
    y: clamp((aim.y + 0.19 - from.y) / sec + 7 * sec, -3, 11),
  }
  // Negative ids cannot collide with launcher rounds. A squad may only
  // release one at a time, including across a host update.
  const id = -1 - Math.round(s.time * 1000) * 16 - Number(p.id.replace('raid', '') || 0)
  return {
    ...from,
    id: Number.isFinite(id) ? id : -1 - Math.round(s.time * 1000),
    owner: p.id,
    payload,
    velocity,
    life: sec + (payload === 'smoke' ? 0.26 : 1.18),
  }
}
export function throwCanister(s: State, p: Player, aim: Position, payload: Payload) {
  if (s.wave && p.hp && p.raider) s.grenades.push(canister(s, p, aim, payload))
}

// Check the throw from where the windup ends. Replay a short coarse
// arc using the same sweep as the live grenade to catch low lintels.
export function canThrow(plan: Plan, s: State, p: Player, aim: Position, payload: Payload) {
  const g = canister(s, p, aim, payload)
  for (let step = 0; step < 68; step++) {
    const state = bounce(plan, g, 1 / 24)
    if (state === 'lost') return false
    if (state === 'open' || g.settled) break
  }
  return gap(g, aim) < (payload === 'frag' ? 3.1 : 4) && gap(p, g) > (payload === 'frag' ? 4.9 : 1.65)
}

// Timed grenades bounce. They cannot detonate on an invisible surface
// below the rig, and keep their fuse when hitting a doorway or the floor.
export function bounce(plan: Plan, g: Grenade, dt: number) {
  g.life -= dt
  if (!g.settled) {
    const v = g.velocity
    v.y -= 14 * dt
    const speed = Math.max(0.0001, Math.hypot(v.x, v.y, v.z))
    const d = { x: v.x / speed, y: v.y / speed, z: v.z / speed }
    const hit = traceMap(plan, g, d, 0.083)
    const step = speed * dt
    const next = along(g, d, clamp(hit.t - 0.003, 0, step))
    Object.assign(g, next)
    if (hit.t <= step + 0.003) {
      if (hit.surface === 'sky' || (g.y < 0.1 && plan.front?.water.some(b => inside(g, b)))) return 'lost'
      const n = hit.normal
      const dot = v.x * n.x + v.y * n.y + v.z * n.z
      v.x = (v.x - 1.4 * dot * n.x) * 0.38
      v.z = (v.z - 1.4 * dot * n.z) * 0.38
      v.y = (v.y - 1.4 * dot * n.y) * 0.58
      if (n.y > 0.65 && Math.abs(v.y) < 1.65) {
        v.x = v.y = v.z = 0
        g.settled = true
      }
    }
  }
  return g.life > 0 ? 'live' : 'open'
}

export function blindMuzzle(p: Player) {
  const eye = eyeOf(p)
  return along({ ...eye, y: eye.y + 0.51 }, direction(p.yaw, 0), 0.079)
}
