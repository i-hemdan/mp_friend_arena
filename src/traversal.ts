import type { Block, Plan, Position } from './maps/plan.ts'
import type { Command } from './rules.ts'
import {
  clamp,
  direction,
  eyeOf,
  inside,
  poses,
  radius,
  rayBlock,
  support,
  type Body,
  type Climb,
  type Posture,
} from './physics.ts'

export const fullLean = 0.435
const approach = (x: number, target: number, by: number) => x + clamp(target - x, -by, by)

// Sweep the head and both shoulder heights. A lower wall can catch a
// shoulder even if the camera ray would go straight over it.
export function leanLimit(plan: Plan, p: Position & Posture, yaw: number, side: number) {
  if (p.stance === 'prone' || !side) return 0
  const eye = poses[p.stance].eye + (p.rise ?? 0)
  const d = { x: Math.cos(yaw) * side, y: 0, z: -Math.sin(yaw) * side }
  const from = { x: p.x, y: p.y + eye, z: p.z }
  let reach = fullLean
  for (const b of plan.blocks) {
    if (!inside(p, b, fullLean + radius) || b.bottom > from.y + 0.23 || b.top < p.y + eye - 0.69) continue
    for (const [lower, size, factor] of [
      [0.035, 0.218, 1],
      [0.235, 0.283, 0.79],
      [0.435, 0.304, 0.48],
    ]) {
      from.y = p.y + eye - lower
      reach = Math.min(reach, rayBlock(from, d, b, size) / factor)
    }
    from.y = p.y + eye
    if (reach <= 0) break
  }
  return Math.max(0, reach - 0.002)
}

// Find the lip under the sight line. A slight rise in the open also lets
// players aim out of shallow depressions. A low ceiling always wins.
export function sightRise(plan: Plan, p: Position & Posture, yaw: number, pitch: number) {
  const eye = eyeOf({ ...p, stance: 'crouch', rise: 0 }, yaw)
  const d = direction(yaw, 0)
  let rise = 0.16
  for (const b of plan.blocks) {
    if (b.up || b.bottom > eye.y + 0.3 || b.top < p.y + 0.74 || b.top > p.y + 1.56 || !inside(p, b, 2.1))
      continue
    const dist = rayBlock({ ...eye, y: b.top - 0.005 }, d, b)
    if (dist > 1.52) continue
    rise = Math.max(rise, b.top + 0.204 - eye.y + Math.min(0.18, Math.max(0, -pitch) * dist))
  }
  return clamp(rise, 0, poses.stand.eye - poses.crouch.eye)
}

export function posture(plan: Plan, p: Body, c: Command, dt: number, running: boolean) {
  if (!p.grounded || p.stance === 'prone' || running || p.slide || p.climb) {
    p.rise = p.lean = 0
    return
  }
  if (p.stance !== 'crouch') p.rise = 0
  else if (c.aim || p.rise) {
    let rise = approach(p.rise ?? 0, c.aim ? sightRise(plan, p, c.yaw, c.pitch) : 0, dt * 3.4)
    if (rise)
      for (const b of plan.blocks)
        if (b.bottom >= p.y + poses.crouch.height - 1e-6 && inside(p, b, radius))
          rise = Math.min(rise, Math.max(0, b.bottom - p.y - poses.crouch.height - 0.01))
    p.rise = rise
  }
  if (!p.lean && !c.lean) return
  const want = approach(p.lean ?? 0, clamp(c.lean, -1, 1) * fullLean, dt * 2.75)
  const side = Math.sign(want)
  p.lean = side * Math.min(Math.abs(want), leanLimit(plan, p, c.yaw, side))
}

const point = (p: Position) => ({ x: p.x, y: p.y, z: p.z })
// Vault only authored cover. Crossing edge barriers or climbing the
// scenery would bypass the playable boundary, especially at sea.
export function climbPath(plan: Plan, p: Position, yaw: number): Climb | undefined {
  const d = direction(yaw, 0)
  let nearest: Block | undefined,
    distance = 0.88
  const test = { ...point(p), y: p.y + 0.39 }
  for (const b of plan.blocks) {
    if (
      b.kind !== 'cover' ||
      b.top > p.y + 1.49 ||
      b.top < p.y + 0.48 ||
      b.model === 'rail' ||
      b.model === 'airframe'
    )
      continue
    const dist = rayBlock(test, d, b)
    if (dist < distance) {
      distance = dist
      nearest = b
    }
  }
  if (!nearest || distance < 0.3) return
  const h = poses.stand.height,
    top = nearest.top + 0.027
  if (!Number.isFinite(support(plan, p, p.y, h + top - p.y))) return
  let mantle: Position | undefined
  // Validate the whole swept body above the obstacle, then look for
  // a walkable landing immediately beyond it. Deep boxes get a mantle.
  for (let i = 1; i <= 32; i++) {
    const length = i * 0.1
    const at = { x: p.x + d.x * length, y: top, z: p.z + d.z * length }
    if (!Number.isFinite(support(plan, at, top, h + 0.09, 0))) break
    if (length <= distance) continue
    if (inside(at, nearest, -radius) && !mantle) mantle = { ...at, y: nearest.top }
    if (inside(at, nearest, radius + 0.055)) continue
    const y = support(plan, at, p.y, h)
    if (Number.isFinite(y) && Math.abs(y - p.y) <= 0.3)
      return { from: point(p), to: { ...at, y }, top, elapsed: 0, duration: 0.43 + length * 0.105 }
    break
  }
  if (mantle) return { from: point(p), to: mantle, top, elapsed: 0, duration: 0.58 }
}

const ease = (x: number) => {
  x = clamp(x, 0, 1)
  return x * x * (3 - 2 * x)
}
export function advanceClimb(p: Body, dt: number) {
  const m = p.climb!
  const k = Math.min(1, (m.elapsed += dt) / m.duration)
  const across = ease((k - 0.31) / 0.44)
  p.x = m.from.x + (m.to.x - m.from.x) * across
  p.z = m.from.z + (m.to.z - m.from.z) * across
  p.y =
    m.from.y +
    (m.top - m.from.y) * ease(k / 0.31) +
    (m.to.y - m.top) * ease((k - 0.75) / 0.25) +
    0.062 * Math.sin(Math.PI * across)
  p.grounded = k === 1
  p.vx = p.vy = p.vz = p.jumpQueue = p.grace = 0
  p.lean = p.rise = 0
  if (k === 1) {
    Object.assign(p, m.to)
    p.climb = undefined
  }
}
