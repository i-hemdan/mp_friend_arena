import {
  clamp,
  distance,
  gap,
  eyeOf,
  eyeShift,
  direction,
  along,
  rayMap,
  traceMap,
  indoors,
  inside,
  poses,
  proneSpan,
  visible,
} from './physics.ts'
import {
  equip,
  hostile,
  weaponOf,
  weapons,
  type Command,
  type Feedback,
  type Impact,
  type Shot,
  type Pad,
  type Player,
  type State,
  type Weapon,
} from './rules.ts'
import type { Plan, Position } from './maps/plan.ts'
import { raidDamage } from './holdout.ts'
import { hanging } from './insertions.ts'
import { nearbyDrop, nearbyPad, collect, pickupFeedback } from './salvage.ts'
import { blindMuzzle, bounce, cloudLife, shieldHit } from './equipment.ts'

export { nearbyPad }

function pickup(p: Player, pad: Pad) {
  const existing = p.slots.findIndex(g => g.key === pad.weapon)
  if (existing !== -1) {
    const owned = p.slots[existing],
      spec = weapons[pad.weapon]
    if (owned.ammo === spec.size && owned.reserve === spec.reserve) return
    p.active = existing === 0 ? 0 : 1
  }
  p.slots[p.active] = equip(pad.weapon)
  p.scavenged = undefined
  p.pickupCount++
  p.swap = 0.26
  p.reload = 0
  p.shield = 0
  pad.remaining = weapons[pad.weapon].respawn
}
export function inventory(s: State, p: Player, c: Command, dt: number) {
  if (p.scavenged && s.time - p.scavenged.at > pickupFeedback) p.scavenged = undefined
  p.cooldown = Math.max(0, p.cooldown - dt)
  p.swap = Math.max(0, p.swap - dt)
  if (c.select !== -1 && c.select !== p.active && !p.swap) {
    p.active = c.select
    p.reload = 0
    p.swap = 0.205
  }
  if (c.pickup && !p.swap && !p.raider) {
    const pad = nearbyPad(s, p)
    // A contested gun may have disappeared since the last snapshot.
    // Never turn a failed refill into a different swap. Zero means a pad.
    const drop = nearbyDrop(s, p, c.pickupId)
    if (drop) collect(s, p, drop)
    else if (!c.pickupId && pad && !pad.remaining) pickup(p, pad)
  }
  const slot = weaponOf(p),
    spec = weapons[slot.key]
  if (p.reload) {
    p.reload = Math.max(0, p.reload - dt)
    if (!p.reload) {
      const n = Math.min(spec.size - slot.ammo, slot.reserve < 0 ? spec.size : slot.reserve)
      slot.ammo += n
      if (slot.reserve > 0) slot.reserve -= n
    }
  }
  // A manual reload right after a shot must survive the fire-rate cooldown.
  if (!p.reload && !p.swap && (!p.cooldown || c.reload)) {
    if (!slot.ammo && slot.reserve === 0) {
      // An exhausted power weapon gives its slot back to a starter.
      const other = p.slots[1 - p.active]
      p.slots[p.active] = equip(other.key === 'pistol' ? 'rifle' : 'pistol')
      p.swap = 0.26
    } else if ((c.reload || !slot.ammo) && slot.ammo < spec.size && slot.reserve !== 0) p.reload = spec.load
  }
}

