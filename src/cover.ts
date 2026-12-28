import { closestPass } from './acoustics.ts'
import type { Plan, Position } from './maps/plan.ts'
import { canWalk, clamp, distance, eyeOf, facing, gap, inside, visible, support } from './physics.ts'
import { leanLimit, sightRise } from './traversal.ts'
import { carrying, hostile, weaponOf, type Player, type State } from './rules.ts'
import type { Intent } from './raidAI.ts'

export type Post = { at: Position; side: number; crouch: boolean }
const copy = (p: Position) => ({ x: p.x, y: p.y, z: p.z })
const above = (p: Position, y: number) => ({ x: p.x, y: p.y + y, z: p.z })

// Test the two eyes the agent will actually use: tucked away and exposed.
// Build contact points at the near corners and along the back face of
// a solid. A nav cell alone is much too coarse for a shoulder-width peek.
export function firingPost(
  plan: Plan,
  p: Position,
  threat: Position,
  occupied: Position[] = [],
  avoid?: Position,
  range = 6.8,
) {
  const target = above(threat, 1.45)
  let best: Post | undefined,
    high = -Infinity
  for (const b of plan.blocks) {
    if (b.kind === 'edge' || b.up || b.bottom > p.y + 0.47 || b.top < p.y + 0.98 || !inside(p, b, range))
      continue
    const low = b.top - p.y <= 1.51
    for (const axis of ['x', 'z'] as const) {
      const tangent = axis === 'x' ? 'z' : 'x'
      const half = (axis === 'x' ? b.w : b.d) / 2
      const span = (axis === 'x' ? b.d : b.w) / 2
      const far = threat[axis] - b[axis]
      if (Math.abs(far) < half + 0.05) continue
      const rear = b[axis] - Math.sign(far) * (half + 0.52)
      if (Math.abs(p[axis] - rear) > range) continue
      const ends = [b[tangent] - span + 0.12, b[tangent] + span - 0.12]
      if (low) ends.unshift(b[tangent] + clamp(p[tangent] - b[tangent], 0.28 - span, span - 0.28))
      for (const end of ends) {
        const at = copy(p)
        at[axis] = rear
        at[tangent] = end
        const travel = distance(p, at)
        if (travel > range || occupied.some(q => gap(q, at) < 1.05) || (avoid && gap(avoid, at) < 1.15))
          continue
        const y = support(plan, at, p.y)
        if (!Number.isFinite(y) || Math.abs(y - p.y) > 0.28) continue
        at.y = y
        const yaw = facing(at, target)
        const crouch = low
        const pose = { ...at, yaw, stance: crouch ? ('crouch' as const) : ('stand' as const) }
        if (visible(plan, eyeOf(pose), target)) continue
        let side = 0
        if (crouch) {
          const rise = sightRise(plan, pose, yaw, 0)
          if (!visible(plan, eyeOf({ ...pose, rise }), target)) continue
        } else {
          for (const sign of [1, -1]) {
            const lean = leanLimit(plan, pose, yaw, sign) * sign
            if (Math.abs(lean) > 0.29 && visible(plan, eyeOf({ ...pose, lean }), target)) {
              side = sign
              break
            }
          }
          if (!side) continue
        }
        // Do not trap a reloading bot in a recess with no way to back out.
        let open = 0
        for (const dir of [1, -1]) {
          const exit = { ...at }
          exit[tangent] += dir * 1.18
          if (canWalk(plan, at, exit)) open++
        }
        const score =
          2 * open -
          travel * 1.24 +
          Math.min(1.5, (gap(at, threat) - gap(p, threat)) * 0.58) +
          (side ? 0.42 : 0)
        if (score > high && canWalk(plan, p, at)) {
          best = { at, side, crouch }
          high = score
        }
      }
    }
  }
  return best
}

