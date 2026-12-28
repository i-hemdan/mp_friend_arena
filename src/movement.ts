import type { Plan } from './maps/plan.ts'
import { distance, gravity, materialAt, move, poses, support, type Body } from './physics.ts'
import { type Player, type Command } from './rules.ts'
import { advanceClimb, climbPath, posture } from './traversal.ts'

export function walk(plan: Plan, p: Body, c: Command, dt: number, carrying = false) {
  if (
    c.jump &&
    !p.climb &&
    p.grounded &&
    p.stance === 'stand' &&
    c.stance === 'stand' &&
    c.forward > 0.45 &&
    !c.aim
  )
    p.climb = climbPath(plan, p, c.yaw)
  if (p.climb) {
    advanceClimb(p, dt)
    return false
  }
  if (p.slideRest) p.slideRest = Math.max(0, p.slideRest - dt)
  if (
    !p.slideRest &&
    p.grounded &&
    p.stance === 'stand' &&
    c.stance === 'crouch' &&
    Math.hypot(p.vx, p.vz) > 5.65
  ) {
    p.slide = 0.46
    p.slideRest = 1.65
  }
  if (p.slide && (!p.grounded || c.stance !== 'crouch' || c.aim || c.shoot)) p.slide = 0
  if (p.stance !== c.stance && Number.isFinite(support(plan, p, p.y, poses[c.stance].height)))
    p.stance = c.stance
  const sprinting = c.sprint && !c.lean && p.stance === 'stand' && !c.shoot && !c.aim && c.forward > 0
  const speed =
    (sprinting ? 7.8 : poses[p.stance].speed) *
    (c.aim ? 0.58 : 1) *
    (carrying ? 0.91 : 1) *
    (c.lean ? 0.64 : 1)
  const scale = speed / Math.max(1, Math.hypot(c.forward, c.right))
  const sin = Math.sin(c.yaw),
    cos = Math.cos(c.yaw)
  const x = (cos * c.right - sin * c.forward) * scale,
    z = (-sin * c.right - cos * c.forward) * scale
  // Limit the change of the whole velocity vector. This keeps diagonals and
  // reversals symmetric, with enough braking to stop on a narrow catwalk.
  const n = Math.max(1, Math.ceil(dt * 60)),
    step = dt / n
  for (let i = 0; i < n; i++) {
    if (p.slide) {
      p.slide = Math.max(0, p.slide - step)
      const decay = Math.max(0, 1 - step * 1.98)
      p.vx *= decay
      p.vz *= decay
      move(plan, p, p.vx * step, p.vz * step, step)
      if (!p.grounded || Math.hypot(p.vx, p.vz) < 1) p.slide = 0
      continue
    }
    const dx = x - p.vx,
      dz = z - p.vz
    const stopping = !x && !z
    const reversing = x * p.vx + z * p.vz < 0
    const accel = p.grounded ? (stopping ? 104 : reversing ? 124 : 74) : stopping ? 5.5 : 18
    const amount = Math.min(1, (accel * step) / Math.max(Math.hypot(dx, dz), 1e-8))
    p.vx += dx * amount
    p.vz += dz * amount
    move(plan, p, p.vx * step, p.vz * step, step, i === 0 && c.jump)
  }
  posture(plan, p, c, dt, sprinting)
  return sprinting
}

export function movePlayer(plan: Plan, p: Player, c: Command, dt: number, carrying: boolean, time: number) {
  const prev = { x: p.x, z: p.z },
    grounded = p.grounded,
    vy = p.vy
  p.sprinting = walk(plan, p, c, dt, carrying)
  const moved = distance(prev, p)
  p.moving = moved > 0.0001
  if (!p.grounded) {
    if (p.vy > 0 && vy <= 0) p.takeoffTime = time
    return
  }
  if (!grounded) {
    p.landTime = time
    p.landSpeed = Math.max(0, -vy + gravity * dt)
  }
  p.stepDistance += moved
  const stride = p.sprinting ? 2.08 : poses[p.stance].stride
  if ((moved > 0 && p.stepDistance >= stride) || !grounded) {
    p.steps++
    p.stepStance = p.stance
    p.stepSprint = p.sprinting
    p.stepDistance = grounded ? p.stepDistance % stride : 0
    p.material = materialAt(plan, p)
  }
}