// Ray vs. vertical cylinder. Poses change both eye height and target volume;
// a prone target also has a row of low torso/leg volumes along the floor.
function cylinder(o: Position, d: Position, x: number, z: number, base: number, h: number, r: number) {
  const dx = o.x - x,
    dz = o.z - z
  const a = Math.max(1e-12, d.x * d.x + d.z * d.z),
    b = dx * d.x + dz * d.z
  const disc = b * b - a * (dx * dx + dz * dz - r * r)
  if (disc < 0) return Infinity
  const s = Math.sqrt(disc),
    dy = d.y || 1e-12
  const t0 = (base - o.y) / dy,
    t1 = (base + h - o.y) / dy
  const low = Math.max(0, (-b - s) / a, Math.min(t0, t1))
  return low <= Math.min((-b + s) / a, Math.max(t0, t1)) ? low : Infinity
}
export function hitTest(plan: Plan, o: Position, d: Position, q: Player, pad = 0) {
  const high = poses[q.stance].height + eyeShift(q)
  const prone = q.stance === 'prone'
  const eye = eyeOf(q)
  const head = cylinder(o, d, eye.x, eye.z, q.y + high - 0.36 - pad, 0.36 + pad * 2, 0.203 + pad)
  const waist = q.lean ? high * 0.38 : high - 0.35
  let body = cylinder(o, d, q.x, q.z, q.y - pad, waist + pad * 2, 0.317 + pad)
  if (q.lean) {
    // Shear the ray into a torso leaning from the pelvis to the neck.
    // The planted legs and the space vacated by the head stay separate.
    const base = q.y + waist
    const dx = (eye.x - q.x) / (high - 0.26 - waist),
      dz = (eye.z - q.z) / (high - 0.26 - waist)
    body = Math.min(
      body,
      cylinder(
        { x: o.x - dx * (o.y - base), y: o.y, z: o.z - dz * (o.y - base) },
        { x: d.x - dx * d.y, y: d.y, z: d.z - dz * d.y },
        q.x,
        q.z,
        base - pad,
        high - waist - 0.35 + 2 * pad,
        0.3 + pad,
      ),
    )
  }
  if (prone) {
    const { length: len, rise } = proneSpan(plan, q)
    for (let i = 1; i <= 4; i++) {
      const back = (len * i) / 4
      const x = q.x + Math.sin(q.yaw) * back,
        z = q.z + Math.cos(q.yaw) * back
      body = Math.min(
        body,
        cylinder(o, d, x, z, q.y + (rise * i) / 4 - pad, (i <= 2 ? 0.41 : 0.31) + pad * 2, 0.278 + pad),
      )
    }
  }
  return { t: Math.min(body, head), critical: head < body }
}

export const grenadeSpeed = 28,
  grenadeGravity = 9.8
const priority = { protected: 0, body: 1, head: 2, kill: 3 }

