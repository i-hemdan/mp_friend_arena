import type { Plan } from './maps/plan.ts'
import { walk } from './movement.ts'
import { posture } from './traversal.ts'
import { gap, poses, step as stepHeight, support, type Body } from './physics.ts'
import type { Command, Player } from './rules.ts'

export function body(p: Body): Body {
  const { x, y, z, stance, grounded, vx, vy, vz, grace, jumpQueue } = p
  return {
    x,
    y,
    z,
    stance,
    grounded,
    vx,
    vy,
    vz,
    grace,
    jumpQueue,
    lean: p.lean,
    rise: p.rise,
    slide: p.slide,
    slideRest: p.slideRest,
    climb: p.climb ? { ...p.climb } : undefined,
  }
}

const step = 1 / 60

// Render a local jump from takeoff through landing, even on a slow connection.
// Only the host can confirm a takeoff or decide where the player actually lands.
export class GuestMotion {
  private elapsed = 0
  private received = -1
  private age = 0
  private takeoff = -1
  private pendingClimb = -1
  jump = false

  reset() {
    this.elapsed = this.age = 0
    this.received = this.takeoff = this.pendingClimb = -1
    this.jump = false
  }

  update(plan: Plan, pos: Body, me: Player, input: Command, time: number, dt: number, carrying = false) {
    if (time !== this.received) {
      // The local vault may have started slightly closer to cover. A
      // rejected vault can end within two metres on the opposite side
      // of a box, where normal position smoothing cannot bring us back.
      const denied = this.pendingClimb >= 0 && time - this.pendingClimb > 0.4
      if (me.climb || denied || gap(pos, me) > 2) {
        this.elapsed = 0
        this.takeoff = this.pendingClimb = -1
        Object.assign(pos, body(me))
      }
      this.received = time
      this.age = 0
      // A grounded snapshot can still be in flight when Space is pressed.
      // Match the host's takeoff and landing as a pair. This also prevents
      // late descending samples from bouncing the player up after landing.
      if (this.takeoff >= 0) {
        const confirmed = me.takeoffTime > this.takeoff
        if (confirmed ? me.grounded : time - this.takeoff > 0.45) this.takeoff = -1
      }
      if (!pos.climb && this.takeoff < 0 && (me.grounded !== pos.grounded || Math.abs(me.y - pos.y) > 0.55)) {
        pos.y = me.y
        pos.vy = me.vy
        pos.grounded = me.grounded
        pos.grace = me.grace
        pos.jumpQueue = me.jumpQueue
      }
    }
    if (this.age >= 0.35) return
    this.elapsed += dt
    while (this.elapsed >= step) {
      const vy = pos.vy,
        climbing = pos.climb
      walk(plan, pos, { ...input, jump: this.jump }, step, carrying)
      this.jump = false
      if (!climbing && pos.climb) this.pendingClimb = time
      if (pos.vy > 0 && vy <= 0) this.takeoff = time
      const blend = 1 - Math.exp(-step * 10)
      const lead = Math.min(this.age + step, 0.08)
      // A delayed velocity can extrapolate through a corner. Apply only
      // corrections that fit, and keep the feet attached to ramps.
      const at = {
        x: pos.x + (me.x + me.vx * lead - pos.x) * blend,
        z: pos.z + (me.z + me.vz * lead - pos.z) * blend,
      }
      const floor = support(plan, at, pos.y, poses[pos.stance].height)
      if (!pos.climb && Number.isFinite(floor) && (!pos.grounded || pos.y - floor <= stepHeight)) {
        pos.x = at.x
        pos.z = at.z
        pos.y = pos.grounded ? floor : Math.max(pos.y, floor)
        // A correction can carry an already leaning shoulder into a wall.
        // Recheck clearance without applying any additional animation.
        if (pos.lean || pos.rise) posture(plan, pos, input, 0, false)
      }
      this.elapsed -= step
      this.age += step
    }
  }
}
