import { Tactics, type Intent } from './raidAI.ts'
import { Discipline } from './cover.ts'
import { Crossfire } from './pressure.ts'
import { blindMuzzle, smokeDepth } from './equipment.ts'
import { climbPath } from './traversal.ts'
import { nearbyDrop } from './salvage.ts'
import { audibleStep, distanceGain, occludedGain } from './acoustics.ts'
import { grenadeGravity, grenadeSpeed, nearbyPad } from './arsenal.ts'
import type { Plan, Position } from './maps/plan.ts'
import { navigation, type Navigation } from './navigation.ts'
import {
  angleDelta,
  clamp,
  distance,
  eyeOf,
  facing,
  gap,
  poses,
  visible,
  chestOf,
  canWalk,
} from './physics.ts'
import {
  carrying,
  home,
  hostile,
  idle,
  opposite,
  weaponOf,
  type Difficulty,
  type Command,
  type Pad,
  type Player,
  type State,
} from './rules.ts'

// Seconds for reaction, tracking and rifle cadence. Turn is in radians per
// second, error scales each weapon's aim, and strafe is a movement input.
// All levels share the same senses, navigation, objectives and weapon rules.
type Skill = {
  reaction: [number, number]
  tracking: number
  turn: number
  error: number
  burst: number
  rest: number
  strafe: number
}
const skills: Record<Difficulty, Skill> = {
  easy: {
    reaction: [0.65, 0.99],
    tracking: 0.125,
    turn: 4.2,
    error: 1.38,
    burst: 0.34,
    rest: 0.46,
    strafe: 0.24,
  },
  medium: {
    reaction: [0.44, 0.76],
    tracking: 0.078,
    turn: 5.9,
    error: 1.13,
    burst: 0.56,
    rest: 0.41,
    strafe: 0.34,
  },
  hard: {
    reaction: [0.27, 0.55],
    tracking: 0.035,
    turn: 7.9,
    error: 0.91,
    burst: 0.72,
    rest: 0.34,
    strafe: 0.44,
  },
}

// Defenders share their respawn pool with human squadmates. Even on Easy,
// give allies enough time on target to cover the person they follow.
const allies: Record<Difficulty, Skill> = {
  easy: skills.medium,
  medium: { ...skills.medium, reaction: [0.38, 0.65], tracking: 0.065, error: 1.05, strafe: 0.39 },
  hard: skills.hard,
}

type Brain = {
  target: string
  nextThink: number
  nextPath: number
  react: number
  aim: Position
  dest: Position
  strafe: number
  swapAt: number
  errorX: number
  errorY: number
  plan: Position
  heardSteps: Map<string, number>
  lastListen: number
  interest?: Position
  remember: number
  patrol?: Position
  patrolUntil: number
  lastSide: number
  crossing?: Position | null
  pursuing?: string
  previous: Position
  stuck: number
  indirect: boolean
  reserveUntil: number
  seeking?: Pad
  seekUntil: number
  intent?: Intent
  vault?: number
  nextVault?: number
  slideTo?: number
}
function position(p: Position) {
  return { x: p.x, y: p.y, z: p.z }
}
export function sees(plan: Plan, p: Player, q: Player, s?: State) {
  if (q.shield || Math.abs(angleDelta(p.yaw, facing(p, q))) > 1.17) return false
  const eye = eyeOf(p)
  if (s?.wave?.smoke?.length && smokeDepth(s, eye, eyeOf(q)) >= 1) return false
  return visible(plan, eye, eyeOf(q)) || visible(plan, eye, chestOf(q))
}

