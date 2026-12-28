import type { Block, Plan, Point, Position, Rect, Surface } from './maps/plan.ts'

export type Stance = 'stand' | 'crouch' | 'prone'
export const poses = {
  stand: { height: 1.86, eye: 1.62, speed: 5.45, stride: 1.78, volume: 0.37, reach: 16 },
  crouch: { height: 1.25, eye: 1.04, speed: 2.75, stride: 1.21, volume: 0.16, reach: 7.5 },
  prone: { height: 0.53, eye: 0.39, speed: 1.4, stride: 0.95, volume: 0.085, reach: 3.8 },
}
export const radius = 0.34,
  step = 0.3
const eps = 1e-6
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const gap = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y)
export const facing = (a: Point, b: Point) => Math.atan2(a.x - b.x, a.z - b.z)
export const angleDelta = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
export type Posture = { stance: Stance; lean?: number; rise?: number; yaw?: number }
// Lean is signed metres in the body's local right direction. Keep the
// sight line, head volume, upper torso and replicated skeleton in agreement.
export const eyeShift = (p: Posture) => (p.rise ?? 0) - 0.32 * (p.lean ?? 0) ** 2
export const eyeOf = (p: Position & Posture, yaw = p.yaw ?? 0): Position => ({
  x: p.x + (p.lean ? Math.cos(yaw) * p.lean : 0),
  z: p.z - (p.lean ? Math.sin(yaw) * p.lean : 0),
  y: p.y + poses[p.stance].eye + eyeShift(p),
})
export const chestOf = (p: Position & Posture): Position => {
  const eye = eyeOf(p)
  return {
    x: p.x + (eye.x - p.x) * 0.62,
    y: p.y + (poses[p.stance].height + eyeShift(p)) * 0.62,
    z: p.z + (eye.z - p.z) * 0.62,
  }
}
export const direction = (yaw: number, pitch: number): Position => ({
  x: -Math.sin(yaw) * Math.cos(pitch),
  y: Math.sin(pitch),
  z: -Math.cos(yaw) * Math.cos(pitch),
})
export const along = (p: Position, d: Position, t: number): Position => ({
  x: p.x + d.x * t,
  y: p.y + d.y * t,
  z: p.z + d.z * t,
})
export const inside = (p: Point, b: Rect, pad = 0) =>
  Math.abs(p.x - b.x) < b.w / 2 + pad - eps && Math.abs(p.z - b.z) < b.d / 2 + pad - eps
function slopeX(b: Block) {
  return b.up === 'W' ? -b.top / b.w : b.up === 'E' ? b.top / b.w : 0
}
function slopeZ(b: Block) {
  return b.up === 'N' ? -b.top / b.d : b.up === 'S' ? b.top / b.d : 0
}
function plane(b: Block, p: Point) {
  return b.up ? b.top * 0.5 + (p.x - b.x) * slopeX(b) + (p.z - b.z) * slopeZ(b) : b.top
}
export function topAt(b: Block, p: Point) {
  return b.up ? clamp(plane(b, p), 0, b.top) : b.top
}

export function materialAt(plan: Plan, p: Position): Surface {
  if (p.y > 0.01)
    for (const b of plan.blocks) {
      if (inside(p, b, radius) && Math.abs(topAt(b, p) - p.y) < 0.05) return b.surface
    }
  for (let i = plan.floors.length - 1; i >= 0; i--) {
    const f = plan.floors[i]
    if (inside(p, f, 0.0001)) return f.surface
  }
  return plan.base
}

