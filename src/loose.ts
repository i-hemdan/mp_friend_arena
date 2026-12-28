import { Vector3 } from 'three'
import type { Plan, Position, Surface } from './maps/plan.ts'
import { angleDelta, clamp, gravity, traceMap, eyeOf, direction } from './physics.ts'
import type { Player } from './rules.ts'

export type Contact = (sound: 'hull' | 'fall', at: Position, surface: Surface) => void
export const vector = (p: Position) => new Vector3(p.x, p.y, p.z)
const up = new Vector3(0, 1, 0)

// Sweep the path from the character to a detached piece first. It may start
// in front of a wall when the view model itself is drawn over that wall.
export function safeStart(plan: Plan, from: Position, to: Vector3, radius: number) {
  const p = vector(from),
    d = to.clone().sub(p)
  const len = d.length()
  if (len < 0.0001) return p
  d.divideScalar(len)
  const wall = traceMap(plan, p, d, radius)
  return p.addScaledVector(d, clamp(wall.t - 0.008, 0, len))
}

// Debris and dropped weapons. Sweep each step against the real convex solids. A
// settled piece stops doing collision queries until it is recycled.
export class Loose {
  pos: Vector3
  vel: Vector3
  normal = up.clone()
  radius: number
  stopped = false
  grounded = false
  touches = 0
  material: Surface = 'concrete'
  private bounce: number
  private friction: number
  constructor(pos: Vector3, velocity: Vector3, radius: number, bounce: number, friction: number) {
    this.pos = pos
    this.vel = velocity
    this.radius = radius
    this.bounce = bounce
    this.friction = friction
  }
  advance(plan: Plan, dt: number) {
    for (let elapsed = 0; elapsed < dt && !this.stopped; elapsed += 1 / 60) {
      this.grounded = false
      const step = Math.min(dt - elapsed, 1 / 60)
      this.vel.y -= gravity * step
      const speed = this.vel.length()
      if (speed < 0.0001) continue
      const d = this.vel.clone().divideScalar(speed)
      const hit = traceMap(plan, this.pos, d, this.radius)
      const travel = step * speed
      if (hit.t > travel) {
        this.pos.addScaledVector(d, travel)
        continue
      }
      const n = this.normal.copy(hit.normal)
      const normalSpeed = this.vel.dot(n)
      this.pos.addScaledVector(d, Math.max(0, hit.t)).addScaledVector(n, 0.001)
      if (normalSpeed >= 0) continue
      const horizontal = n.y > 0.6
      if (horizontal) {
        this.touches++
        if (hit.surface !== 'sky') this.material = hit.surface
      }
      // Split out the component normal to the surface. Tangential motion
      // gets friction, while small vertical bounces settle into a slide.
      this.vel.addScaledVector(n, -normalSpeed)
      if (horizontal) {
        const speed = this.vel.length()
        this.vel.multiplyScalar(Math.max(0, 1 - (this.friction * step) / Math.max(speed, 0.001)))
      }
      const bounce = -normalSpeed * this.bounce
      if (bounce > 0.56) this.vel.addScaledVector(n, bounce)
      else if (horizontal) this.grounded = true
      if (horizontal && this.vel.lengthSq() < 0.012) {
        this.stopped = true
        this.vel.set(0, 0, 0)
      } else if (horizontal && hit.t < travel) {
        // Allow sliding along a floor without giving up the wall sweep.
        const remaining = (travel - Math.max(0, hit.t)) / speed
        const slide = this.vel.clone()
        const length = slide.length()
        if (length > 0.0001) {
          slide.divideScalar(length)
          const next = traceMap(plan, this.pos, slide, this.radius)
          this.pos.addScaledVector(slide, clamp(next.t - 0.001, 0, remaining * length))
        }
      }
    }
  }
}

export function tossWeapon(plan: Plan, p: Player) {
  const spin = p.deaths % 2 ? 1 : -1
  const v = vector(p.impulse)
  if (p.stance === 'prone' && p.wound !== 'blast') v.y *= 0.25
  const hand = vector(eyeOf(p))
    .addScaledVector(up, -0.14)
    .addScaledVector(vector(direction(p.yaw, p.pitch)), 0.42)
  const start = safeStart(plan, eyeOf(p), hand, 0.065)
  const toss = v
    .multiplyScalar(0.48)
    .addScaledVector(vector(direction(p.yaw, 0)), 1.42)
    .addScaledVector(vector(direction(p.yaw - Math.PI / 2, 0)), spin * 1.12)
  toss.y += 1.44
  // A passenger is already stepping out. Carry that momentum through
  // the open door instead of leaving the gun on a departing floor.
  if (p.raider?.ride?.kind === 'train') {
    toss.x = Math.min(toss.x, -3.18)
    toss.z = clamp(toss.z, -0.82, 0.82)
  }
  return new Loose(start, toss, 0.063, 0.26, 6.7)
}

export class Fall {
  body: Loose
  backwards: boolean
  readonly time: number
  readonly yaw: number
  readonly turn: number
  readonly spin: number
  private touched = false
  private last: number
  constructor(p: Player) {
    this.time = this.last = p.hurtTime
    this.yaw = p.yaw
    this.spin = p.deaths % 2 ? -1 : 1
    const v = vector(p.impulse)
    const turn = angleDelta(p.yaw, Math.atan2(-v.x, -v.z))
    this.backwards = p.stance !== 'prone' && Math.abs(turn) > Math.PI / 2
    this.turn = p.stance === 'prone' ? 0 : angleDelta(0, turn + (this.backwards ? Math.PI : 0))
    if (p.stance === 'prone' && p.wound !== 'blast') v.y *= 0.25
    this.body = new Loose(vector(p).addScaledVector(up, 0.2), v, 0.194, 0.085, 11.6)
  }
  update(plan: Plan, t: number, contact?: Contact) {
    const dt = clamp(t - this.last, 0, 2.6)
    this.last = t
    this.body.advance(plan, dt)
    const age = t - this.time,
      down = clamp(age / 0.49, 0, 1)
    if (this.body.grounded && down > 0.77 && !this.touched) {
      this.touched = true
      contact?.('fall', this.body.pos, this.body.material)
    }
    return {
      down,
      age,
      yaw: this.yaw + this.turn * down,
      floor: this.body.grounded,
      flail: Math.sin(down * Math.PI) * this.spin,
    }
  }
}