export class Arsenal {
  private plan: Plan
  private s: State
  private sequence = 0
  private rng: () => number
  private kill: (p: Player, q: Player) => void
  constructor(plan: Plan, s: State, rng: () => number, kill: (p: Player, q: Player) => void) {
    this.plan = plan
    this.s = s
    this.rng = rng
    this.kill = kill
  }
  private feedback(p: Player, kind: Feedback) {
    if (p.hitTime === this.s.time && priority[p.feedback] > priority[kind]) return
    p.hitTime = this.s.time
    p.feedback = kind
  }
  private damage(
    p: Player,
    q: Player,
    amount: number,
    src: Position,
    d: Position,
    weapon: Weapon,
    head = false,
  ) {
    if (q.hp <= 0 || this.s.winner || (q !== p && !hostile(p, q))) return
    if (q.shield > 0) {
      if (p !== q) this.feedback(p, 'protected')
      return
    }
    q.damageYaw = Math.atan2(q.x - src.x, q.z - src.z)
    q.hurtTime = this.s.time
    if (p.raider && !q.raider && this.s.wave)
      amount = raidDamage(this.s.difficulty, this.s.wave.number, amount)
    const absorbed = this.s.wave && q.overshield ? Math.min(q.overshield, amount) : 0
    if (absorbed && q.overshield !== undefined) {
      q.overshield -= absorbed
      if (!q.overshield) q.breakTime = this.s.time
    }
    q.hp = Math.max(0, q.hp - (amount - absorbed))
    const blast = weapon === 'launcher'
    const push = blast ? 3.8 + amount * 0.037 : weapon === 'shotgun' ? 5.8 : weapon === 'scout' ? 3.9 : 2.3
    q.wound = blast ? 'blast' : head ? 'head' : 'body'
    q.impulse = {
      x: d.x * push + q.vx * 0.48,
      z: d.z * push + q.vz * 0.48,
      y: Math.max(0, q.vy) * 0.45 + (blast ? 3.3 + amount * 0.022 : weapon === 'shotgun' ? 1.9 : 0.7),
    }
    if (p !== q) {
      p.hits++
      this.feedback(p, !q.hp ? 'kill' : head ? 'head' : 'body')
    }
    if (!q.hp) this.kill(p, q)
  }
  private trace(p: Player, weapon: Weapon, o: Position, d: Position, candidates: Player[]): Impact {
    const wall = traceMap(this.plan, o, d)
    let t = wall.t,
      target: Player | undefined,
      head = false
    for (const q of candidates) {
      const result = hitTest(this.plan, o, d, q)
      if (result.t < t) {
        target = q
        t = result.t
        head = result.critical
      }
    }
    // A bearer shields allies behind the plate and also blocks their
    // fire unless they actually step out to one side. Only his gun port
    // can shoot from inside it.
    let bearer: Player | undefined
    if (this.s.wave)
      for (const q of this.s.players) {
        if (!q.raider?.guard || q === p) continue
        const hit = shieldHit(q, o, d)
        if (hit < t) {
          t = hit
          bearer = q
        }
      }
    if (!bearer && !target) return { at: wall.at, normal: wall.normal, surface: wall.surface }
    const spec = weapons[weapon]
    const falloff =
      weapon === 'shotgun'
        ? clamp(1.45 - t / 10, 0.13, 1)
        : weapon === 'rifle'
          ? clamp(1.4 - t / 60, 0.7, 1)
          : 1
    if (bearer) {
      const r = bearer.raider!
      if (hostile(p, bearer)) {
        r.guard = Math.max(0, r.guard! - Math.round(spec.damage * falloff))
        r.guardHit = this.s.time
        if (!r.guard) r.plateTime = this.s.time
        this.feedback(p, 'protected')
      }
      const n = direction(bearer.yaw, 0)
      return {
        at: along(o, d, t),
        normal: n.x * d.x + n.z * d.z > 0 ? { x: -n.x, y: 0, z: -n.z } : n,
        surface: 'metal',
        target: bearer.id,
      }
    }
    if (!target) return { at: wall.at, normal: wall.normal, surface: wall.surface }
    const surface = target.shield > 0 ? 'protected' : head ? 'head' : 'armor'
    this.damage(p, target, Math.round((head ? spec.critical : spec.damage) * falloff), o, d, weapon, head)
    return { at: along(o, d, t), normal: { x: -d.x, y: -d.y, z: -d.z }, surface, target: target.id }
  }
  fire(p: Player, c: Command) {
    const slot = weaponOf(p)
    if (!c.shoot || p.climb || p.cooldown || p.reload || p.swap || !slot.ammo) return
    // A squadmate can issue an order between this bot's decisions.
    // Enforce committed hand/weapon animations on the actual fire tick.
    const r = p.raider
    if (
      r?.ride &&
      (!hanging(r.ride, this.s.time) ||
        p.shots ||
        r.action !== 'scope' ||
        this.s.time < r.until! ||
        slot.key !== 'scout')
    )
      return
    if (
      r?.action &&
      [
        'signal',
        'order',
        'salvo',
        'spot',
        'throw',
        'drag',
        'wounded',
        'promote',
        'scatter',
        'recover',
        'watch',
        'freeze',
        'decoy',
      ].includes(r.action)
    )
      return
    const key = slot.key,
      spec = weapons[key]
    const blind = p.raider?.action === 'blind' && p.stance === 'crouch' && key !== 'launcher'
    const o = blind ? blindMuzzle(p) : eyeOf(p)
    if (blind && (o.y > this.plan.height || !visible(this.plan, eyeOf(p), o))) return
    p.shield = 0
    p.shots++
    p.shotTime = this.s.time
    p.lastWeapon = key
    slot.ammo--
    p.cooldown = spec.interval
    const shot: Shot = {
      id: ++this.sequence,
      owner: p.id,
      weapon: key,
      time: this.s.time,
      origin: o,
      impacts: [],
    }
    this.s.shots.push(shot)
    if (key === 'launcher') {
      const d = direction(p.yaw, p.pitch)
      const velocity = { x: d.x * grenadeSpeed, y: d.y * grenadeSpeed, z: d.z * grenadeSpeed }
      this.s.grenades.push({ ...o, owner: p.id, id: shot.id, velocity, life: 2.6 })
      return
    }
    // All pellets in a discharge see the same targets even when one is lethal.
    const candidates = this.s.players.filter(q => q.hp && hostile(p, q))
    const tight = p.stance === 'prone' ? 0.45 : p.stance === 'crouch' ? 0.72 : 1
    const spread = blind
      ? 0.19
      : key === 'shotgun'
        ? spec.spread
        : spec.spread * (c.aim ? 0.24 : 1) * (p.moving ? 1.35 : 1) * tight
    const rays = key === 'shotgun' ? 10 : 1
    for (let i = 0; i < rays; i++) {
      const angle = this.rng() * 2 * Math.PI
      const r = spread * (rays === 1 ? Math.sqrt(this.rng()) : Math.sqrt(i / rays))
      const d = direction(p.yaw + Math.cos(angle) * r, p.pitch + Math.sin(angle) * r)
      shot.impacts.push(this.trace(p, key, o, d, candidates))
    }
  }
  tick(dt: number) {
    const s = this.s
    for (const pad of s.pads) pad.remaining = Math.max(0, pad.remaining - dt)
    while (s.shots[0] && (s.time - s.shots[0].time > 0.36 || s.shots.length > 24)) s.shots.shift()
    while (s.blasts[0] && s.time - s.blasts[0].time > 0.6) s.blasts.shift()
    const smoke = s.wave?.smoke
    if (smoke) while (smoke.length && s.time - smoke[0].time >= cloudLife) smoke.shift()
    for (let i = s.grenades.length - 1; i >= 0; i--) {
      const grenade = s.grenades[i],
        source = s.players.find(p => p.id === grenade.owner)
      if (!source) {
        s.grenades.splice(i, 1)
        continue
      }
      if (grenade.payload) {
        const result = bounce(this.plan, grenade, dt)
        if (result === 'live') continue
        s.grenades.splice(i, 1)
        if (result === 'lost') continue
        const { x, y, z, id } = grenade
        if (grenade.payload === 'smoke') {
          if (s.wave) (s.wave.smoke ??= []).push({ x, y, z, id, time: s.time })
        } else this.explode(source, { x, y, z }, id, 4.7, 128)
        continue
      }
      const v = grenade.velocity
      v.y -= grenadeGravity * dt * 0.5
      const speed = Math.hypot(v.x, v.y, v.z),
        travel = dt * speed
      const dir = { x: v.x / speed, y: v.y / speed, z: v.z / speed }
      v.y -= grenadeGravity * dt * 0.5
      let t = rayMap(this.plan, grenade, dir, travel + 1, 0.105)
      for (const q of s.players) {
        if (q.hp && hostile(source, q)) t = Math.min(t, hitTest(this.plan, grenade, dir, q, 0.125).t)
        if (q !== source && q.raider?.guard) t = Math.min(t, shieldHit(q, grenade, dir, 0.105))
      }
      const at = along(grenade, dir, clamp(t, 0, travel))
      Object.assign(grenade, at)
      grenade.life -= dt
      if (t > travel && grenade.life > 0) continue
      s.grenades.splice(i, 1)
      if (!indoors(this.plan) && at.y >= this.plan.height - 0.106) continue
      if (at.y <= 0.106 && this.plan.front?.water.some(r => inside(at, r, 0.001))) continue
      this.explode(source, at, grenade.id, 5.7, weapons.launcher.damage)
    }
  }
  private explode(source: Player, at: Position, id: number, radius: number, damage: number) {
    const s = this.s
    s.blasts.push({ ...at, id, time: s.time })
    for (const q of s.players) {
      if (!q.hp || distance(q, at) > radius) continue
      const core = { x: q.x, z: q.z, y: q.y + poses[q.stance].height * 0.54 }
      const range = gap(at, core)
      if (range >= radius || !visible(this.plan, at, core)) continue
      const scale = clamp((radius - range) / (radius - 1), 0, 1)
      const length = Math.max(0.3, distance(at, core))
      const outward = { x: (core.x - at.x) / length, y: 0, z: (core.z - at.z) / length }
      this.damage(source, q, Math.ceil(damage * scale * (q === source ? 0.6 : 1)), at, outward, 'launcher')
    }
  }
}