// Clip a ray to the half-spaces of a convex solid. The last plane is the
// actual incline, so ground hits, sight tests and bridge underpasses agree.
export function rayBlock(p: Position, d: Position, b: Block, pad = 0) {
  const vx = d.x || 1e-12,
    vz = d.z || 1e-12
  const x0 = (b.x - b.w / 2 - pad - p.x) / vx,
    x1 = (b.x + b.w / 2 + pad - p.x) / vx
  const z0 = (b.z - b.d / 2 - pad - p.z) / vz,
    z1 = (b.z + b.d / 2 + pad - p.z) / vz
  let entry = Math.max(0, Math.min(x0, x1), Math.min(z0, z1))
  let exit = Math.min(Math.max(x0, x1), Math.max(z0, z1))
  if (entry > exit) return Infinity
  const bottom = b.bottom - pad - p.y
  if (d.y > 0) entry = Math.max(entry, bottom / d.y)
  else if (d.y < 0) exit = Math.min(exit, bottom / d.y)
  else if (bottom > 0) return Infinity
  const top = plane(b, p) + pad - p.y
  const slope = b.up ? d.y - d.x * slopeX(b) - d.z * slopeZ(b) : d.y
  if (slope > 0) exit = Math.min(exit, top / slope)
  else if (slope < 0) entry = Math.max(entry, top / slope)
  else if (top < 0) return Infinity
  return entry <= exit ? entry : Infinity
}
export function rayMap(plan: Plan, p: Position, d: Position, max = Infinity, pad = 0) {
  if (d.y < 0) max = Math.min(max, (pad - p.y) / d.y)
  if (d.y > 0) max = Math.min(max, (plan.height - pad - p.y) / d.y)
  for (const b of plan.blocks) max = Math.min(max, rayBlock(p, d, b, pad))
  return max
}
export const indoors = (plan: Plan) =>
  plan.light === 'interior' || plan.light === 'night' || plan.light === 'station' || plan.light === 'atrium'

// Use the same convex sweep as AI and weapon collision. Resolve the winning
// face only once, including the angled face and the underside of a bridge.
export function traceMap(plan: Plan, p: Position, d: Position, pad = 0) {
  let t = d.y > 0 ? (plan.height - pad - p.y) / d.y : d.y < 0 ? (pad - p.y) / d.y : Infinity
  let block: Block | undefined
  for (const b of plan.blocks) {
    const hit = rayBlock(p, d, b, pad)
    if (hit < t) {
      t = hit
      block = b
    }
  }
  const at = along(p, d, t)
  if (!block) {
    const surface: Surface | 'sky' =
      d.y < 0
        ? plan.front?.water.some(r => inside(at, r, 0.0001))
          ? 'sky'
          : materialAt(plan, { ...at, y: 0 })
        : indoors(plan)
          ? 'concrete'
          : 'sky'
    return { t, at, surface, normal: { x: 0, y: d.y < 0 ? 1 : -1, z: 0 } }
  }
  const b = block
  let normal: Position
  if (Math.abs(at.y - plane(b, at) - pad) < eps) {
    const x = -slopeX(b),
      z = -slopeZ(b),
      len = Math.hypot(x, z, 1)
    normal = { x: x / len, y: 1 / len, z: z / len }
  } else if (Math.abs(at.y - b.bottom + pad) < eps) normal = { x: 0, y: -1, z: 0 }
  else if (Math.abs(Math.abs(at.x - b.x) - b.w / 2 - pad) < eps)
    normal = { x: Math.sign(at.x - b.x), y: 0, z: 0 }
  else normal = { x: 0, y: 0, z: Math.sign(at.z - b.z) }
  const sky =
    b.opening && at.y - pad > b.opening.sill && Math.abs(b.z ? at.x : at.z) + pad < b.opening.width / 2
  return { t, at, surface: sky ? ('sky' as const) : b.surface, normal }
}
export function visible(plan: Plan, p: Position, q: Position) {
  const d = { x: q.x - p.x, y: q.y - p.y, z: q.z - p.z }
  for (const b of plan.blocks) if (rayBlock(p, d, b) < 0.99999) return false
  return true
}

// Find a surface at the given location without crossing solid walls. A
// bridge has a finite underside and may have a second valid floor below it.
export function support(plan: Plan, p: Point, y: number, height = poses.stand.height, reach = step) {
  let floor = 0,
    roof = plan.height
  for (const b of plan.blocks) {
    if (!inside(p, b, radius)) continue
    if (b.model === 'track') return Infinity
    if (b.bottom >= y + height - eps) {
      roof = Math.min(roof, b.bottom)
      continue
    }
    const top = topAt(b, p)
    if (top > y + reach + eps) return Infinity
    floor = Math.max(floor, top)
  }
  // Only the bridge supports travel over open sea. Test after the solids
  // so a deck above the water can still be crossed from either side.
  if (!floor && plan.front?.water.some(r => inside(p, r, radius))) return Infinity
  return Math.max(floor, y) + height > roof + eps ? Infinity : floor
}
export type Climb = { from: Position; to: Position; top: number; elapsed: number; duration: number }
export type Body = Position &
  Posture & {
    climb?: Climb
    slide?: number
    slideRest?: number
    vx: number
    vy: number
    vz: number
    grounded: boolean
    grace: number
    jumpQueue: number
  }