type Sighting = { id: string; at: Position; time: number; visits: number }
type Cycle = Post & { start: number; reached?: number; feint: boolean; duckUntil: number; lastHit: number }
type Alert = {
  last: number
  pin: number
  until: number
  next: number
  held?: Cycle
  previous?: Position
  trail?: Sighting
  search?: { at: Position; since: number; yaw: number }
  lost: boolean
  panicUntil: number
  life: number
}
export class Discipline {
  private memory = new WeakMap<Player, Alert>()
  private plan: Plan
  constructor(plan: Plan) {
    this.plan = plan
  }
  private mind(p: Player) {
    let m = this.memory.get(p)
    if (!m || m.life !== p.spawnTime) {
      m = {
        last: p.spawnTime - 0.001,
        pin: 0,
        until: 0,
        next: 0,
        lost: false,
        panicUntil: 0,
        life: p.spawnTime,
      }
      this.memory.set(p, m)
    }
    return m
  }
  observe(s: State, p: Player, target?: Player) {
    const m = this.mind(p),
      t = s.time
    m.pin *= Math.exp(-Math.max(0, t - m.last) * 2)
    // Only hostile, already resolved rounds contribute. An impact on
    // the near side of a crate can keep its owner pinned behind it.
    let pressure = 0
    for (let i = s.shots.length - 1; i >= 0; i--) {
      const shot = s.shots[i]
      if (shot.time <= m.last) break
      const source = s.players.find(q => q.id === shot.owner)
      if (!source || !hostile(p, source)) continue
      const near = closestPass(this.plan, p, shot)
      if (near && near.distance < 1.07) pressure += 0.68
      else if (shot.impacts.some(h => !h.target && gap(eyeOf(p), h.at) < 1.52)) pressure += 0.49
    }
    if (p.hurtTime > m.last) pressure += 0.83
    if (pressure) {
      m.pin = Math.min(2.2, m.pin + pressure)
      if (m.pin > 0.84 && t > m.until + 0.57) {
        m.until = t + (s.difficulty === 'hard' ? 0.23 : s.difficulty === 'easy' ? 0.56 : 0.36)
        if (m.held) m.held.duckUntil = m.until
      }
    }
    m.last = t
    if (!target) {
      m.lost = true
      return 0
    }
    const old = m.trail
    const repeat = !!old && old.id === target.id && gap(old.at, target) < 1.48 && t - old.time < 4.5
    const visits = repeat ? old.visits + (m.lost && t - old.time >= 0.27 ? 1 : 0) : 1
    m.trail = { id: target.id, time: t, at: copy(target), visits }
    m.search = undefined
    m.lost = false
    if (
      p.reload &&
      gap(target, p) < 7.8 &&
      p.slots[1 - p.active].key === 'pistol' &&
      p.slots[1 - p.active].ammo > 0 &&
      s.difficulty !== 'easy'
    )
      m.panicUntil = t + 1.48
    return s.difficulty === 'easy'
      ? 0
      : s.difficulty === 'medium'
        ? Math.min(0.11, (visits - 1) * 0.055)
        : Math.min(0.19, (visits - 1) * 0.095)
  }
  pressure(p: Player) {
    return this.mind(p).pin
  }
  paused(p: Player, time: number) {
    return this.mind(p).until > time
  }
  sidearm(p: Player, time: number) {
    return this.mind(p).panicUntil > time
  }
  choose(
    s: State,
    p: Player,
    focus: Position | undefined,
    target: Player | undefined,
    plan: Intent | undefined,
  ): Intent | undefined {
    const m = this.mind(p),
      r = p.raider,
      t = s.time
    const rank = r?.rank
    const eligible =
      !r || r.role === 'rifleman' || rank === 'captain' || (r.rank === 'recruit' && r.role === 'runner')
    if (
      !eligible ||
      p.climb ||
      carrying(s, p) ||
      plan?.exclusive ||
      plan?.turnAway ||
      (r?.action && r.action !== 'rally') ||
      (s.mode === 'ctf' && (!target || gap(p, target) < 7 || carrying(s, target)))
    ) {
      m.held = undefined
      return plan
    }
    const easy = s.difficulty === 'easy',
      hard = s.difficulty === 'hard'
    const from = focus ?? m.trail?.at
    // In a deathmatch, check both sides of a nearby last contact before
    // rounding it. Freeze the bearing so a silent opponent can't guide
    // the sweep through a wall. A fresh sighting cancels it immediately.
    if (!focus) m.search = undefined
    if (
      !target &&
      focus &&
      !easy &&
      !s.wave &&
      s.mode !== 'ctf' &&
      gap(p, focus) < 3.2 &&
      (!m.trail || t - m.trail.time > 0.4) &&
      !p.reload &&
      m.until <= t
    ) {
      m.held = undefined
      if (!m.search || gap(focus, m.search.at) > 2.4)
        m.search = { at: copy(focus), since: t, yaw: facing(p, focus) }
      const sweep = t - m.search.since
      if (sweep < 0.92) {
        const yaw = m.search.yaw + (sweep < 0.42 ? -0.82 : 0.82)
        return {
          goal: copy(p),
          watch: { x: p.x - Math.sin(yaw) * 3, y: p.y, z: p.z - Math.cos(yaw) * 3 },
          motion: 'duck',
          quiet: true,
        }
      }
    }
    if (!from || gap(p, from) < 5.2 || (s.wave && s.wave.startsAt)) {
      m.held = undefined
      return plan
    }
    const reload = !!p.reload || weaponOf(p).ammo < 4
    const hurt = p.hp < 41 || t - p.hurtTime < 0.75
    const danger = m.pin > 0.42 || hurt || reload
    const alert = !!target || (!!focus && (danger || !r || r.rank === 'regular' || rank === 'captain'))
    if (
      m.held &&
      (t - m.held.start > 5.6 ||
        (m.held.reached && distance(p, m.held.at) > 0.95) ||
        t - (m.trail?.time ?? m.held.start) > 3.4)
    ) {
      m.previous = m.held.at
      m.held = undefined
      m.next = t + 1.35
    }
    if (!m.held && alert && t >= m.next && (danger || !easy || (s.wave && r?.rank === 'regular'))) {
      m.next = t + (easy ? 2.7 : 1.27)
      const buddies = s.players.filter(q => q !== p && q.hp && !hostile(p, q))
      const occupied = buddies.flatMap(q => [q, this.memory.get(q)?.held?.at ?? q])
      const post = firingPost(this.plan, p, from, occupied, hard ? m.previous : undefined, danger ? 7.1 : 4.9)
      if (post)
        m.held = {
          ...post,
          start: t,
          feint: (hard || rank === 'captain') && !reload,
          duckUntil: t,
          lastHit: p.hurtTime,
        }
    }
    const a = m.held
    if (a) {
      const range = distance(p, a.at)
      if (!a.reached && range > 0.145) {
        if (t - a.start < 1.97)
          return {
            goal: a.at,
            motion: 'move',
            run: danger,
            quiet: !!p.reload || m.until > t,
            speed: clamp(range * 1.95, 0.3, 1),
            direct: true,
          }
        m.held = undefined
        m.next = t + 1.1
        return plan
      }
      a.reached ??= t
      const age = t - a.reached
      if (a.lastHit !== p.hurtTime) {
        a.lastHit = p.hurtTime
        a.duckUntil = t + (easy ? 0.68 : 0.32)
      }
      const feint = a.feint && age >= 0.19 && age < 0.49
      const out = age > (a.feint ? 0.88 : 0.35) && age < (a.feint ? 2.37 : 1.97)
      if (age > 2.62 && !p.reload) {
        m.held = undefined
        m.next = t + (hard ? 0.82 : 1.7)
        m.previous = a.at
        return plan
      }
      const exposed = !p.reload && t >= a.duckUntil && (out || feint)
      return {
        goal: a.at,
        watch: from,
        motion: a.crouch ? 'duck' : 'hold',
        quiet: !exposed || feint,
        lean: exposed ? a.side : 0,
        peek: exposed && a.crouch,
        covered: true,
      }
    }
    if (m.until > t && gap(p, from) > 6 && !p.sprinting) {
      return { goal: copy(p), watch: from, motion: 'duck', quiet: true }
    }
    // Watch a twice-used edge briefly before going to investigate. The
    // remembered point is immutable while an opponent is out of sight.
    if (!target && m.trail && focus && s.mode !== 'ctf' && !r) {
      const age = t - m.trail.time
      if (!easy && m.trail.visits >= 2 && age < (hard ? 1.01 : 0.48) && gap(m.trail.at, focus) < 1.45)
        return { goal: copy(p), watch: m.trail.at, motion: 'hold', quiet: true }
    }
    return plan
  }
}