export class Bots {
  private nav: Navigation
  private plan: Plan
  private rng: () => number
  private tactics?: Tactics
  private discipline: Discipline
  private crossfire = new Crossfire()
  private brains = new Map<string, Brain>()
  constructor(plan: Plan, rng: () => number, walkable = plan) {
    if (plan.front) this.tactics = new Tactics(plan)
    this.plan = plan
    this.discipline = new Discipline(plan)
    this.nav = navigation(walkable)
    this.rng = rng
  }
  reset(id: string) {
    this.brains.delete(id)
  }
  private create(p: Player, t: number): Brain {
    return {
      target: '',
      nextThink: 0,
      nextPath: 0,
      react: 0,
      aim: position(p),
      dest: position(p),
      strafe: this.rng() < 0.5 ? -1 : 1,
      swapAt: 0,
      errorX: 0,
      errorY: 0,
      plan: position(p),
      previous: position(p),
      stuck: 0,
      indirect: false,
      reserveUntil: t + 4 + this.rng() * 3,
      seekUntil: 0,
      heardSteps: new Map(),
      lastListen: t,
      remember: 0,
      patrolUntil: 0,
      lastSide: Math.sign(p.x),
    }
  }
  // Sounds leave one last known location. Shooting requires an actual visual
  // contact. A silent opponent behind the player never updates this position.
  private perceive(s: State, p: Player, b: Brain) {
    const foes = s.players.filter(q => hostile(p, q) && q.hp > 0).sort((a, d) => gap(a, p) - gap(d, p))
    const seen = foes.filter(q => sees(this.plan, p, q, s))
    const target = seen.find(q => carrying(s, q)) ?? seen[0]
    let heard: Player | undefined
    for (const q of foes) {
      const steps = b.heardSteps.get(q.id)
      b.heardSteps.set(q.id, q.steps)
      if (target || heard || q.shield) continue
      const noise = steps !== undefined && q.steps > steps && audibleStep(this.plan, p, q)
      const shot =
        q.shotTime > b.lastListen &&
        distanceGain(gap(q, p), 53) * (visible(this.plan, eyeOf(p), eyeOf(q)) ? 1 : occludedGain) > 0.045
      if (noise || shot) heard = q
    }
    b.lastListen = s.time
    if (target || heard) {
      b.interest = position(target ?? heard!)
      b.remember = s.time + (target ? 3.2 : 2.6)
      b.patrol = undefined
    } else if (b.interest && (s.time > b.remember || gap(p, b.interest) < 0.9)) {
      b.interest = undefined
    }
    return target
  }
  private patrol(p: Player, b: Brain, time: number) {
    if (b.patrol && time < b.patrolUntil && gap(p, b.patrol) > 1.3) return b.patrol
    // Search a base or an overlooked route between contacts. The choice is
    // independent of where hidden opponents happen to be standing.
    const across = this.plan.flags[b.lastSide < 0 ? 'red' : 'blue']
    const reverse = gap(p, across) < 5
    const pool = [
      ...this.plan.pickups,
      ...this.plan.vantages,
      ...this.plan.spawns.filter(q => q.side === 'free'),
    ].filter(q => gap(p, q) > 6)
    b.patrol =
      !reverse && (b.patrolUntil === 0 || this.rng() < 0.41)
        ? across
        : (pool[Math.floor(this.rng() * pool.length)] ?? across)
    if (reverse || b.patrol === across) b.lastSide = b.lastSide < 0 ? 1 : -1
    b.patrolUntil = time + 7
    return b.patrol
  }
  private objective(s: State, p: Player, brain: Brain) {
    const closest = brain.interest
    const pad = s.pads.filter(a => a.remaining === 0).sort((a, b) => gap(p, a) - gap(p, b))[0]
    const unarmed = !p.slots.some(g => g.key !== 'rifle' && g.key !== 'pistol')
    if (s.mode === 'ctf' && p.team !== 'free') {
      const own = s.flags[p.team],
        other = s.flags[opposite(p.team)],
        base = this.plan.flags[p.team]
      const friends = s.players.filter(q => q.team === p.team && q.hp && q.id !== other.carrier)
      friends.sort((a, b) => gap(a, own) - gap(b, own))
      if (other.carrier !== p.id || !own.carrier) brain.pursuing = undefined
      if (other.carrier === p.id) {
        brain.crossing = undefined
        if (home(own)) return base
        if (own.dropped) return own
        // Once we turn out from home to recover the flag, commit to that
        // carrier. Reversing as soon as we leave the base creates a loop.
        if (!friends.length || gap(p, own) < 12 || gap(p, base) < 2.8) brain.pursuing = own.carrier
        return brain.pursuing === own.carrier ? own : base
      }
      if (!home(own) && (friends[0] === p || other.carrier || gap(p, own) < 10)) return own
      if (other.carrier) {
        // Escort the carrier toward the home stand. Intercept the enemy if close.
        if (closest && gap(closest, other) < 14) return closest
        return gap(p, other) > 7 ? other : base
      }
      if (other.dropped) return other
      if (friends.length >= 2 && friends[0] === p && closest && gap(base, closest) < 14) return closest
      // Choose once per attack. Re-evaluating as teammate distances change
      // causes turns at junctions. A lone attacker also varies their approach.
      if (brain.crossing === undefined && base.x * p.x > 0 && Math.abs(p.x) > 4) {
        const useFlank = friends.length > 1 ? friends[1] === p : this.rng() < 0.52
        const north = p.z < 0
        brain.crossing = useFlank ? this.plan.flanks[north === this.rng() < 0.78 ? 0 : 1] : null
      }
      if (brain.crossing && (gap(p, brain.crossing) < 1.5 || (p.x * other.x > 0 && Math.abs(p.x) > 3)))
        brain.crossing = null
      if (
        pad &&
        unarmed &&
        gap(p, pad) < 5 &&
        Math.abs(pad.y - p.y) < 1.5 &&
        !brain.crossing &&
        !brain.target
      )
        return pad
      if (brain.crossing) return brain.crossing
      return other
    }
    // Commit to a detour around a bridge. The way up can temporarily take
    // the bot farther from a nearby pickup than the initial search radius.
    if (brain.seeking && (brain.seeking.remaining || !unarmed || brain.seekUntil < s.time))
      brain.seeking = undefined
    if (unarmed && !brain.target && (!closest || gap(p, closest) > 10)) {
      if (brain.seeking) return brain.seeking
      if (pad && (gap(p, pad) < 8 || (s.time < brain.reserveUntil && (!closest || gap(p, closest) > 11)))) {
        brain.seeking = pad
        brain.seekUntil = s.time + 5.5
        return pad
      }
    }
    return closest ?? this.patrol(p, brain, s.time)
  }