export const gravity = 17.8
export function move(plan: Plan, p: Body, dx: number, dz: number, dt: number, jump = false) {
  const h = poses[p.stance].height
  if (p.stance !== 'stand') p.jumpQueue = 0
  else if (jump) p.jumpQueue = 0.12
  if (p.grounded) p.grace = 0.09
  if (p.jumpQueue > 0 && (p.grounded || p.grace > 0)) {
    p.vy = 5.6
    p.grounded = false
    p.grace = p.jumpQueue = 0
  }
  p.grace = Math.max(0, p.grace - dt)
  p.jumpQueue = Math.max(0, p.jumpQueue - dt)
  // Short substeps also cover low frame rates on clients predicting input.
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.145))
  for (let i = 0; i < n; i++) {
    for (const axis of ['x', 'z'] as const) {
      const delta = (axis === 'x' ? dx : dz) / n
      if (Math.abs(delta) < eps) continue
      const x0 = p[axis]
      p[axis] += delta
      const floor = support(plan, p, p.y, h)
      if (!Number.isFinite(floor)) {
        p[axis] = x0
        if (axis === 'x') p.vx = 0
        else p.vz = 0
        continue
      }
      if (floor > p.y || (p.grounded && p.y - floor <= step)) p.y = floor
      else if (floor < p.y - step) p.grounded = false
    }
    if (!p.grounded) {
      const floor = support(plan, p, p.y, h)
      p.vy -= (gravity * dt) / n
      let y = p.y + (p.vy * dt) / n
      let roof = plan.height
      if (p.vy > 0)
        for (const b of plan.blocks) {
          if (inside(p, b, radius) && b.bottom >= p.y + h - eps) roof = Math.min(roof, b.bottom)
        }
      if (y + h > roof) {
        y = roof - h
        p.vy = 0
      }
      if (y <= floor && Number.isFinite(floor)) {
        y = floor
        p.grounded = true
        p.vy = 0
      }
      p.y = y
    }
  }
}

// Sample the ground behind the player's eyes. A prone torso follows a ramp
// but stays level over a drop. Both the rig and the collision volumes use
// this same extent, so a boot cannot be hit on the other side of a wall.
export function proneSpan(plan: Plan, p: Position & { yaw: number }) {
  const dx = Math.sin(p.yaw),
    dz = Math.cos(p.yaw)
  let length = 0,
    y = p.y
  for (let i = 1; i <= 10; i++) {
    const d = (1.33 * i) / 10
    const q = { x: p.x + dx * d, z: p.z + dz * d }
    const surface = support(plan, q, y, poses.prone.height, 0.16)
    if (!Number.isFinite(surface)) break
    if (Math.abs(surface - y) < 0.16) y = surface
    length = d
  }
  return { length: Math.max(0.1, length), rise: y - p.y }
}

export function canWalk(plan: Plan, a: Position, b: Position) {
  // Exact 2D sweep keeps smoothed bot paths clear of convex corners,
  // including very short clips that discrete sampling could skip.
  const d = { x: b.x - a.x, z: b.z - a.z, y: 0 }
  const line = { x: a.x, z: a.z, y: 1 }
  for (const block of plan.blocks) {
    if (
      block.bottom === 0 &&
      block.top > Math.min(a.y, b.y) + step &&
      (block.kind === 'edge' || block.kind === 'wall' || block.kind === 'cover') &&
      rayBlock(line, d, block, radius - 0.00001) < 1
    )
      return false
  }
  const n = Math.max(1, Math.ceil(distance(a, b) / 0.24))
  const p = { x: a.x, z: a.z }
  let y = a.y
  for (let i = 1; i <= n; i++) {
    p.x = a.x + ((b.x - a.x) * i) / n
    p.z = a.z + ((b.z - a.z) * i) / n
    const next = support(plan, p, y)
    if (!Number.isFinite(next) || y - next > step + eps) return false
    y = next
  }
  return Math.abs(y - b.y) < 0.26
}
