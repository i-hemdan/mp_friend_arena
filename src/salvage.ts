import { collisionPlan } from './insertions.ts'
import type { Plan, Position } from './maps/plan.ts'
import { tossWeapon, type Loose } from './loose.ts'
import { direction, distance, eyeOf, gap, inside, visible } from './physics.ts'
import { weaponOf, weapons, type Drop, type Player, type State } from './rules.ts'

export const dropLifetime = 38
export const pickupFeedback = 1.35

// Deaths and respawns can reuse the same actor id. Each weapon has its
// own identity and host physics. Guests receive its pose and ammunition.
export class Salvage {
  private sequence = 0
  private falling = new Map<number, Loose>()
  release(plan: Plan, s: State, p: Player) {
    const { key, ammo, reserve } = weaponOf(p)
    const rounds =
      reserve < 0 ? Math.min(weapons[key].size, ammo + Math.ceil(weapons[key].size / 2)) : ammo + reserve
    // An exhausted special still falls. It has no ammo prompt or refill.
    const id = ++this.sequence
    const loose = tossWeapon(plan, p)
    this.falling.set(id, loose)
    const { x, y, z } = loose.pos
    s.drops.push({ id, key, rounds, time: s.time, yaw: p.yaw, spin: p.deaths % 2 ? 1 : -1, x, y, z })
    // Keep the newest drops through a resupply. Recycle older ones first.
    if (s.drops.length > 24) this.falling.delete(s.drops.shift()!.id)
  }
  update(plan: Plan, s: State, dt: number) {
    while (s.drops.length && s.time - s.drops[0].time > dropLifetime) this.falling.delete(s.drops.shift()!.id)
    for (const [id, obj] of this.falling) {
      const gun = s.drops.find(d => d.id === id)
      if (!gun) {
        this.falling.delete(id)
        continue
      }
      obj.advance(plan, dt)
      gun.x = obj.pos.x
      gun.y = obj.pos.y
      gun.z = obj.pos.z
      if (gun.y < 0.08 && plan.front?.water.some(w => inside(gun, w, 0.01))) {
        this.falling.delete(id)
        s.drops.splice(s.drops.indexOf(gun), 1)
        continue
      }
      if (obj.grounded) gun.normal = { x: obj.normal.x, y: obj.normal.y, z: obj.normal.z }
      else if (gun.normal) delete gun.normal
      if (obj.stopped) this.falling.delete(id)
    }
  }
}
export function transfer(p: Player, drop: Drop) {
  const spec = weapons[drop.key]
  const owned = p.slots.find(g => g.key === drop.key)
  const space = spec.size - (owned?.ammo ?? 0) + Math.max(0, spec.reserve - (owned?.reserve ?? 0))
  return { owned, rounds: Math.min(space, drop.rounds) }
}
export function nearbyPad(s: State, p: Player) {
  return s.pads.find(
    pad =>
      gap(pad, p) < 1.72 &&
      Math.abs(pad.y - p.y) < 1.3 &&
      visible(collisionPlan(s), eyeOf(p), { ...pad, y: pad.y + 0.8 }),
  )
}
export function nearbyDrop(s: State, p: Player, id?: number) {
  if (!p.hp || p.raider || !s.drops.length || id === 0) return
  let best: Drop | undefined,
    range = Infinity
  const eye = eyeOf(p),
    aim = direction(p.yaw, p.pitch)
  // In a pile, let a deliberate look override proximity. The prompt
  // and the press have the same ordering, including an overlapping pad.
  const score = (at: Position, owned: boolean) => {
    const dot =
      ((at.x - eye.x) * aim.x + (at.y - eye.y) * aim.y + (at.z - eye.z) * aim.z) /
      Math.max(0.01, gap(eye, at))
    return distance(p, at) - (owned ? 0.32 : 0) - Math.max(0, dot - 0.93) * 21
  }
  if (id === undefined) {
    const pad = nearbyPad(s, p)
    if (pad && !pad.remaining) {
      const have = p.slots.find(slot => slot.key === pad.weapon)
      const spec = weapons[pad.weapon]
      if (!have || have.ammo < spec.size || have.reserve < spec.reserve)
        range = score({ ...pad, y: pad.y + 0.8 }, !!have)
    }
  }
  for (const d of s.drops) {
    if (id !== undefined && id !== d.id) continue
    if (Math.abs(d.y - p.y) > 1.23 || s.time - d.time < 0.23) continue
    if (distance(p, d) > 1.75) continue
    const { rounds, owned } = transfer(p, d)
    if (!rounds || !visible(collisionPlan(s), eye, d)) continue
    const value = score(d, !!owned)
    if (value >= range) continue
    best = d
    range = value
  }
  return best
}
export function collect(s: State, p: Player, d: Drop) {
  const index = s.drops.indexOf(d)
  if (index < 0 || !p.hp || p.raider) return
  const { owned, rounds } = transfer(p, d)
  if (!rounds) return
  const spec = weapons[d.key]
  if (owned) {
    const magazine = Math.min(rounds, spec.size - owned.ammo)
    owned.ammo += magazine
    if (owned.reserve >= 0) owned.reserve += rounds - magazine
    if (owned === weaponOf(p)) p.reload = 0
  } else {
    const ammo = Math.min(spec.size, rounds)
    p.slots[p.active] = { key: d.key, ammo, reserve: spec.reserve < 0 ? -1 : rounds - ammo }
    p.reload = 0
    p.swap = 0.26
  }
  p.pickupCount++
  p.scavenged = { at: s.time, key: d.key, rounds }
  p.shield = 0
  d.rounds -= rounds
  if (d.rounds <= 0) s.drops.splice(index, 1)
}