  command(s: State, p: Player, dt: number): Command {
    const c = idle(),
      t = s.time,
      level = (s.wave && !p.raider ? allies : skills)[s.difficulty]
    const b = this.brains.get(p.id) ?? this.create(p, t)
    this.brains.set(p.id, b)
    if (t >= b.nextThink) {
      const target = this.perceive(s, p, b)
      const anticipated = this.discipline.observe(s, p, target)
      // Keep one reaction roll per search update, as before. This keeps
      // seeded patrols and CTF approach choices stable before first contact.
      if (!target || target.id !== b.target) {
        const [min, max] = level.reaction
        b.react = t + Math.max(0.185, min + this.rng() * (max - min) - anticipated)
        if (target) {
          b.aim = chestOf(target)
        }
      }
      b.target = target?.id ?? ''
      b.errorX = this.rng() + this.rng() - 1
      b.errorY = this.rng() + this.rng() - 1
      b.nextThink = t + 0.115 + this.rng() * 0.08
      if (t >= b.swapAt) {
        b.strafe *= -1
        b.swapAt = t + 0.4 + this.rng() * 0.72
      }
      const order = s.wave
        ? this.tactics?.think(s, p, target, b.interest, this.discipline.pressure(p))
        : undefined
      const intent = this.discipline.choose(s, p, b.interest, target, order)
      if (intent?.motion !== b.intent?.motion || (intent && gap(intent.goal, b.plan) > 4)) b.nextPath = t
      b.intent = intent
      b.plan = intent?.goal ?? this.objective(s, p, b)
      if (b.intent?.motion === 'hold' || b.intent?.motion === 'duck') {
        b.dest = position(p)
        b.indirect = false
      } else if (intent?.direct) {
        b.dest = intent.goal
        b.indirect = false
      } else if (t >= b.nextPath || distance(p, b.dest) < 0.48) {
        if (distance(b.previous, p) < 0.22 && distance(p, b.plan) > 1.2) b.stuck++
        else b.stuck = 0
        const next = this.nav.waypoint(p, b.plan)
        b.dest = position(next)
        b.indirect = gap(b.dest, b.plan) > 0.6
        if (b.stuck >= 3) {
          // Return to the nearest walkable sample when caught on a corner.
          b.dest = position(this.nav.nearest(p))
          if (distance(b.dest, p) < 0.18) b.dest = position(next)
          b.indirect = true
        }
        b.previous = position(p)
        b.nextPath = t + 0.23
      }
      if (
        !p.climb &&
        !p.slide &&
        p.grounded &&
        b.indirect &&
        !b.intent?.exclusive &&
        s.difficulty !== 'easy' &&
        s.mode !== 'ctf' &&
        t >= (b.nextVault ?? 0) &&
        gap(p, b.plan) > 3.8 &&
        p.raider?.role !== 'heavy' &&
        p.raider?.role !== 'warden'
      ) {
        b.nextVault = t + 0.47
        const yaw = facing(p, b.plan),
          m = climbPath(this.plan, p, yaw)
        if (
          m &&
          Math.abs(m.to.y - p.y) < 0.3 &&
          gap(m.to, b.plan) < gap(p, b.plan) - 1.2 &&
          (canWalk(this.plan, m.to, b.plan) || gap(p, b.dest) < 3.5)
        ) {
          b.vault = yaw
          b.nextVault = t + 1.75
        }
      }
      if (
        p.sprinting &&
        !p.slideRest &&
        p.grounded &&
        s.difficulty !== 'easy' &&
        !b.intent?.exclusive &&
        !carrying(s, p) &&
        (this.discipline.paused(p, t) ||
          (intent?.direct && distance(p, b.dest) < 2.9 && distance(p, b.dest) > 1.45))
      )
        b.slideTo = t + 0.47
    }
    const q = s.players.find(v => v.id === b.target && v.hp > 0 && sees(this.plan, p, v, s))
    const intent = b.intent
    if (b.vault !== undefined && !p.climb) {
      const yaw = b.vault
      b.vault = undefined
      if (climbPath(this.plan, p, yaw)) return { ...c, jump: true, forward: 1, yaw, pitch: p.pitch }
    }
    if ((b.slideTo ?? 0) > t) return { ...c, stance: 'crouch', yaw: p.yaw, pitch: p.pitch }
    const combat = !!q && !intent?.turnAway
    if (!combat) b.target = ''
    const range = q ? gap(p, q) : Infinity
    const key = weaponOf(p).key
    const holdSight = key === 'scout' && combat && range >= 11 && s.mode !== 'ctf'
    // At arm's length, strafe and shoot instead of running through the
    // carrier and losing sight of them before the reaction delay elapses.
    const intercept = q && carrying(s, q) && range < 3.5
    const charge = p.raider?.role === 'breacher' ? 4.5 : p.raider?.role === 'runner' ? 6 : 14
    const rushing = intent?.motion
      ? intent.motion === 'move'
      : !holdSight && !intercept && (s.mode === 'ctf' || b.indirect || range > charge || !combat)
    const heading = facing(p, b.dest)
    let targetYaw = intent?.watch ? facing(p, intent.watch) : heading,
      pitch = 0
    const pad = nearbyPad(s, p)
    c.pickup =
      !s.wave && !!pad && !pad.remaining && !p.slots.some(g => g.key === pad.weapon) && !carrying(s, p)
    if (c.pickup) c.pickupId = 0
    if (!s.wave && !carrying(s, p) && !combat && !c.pickup && s.drops.length) {
      const gun = nearbyDrop(s, p)
      c.pickup =
        !!gun &&
        (p.slots.some(g => g.key === gun.key) ||
          (gun.key !== 'rifle' && gun.key !== 'pistol' && p.slots.every(g => g.reserve === -1)))
      if (c.pickup) c.pickupId = gun!.id
    }
    if (intent?.blind && intent.watch && p.raider?.action === 'blind') {
      const from = blindMuzzle(p),
        point = intent.watch
      targetYaw = facing(from, point)
      pitch = Math.atan2(point.y + 1.22 - from.y, Math.max(distance(from, point), 0.01))
      c.shoot =
        p.stance === 'crouch' &&
        Math.abs(angleDelta(p.yaw, targetYaw)) < 0.22 &&
        Math.abs(p.pitch - pitch) < 0.24
    } else if (combat) {
      const want =
        p.raider?.ride?.watchAt !== undefined
          ? 'scout'
          : intent?.sidearm || p.raider?.phase === 3
            ? p.slots[1].key
            : this.discipline.sidearm(p, t)
              ? 'pistol'
              : range > 7 && p.slots.some(slot => slot.key === 'launcher')
                ? 'launcher'
                : range < 8 && p.slots.some(slot => slot.key === 'shotgun')
                  ? 'shotgun'
                  : range > 10 && p.slots.some(slot => slot.key === 'scout')
                    ? 'scout'
                    : p.slots.some(slot => slot.key === 'rifle')
                      ? 'rifle'
                      : 'pistol'
      const index = p.slots.findIndex(g => g.key === want)
      if (index >= 0 && index !== p.active && !p.swap) c.select = index === 0 ? 0 : 1
      // Track a point in the world so a quick strafe or stance change buys
      // time. Check real visibility above every tick, even during a burst.
      const follow = 1 - Math.exp(-dt / level.tracking)
      const aim = b.aim
      const eye = eyeOf(p)
      const exposedFeet = q.raider?.guard && Math.abs(angleDelta(q.yaw, facing(q, p))) < 0.91
      let point =
        key === 'launcher' || (exposedFeet && s.difficulty !== 'easy')
          ? { x: q.x, y: q.y + 0.2, z: q.z }
          : chestOf(q)
      if (!visible(this.plan, eye, point)) point = eyeOf(q)
      aim.x += (point.x - aim.x) * follow
      aim.z += (point.z - aim.z) * follow
      aim.y += (point.y - aim.y) * follow
      const handling = p.raider?.guard ? 1.24 : p.raider?.rank === 'recruit' ? 1.29 : 1
      const err =
        (key === 'scout' ? 0.027 : key === 'launcher' ? 0.035 : 0.073) *
        level.error *
        handling *
        (intent?.precision ?? 1) *
        (1 + this.discipline.pressure(p) * 0.28)
      targetYaw = facing(eye, aim) + b.errorX * err
      const arc = key === 'launcher' ? grenadeGravity * 0.5 * (range / grenadeSpeed) ** 2 : 0
      pitch = Math.atan2(aim.y + arc - eye.y, Math.max(distance(eye, aim), 0.01)) + b.errorY * err
      c.shoot =
        t > b.react &&
        Math.abs(angleDelta(p.yaw, targetYaw)) < 0.13 &&
        Math.abs(p.pitch - pitch) < 0.13 &&
        (key !== 'rifle' || (t - b.react) % (level.burst + level.rest) < level.burst) &&
        (key !== 'launcher' || range > 4.5)
      c.aim = range > 10 && (!rushing || key === 'scout')
    } else if (
      weaponOf(p).ammo <= 3 ||
      (intent?.covered && intent.quiet && key === 'rifle' && weaponOf(p).ammo <= 11)
    )
      c.reload = true
    if (
      intent?.quiet ||
      p.raider?.action === 'scatter' ||
      p.raider?.action === 'signal' ||
      p.raider?.action === 'salvo'
    )
      c.shoot = false
    const turn = dt * (combat ? level.turn : 7.7)
    c.yaw = p.yaw + clamp(angleDelta(p.yaw, targetYaw), -turn, turn)
    c.pitch = clamp(p.pitch + clamp(pitch - p.pitch, -turn * 0.58, turn * 0.58), -1.45, 1.45)
    if (rushing) {
      const left = distance(p, b.dest)
      const speed = Math.min(
        combat && !carrying(s, p) && !intent?.run ? 0.72 : 0.98,
        left / (dt * poses.stand.speed),
      )
      c.forward = Math.cos(c.yaw - heading) * speed * (intent?.speed ?? 1)
      c.right = Math.sin(c.yaw - heading) * speed * (intent?.speed ?? 1)
      c.sprint =
        p.raider?.role !== 'heavy' &&
        p.raider?.role !== 'warden' &&
        (!combat || carrying(s, p) || (intent?.run && !c.shoot) === true) &&
        c.forward > 0.85 &&
        distance(p, b.dest) > 4
    } else if (intent?.motion) {
      if (intent.motion === 'duck') c.stance = 'crouch'
    } else if (holdSight && q && visible(this.plan, { ...eyeOf(p), y: p.y + poses.prone.eye }, eyeOf(q))) {
      c.stance = 'prone'
    } else {
      c.right = b.strafe * level.strafe
      c.forward = range < 3 ? -0.33 : range > 8 ? 0.31 : 0
      if (range > 8 && b.strafe < 0 && q && visible(this.plan, { ...eyeOf(p), y: p.y + 1.04 }, eyeOf(q)))
        c.stance = 'crouch'
    }
    if (p.raider?.phase === 3 && !p.swap && !p.active) c.select = 1
    if (intent?.crouch) c.stance = 'crouch'
    if (intent?.lean) c.lean = intent.lean
    if (intent?.exclusive && intent.motion === 'duck') c.aim = !!intent.peek
    if (intent?.peek !== undefined && intent.motion === 'duck') c.aim = intent.peek
    if (intent?.covered && intent.quiet) c.aim = false
    if (intent?.covered && intent.quiet && key === 'rifle' && weaponOf(p).ammo < 7) c.reload = true
    // The first close-range blast is dangerous. Give the defender
    // time to move before a second one, especially on a solo hold.
    if (
      p.raider &&
      key === 'shotgun' &&
      t - p.shotTime < (s.difficulty === 'hard' ? 1.01 : s.difficulty === 'easy' ? 1.47 : 1.24)
    )
      c.shoot = false
    if (p.raider && q && c.shoot && !p.reload && !p.cooldown && !p.swap && !this.crossfire.permit(s, p, q))
      c.shoot = false
    if (
      this.crossfire.waiting(p, t) &&
      !intent?.exclusive &&
      !intent?.covered &&
      combat &&
      !p.raider?.action &&
      !rushing
    ) {
      c.right = b.strafe * 0.63
      c.aim = false
    }
    return c
  }
}
