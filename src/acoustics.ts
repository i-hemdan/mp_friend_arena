import { along, clamp, eyeOf, gap, indoors, inside, poses, visible, type Stance } from './physics.ts'
import type { Plan, Position } from './maps/plan.ts'
import type { Player, Shot } from './rules.ts'

// Use a smooth tail with finite support. No step outside the appropriate
// radius reaches the Web Audio graph, even at maximum user volume.
export function distanceGain(distance: number, reach: number) {
  const t = Math.min(1, Math.max(0, distance / reach))
  return (1 - t) ** 2 * (1 + 0.8 * t)
}

export function footstep(stance: Stance, sprint: boolean, distance: number) {
  const { volume, reach } = poses[stance]
  const run = sprint && stance === 'stand'
  return volume * (run ? 1.24 : 1) * distanceGain(distance, run ? reach * 1.18 : reach)
}

export const occludedGain = 0.48
export function stepMix(plan: Plan, listener: Player, source: Player) {
  const self = listener === source
  const level = footstep(source.stepStance, source.stepSprint, gap(listener, source)) * (self ? 0.64 : 1)
  const blocked =
    level > 0 && !self && !visible(plan, eyeOf(listener), { x: source.x, z: source.z, y: source.y + 0.23 })
  return { level, blocked }
}
export function audibleStep(plan: Plan, listener: Player, source: Player) {
  const { level, blocked } = stepMix(plan, listener, source)
  return level * (blocked ? occludedGain : 1) > 0.004
}

// Closest approach on a finite, server-resolved ray. A volley gets one
// crack, and a direct hit gets hit audio instead of an additional flyby.
export function closestPass(plan: Plan, listener: Player, shot: Shot) {
  if (!listener.hp || listener.id === shot.owner || shot.impacts.some(hit => hit.target === listener.id))
    return
  const eye = eyeOf(listener),
    o = shot.origin
  let best: { point: Position; distance: number; travel: number } | undefined
  for (const { at } of shot.impacts) {
    const d = { x: at.x - o.x, y: at.y - o.y, z: at.z - o.z }
    const length = gap(o, at)
    if (length < 1) continue
    const travel = ((eye.x - o.x) * d.x + (eye.y - o.y) * d.y + (eye.z - o.z) * d.z) / length
    if (travel < 0.75 || travel >= length - 0.07) continue
    const point = along(o, d, travel / length)
    const distance = gap(eye, point)
    if (distance < (best?.distance ?? 1.65) && visible(plan, eye, point)) best = { point, distance, travel }
  }
  return best
}

export function reportMix(metres: number) {
  const blend = clamp((metres - 12) / 23, 0, 1),
    level = distanceGain(metres, 66)
  return { near: level * (1 - blend * 0.86), far: level * blend, seconds: metres / 343 }
}

export function reflections(plan: Plan, at: Position) {
  if (indoors(plan))
    return plan.light === 'night'
      ? { delay: 0.074, feedback: 0.43, wet: 0.27, cutoff: 3840 }
      : { delay: 0.039, feedback: 0.32, wet: 0.235, cutoff: 4650 }
  if (plan.blocks.some(b => b.bottom > at.y && inside(at, b)))
    return { delay: 0.032, feedback: 0.27, wet: 0.218, cutoff: 3300 }
  return {
    delay: plan.light === 'sunset' ? 0.146 : plan.light === 'day' ? 0.106 : 0.121,
    feedback: 0.18,
    wet: 0.112,
    cutoff: 2860,
  }
}
