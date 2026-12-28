import type { Plan, Position } from './maps/plan.ts'
import { angleDelta, distance, eyeOf, facing, gap, inside, visible } from './physics.ts'
import type { Payload, Player, State } from './rules.ts'
import { shout } from './raids.ts'
import { act, at, available, Fireteams, go, release, wait } from './fireteam.ts'
import { canThrow, smokeDepth, throwCanister, windup } from './equipment.ts'
import type { Intent } from './raidAI.ts'

type Escape = (p: Player, from: Position, side?: number) => Position
type Order = {
  watch?: Position
  dest?: Position
  nervous: number
  death: number
  next: number
  ready: number
  duel: number
  prepared?: boolean
  recovered?: boolean
  healed?: number
  charged?: boolean
  pulled?: { at: Position; type: Payload }
  spent?: boolean
  rally?: number
  contact?: { at: Position; since: number; time: number; id: string }
}
const raised = (p: Position, h: number) => ({ x: p.x, y: p.y + h, z: p.z })
const reserve = (p: Player) => p.raider!.role === 'marksman' || p.raider!.guard || p.raider!.spotter
function between(p: Position, q: Position, k: number) {
  return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, z: p.z + (q.z - p.z) * k }
}

// One short-lived, readable action at a time. Interests come from
// the same sight and sound samples used by multiplayer bots. Windups
// remember a point in space instead of tracking a player behind a wall.
export class Maneuvers {
  team: Fireteams
  private map: Plan
  private orders = new WeakMap<Player, Order>()
  private nextThrow = 0
  private broken = new WeakMap<Player, number>()
  constructor(map: Plan) {
    this.map = map
    this.team = new Fireteams(map)
  }
  private mind(p: Player) {
    let order = this.orders.get(p)
    if (!order) {
      order = { nervous: 0, death: p.spawnTime - 0.01, next: 0, ready: 0, duel: 0 }
      this.orders.set(p, order)
    }
    return order
  }
  private grenade(s: State, p: Player, m: Order, type: Payload, aim: Position) {
    if (!canThrow(this.map, s, p, aim, type)) return
    m.pulled = { type, at: at(aim) }
    p.raider!.canister = type
    m.spent = true
    act(p, 'throw', s.time + windup)
    this.nextThrow = s.time + (s.difficulty === 'hard' ? 6.1 : s.difficulty === 'easy' ? 11.5 : 8.25)
    shout(s, p, type === 'frag' ? 'grenade' : 'smoke')
    return wait(p, aim)
  }
  private screenOrFlush(s: State, p: Player, m: Order, target: Player, pressure: number) {
    const r = p.raider!,
      wave = s.wave!
    if (
      !available(p) ||
      wave.number < 2 ||
      m.spent ||
      !m.contact ||
      s.time < this.nextThrow ||
      p.reload ||
      p.cooldown > 0.3 ||
      r.rank === 'recruit' ||
      reserve(p) ||
      s.grenades.some(g => g.payload) ||
      s.time < m.ready ||
      s.time - p.spawnTime < 1.72
    )
      return
    const range = gap(p, target)
    if (range < 6.7 || range > 29) return
    const held = s.time - m.contact.since
    const smoke = wave.number === 2 || (r.rank === 'captain' && r.squad % 4 === 0) || r.role === 'heavy'
    if (smoke && (wave.smoke?.length || (held < 0.85 && pressure < 0.42))) return
    if (!smoke && (range > 17.7 || held < 1.5 || (s.difficulty === 'easy' && wave.number < 5))) return
    m.ready = s.time + 0.75
    return this.grenade(
      s,
      p,
      m,
      smoke ? 'smoke' : 'frag',
      smoke ? between(p, target, Math.min(0.54, 13 / range)) : at(target),
    )
  }
  private boss(s: State, p: Player, m: Order, team: Player[], target?: Player, interest?: Position) {
    const r = p.raider!,
      t = s.time
    const phase = p.hp <= r.health * 0.3 ? 3 : p.hp <= r.health * 0.65 ? 2 : 1
    const front = this.map.front!
    const point = target ?? interest ?? m.contact?.at ?? front.guard[r.lane]
    if (phase > (r.phase ?? 1)) {
      r.phase = phase
      r.plateTime = t
      m.watch = at(point)
      m.pulled = undefined
      m.rally = t + (phase === 3 ? 0.57 : 0.84)
      act(p, 'order', m.rally)
      shout(s, p, phase === 2 ? 'advance' : 'hunt')
      for (const q of team)
        if (available(q)) {
          this.mind(q).watch = at(point)
          act(q, 'charge', t + 3.52)
        }
      return wait(p, point)
    }
    if (phase === 1) return
    if ((m.rally ?? 0) > t) return wait(p, point)
    if (phase === 2 && !m.spent && !s.wave!.smoke?.length && distance(p, point) > 7) {
      const throwOrder = this.grenade(
        s,
        p,
        m,
        'smoke',
        between(p, point, Math.min(0.54, 10 / distance(p, point))),
      )
      if (throwOrder) return throwOrder
      m.spent = true
    }
    // March under the screen. Signal a launcher volley on every new
    // approach in the middle phase, then commit to the rifle.
    if (phase === 2 && target && gap(p, target) > 7 && !s.wave!.smoke?.length) return
    if (!target && !interest && (!m.contact || t - m.contact.time > 6)) return
    const range = gap(p, point)
    if (range < 5.6 && target) return { goal: at(point), exclusive: true, sidearm: true }
    return { ...go(point, phase === 2 ? 0.83 : 1), sidearm: true, run: phase === 3 }
  }
  private recruit(
    s: State,
    p: Player,
    m: Order,
    team: Player[],
    focus: Position | undefined,
    pressure: number,
  ) {
    const r = p.raider!,
      t = s.time
    if (r.action === 'rally' || r.action === 'charge' || r.action === 'breach') return
    const death = s.players.find(
      q =>
        q !== p &&
        q.raider &&
        !q.hp &&
        q.hurtTime > m.death &&
        t - q.hurtTime < 1.06 &&
        gap(q, p) < 14 &&
        (gap(q, p) < 4 || Math.abs(angleDelta(p.yaw, facing(p, q))) < 1.37) &&
        visible(this.map, eyeOf(p), eyeOf(q)) &&
        smokeDepth(s, eyeOf(p), eyeOf(q)) < 1,
    )
    if (death) {
      m.death = death.hurtTime
      m.nervous = t + 4.2
      if (!r.action && t >= m.next) {
        act(p, 'freeze', t + 0.76)
        m.next = t + 1.14
        m.watch = at(death)
        shout(s, p, 'afraid')
        return wait(p, death, true)
      }
    }
    if (!focus || t < m.next || r.action) return
    const range = gap(p, focus)
    if (range > 5 && (pressure > 0.37 || t < m.nervous) && !p.reload && p.slots[p.active].ammo > 0) {
      const low = raised(p, 1.04),
        high = raised(p, 1.55),
        enemy = raised(focus, 1.28)
      if (
        !visible(this.map, low, enemy) &&
        visible(this.map, high, enemy) &&
        visible(this.map, low, high) &&
        this.map.blocks.some(b => b.top > low.y && b.top < high.y && inside(p, b, 1.65))
      ) {
        act(p, 'blind', t + 1.24)
        m.next = t + 4
        m.watch = at(focus)
        return { ...wait(p, focus, true), blind: true }
      }
    }
    if (
      !team.length &&
      !m.charged &&
      t - p.spawnTime > 2.9 &&
      range > 4.7 &&
      range < 18 &&
      (t < m.nervous || r.role === 'runner' || p.hp < r.health * 0.72 || s.wave!.remaining <= 2)
    ) {
      m.charged = true
      m.watch = at(focus)
      act(p, 'charge', t + 3.35)
      shout(s, p, 'charge')
      return { ...go(focus), run: true }
    }
  }
  private captain(
    s: State,
    p: Player,
    m: Order,
    team: Player[],
    target: Player | undefined,
    focus: Position | undefined,
    escape: Escape,
  ): Intent | undefined {
    const t = s.time,
      r = p.raider!
    if (!m.recovered && p.hp <= r.health * 0.39 && focus && available(p)) {
      m.dest = escape(p, focus)
      m.recovered = true
      m.watch = at(focus)
      act(p, 'recover', t + 5)
      shout(s, p, 'retreat')
    }
    if (r.action === 'recover' && m.dest && m.watch) {
      if (distance(p, m.dest) > 0.54)
        return { ...go(m.dest), quiet: true, run: true, turnAway: true, direct: true }
      if (target || t - p.hurtTime < 1.53) m.healed = undefined
      else {
        m.healed ??= t
        if (t - m.healed > 0.8) {
          p.hp = Math.min(r.health, p.hp + Math.ceil(r.health * 0.38))
          release(p)
          return
        }
      }
      if (target && gap(p, target) < 6.3) {
        release(p)
        return
      }
      return wait(p, m.watch, true)
    }
    this.team.rescueOrder(s, p, team, q => escape(q, focus ?? this.map.front!.guard[r.lane]))
    if (r.action === 'order') return wait(p, focus)
    if (target && !team.some(q => gap(q, p) < 16) && gap(p, target) < 13) {
      if (t >= m.duel) {
        const side = Math.floor(t * 1.33) % 2 === 0 ? -1 : 1
        m.dest = escape(p, target, side)
        m.duel = t + 1.45
        act(p, 'duel', t + 1.43)
      }
      const draw =
        (!!p.reload || p.slots[0].ammo < 2 || (r.role === 'breacher' && gap(p, target) > 8.1)) &&
        p.slots[1].ammo > 0
      if (m.dest && distance(p, m.dest) > 1 && t < m.duel - 0.57)
        return { ...go(m.dest), direct: true, run: true, sidearm: draw }
      return { goal: at(target), sidearm: draw, exclusive: true }
    }
  }
  private ambush(s: State, p: Player, m: Order, focus?: Position) {
    const r = p.raider!,
      t = s.time
    if (
      !focus ||
      r.role !== 'breacher' ||
      r.rank === 'captain' ||
      r.action ||
      m.prepared ||
      gap(p, focus) > 10.4 ||
      gap(p, focus) < 2.4
    )
      return
    if (!this.map.blocks.some(b => b.kind === 'wall' && b.top > p.y + 1.48 && inside(p, b, 2.55))) return
    m.prepared = true
    m.watch = at(focus)
    act(p, 'watch', t + 1.91)
    return wait(p, focus, true)
  }
  private brokenShield(s: State, p: Player, team: Player[], target: Player) {
    const t = s.time,
      time = target.breakTime
    if (
      target.overshield !== 0 ||
      time === undefined ||
      time <= (this.broken.get(target) ?? -1) ||
      t - time > 0.87 ||
      gap(p, target) > 27 ||
      !available(p) ||
      reserve(p) ||
      p.raider!.rank === 'warden'
    )
      return
    this.broken.set(target, time)
    const leader = [p, ...team].find(q => q.raider!.rank === 'captain' && available(q) && gap(q, p) < 19)
    if (leader) shout(s, leader, 'shields')
    else shout(s, p, p.raider!.rank === 'recruit' ? 'charge' : 'breach')
    for (const q of [p, ...team]) {
      if (!available(q) || reserve(q) || q.raider?.rank === 'warden' || gap(q, p) > 19) continue
      this.mind(q).watch = at(target)
      act(q, 'charge', t + 2.17)
    }
  }
  think(
    s: State,
    p: Player,
    team: Player[],
    target: Player | undefined,
    interest: Position | undefined,
    pressure: number,
    escape: Escape,
  ): Intent | undefined {
    const t = s.time,
      r = p.raider!,
      m = this.mind(p)
    if (target) {
      const prev = m.contact
      const same = prev && prev.id === target.id && gap(prev.at, target) < 1.35 && t - prev.time < 0.72
      m.contact = { at: same ? prev.at : at(target), time: t, id: target.id, since: same ? prev.since : t }
    }
    const focus = target ?? interest
    const paired =
      this.team.extraction(s, p, focus) ?? this.team.trap(s, p, target) ?? this.team.entry(s, p, target)
    if (paired) return paired
    if (r.action === 'promote') {
      if (p.hurtTime >= r.until! - 1.24 || !team.length) {
        release(p)
      } else if (t >= (r.until ?? 0)) {
        release(p)
        r.rank = 'captain'
        r.promoted = true
        delete r.spotter
        p.name = 'Field Captain'
        for (const q of team) if (available(q)) act(q, 'rally', t + 2.5)
      } else return wait(p, focus)
    }
    if (r.successor && r.rank === 'regular') {
      delete r.successor
      if (team.length && t - p.hurtTime > 1.3 && !team.some(q => q.raider!.rank === 'captain')) {
        act(p, 'promote', t + 1.24)
        shout(s, p, 'lead')
        return wait(p, focus)
      }
    }
    if (r.action === 'throw' && m.pulled) {
      const { type, at: aim } = m.pulled
      // The canister stays in the hand through the windup. A hit can
      // spoil the throw before the pin is released.
      if (r.rank !== 'warden' && p.hurtTime > r.until! - windup) {
        release(p)
        m.pulled = undefined
      } else if (t < r.until!) return wait(p, aim)
      else {
        if (canThrow(this.map, s, p, aim, type)) throwCanister(s, p, aim, type)
        m.pulled = undefined
        release(p)
        return wait(p, aim)
      }
    }
    if (r.action && t >= (r.until ?? 0)) release(p)
    if (r.rank === 'warden') return this.boss(s, p, m, team, target, interest)
    if (r.action === 'signal' || r.action === 'scope' || r.action === 'salvo') return
    if (r.action === 'order') return wait(p, focus)
    if (r.action === 'freeze') return wait(p, m.watch, true)
    if (r.action === 'blind') return { ...wait(p, m.watch, true), quiet: r.until! - t > 0.84, blind: true }
    if (r.action === 'watch' && m.watch) {
      if (target && gap(p, target) < 8.65) act(p, 'breach', t + 1.27)
      else return { ...wait(p, m.watch, true), peek: r.until! - t < 0.55 }
    }
    if (target) this.brokenShield(s, p, team, target)
    if ((r.action === 'charge' || r.action === 'breach') && (focus || m.watch)) {
      const dest = focus ?? m.watch!
      return gap(p, dest) > 3.45
        ? { ...go(dest), run: true, quiet: r.role === 'breacher' && gap(p, dest) > 9 }
        : { goal: at(dest), exclusive: true }
    }
    if (r.rank === 'captain') {
      const lead = this.captain(s, p, m, team, target, focus, escape)
      if (lead) return lead
    }
    if (r.rank === 'recruit') {
      const morale = this.recruit(s, p, m, team, focus, pressure)
      if (morale) return morale
    }
    if (r.spotter) {
      const mark = this.team.spot(s, p, team, target)
      if (mark) return mark
    }
    if (s.wave!.number >= 2) {
      const march = this.team.screen(s, p, team, target)
      if (march) return march
      if (target) {
        const grenade = this.screenOrFlush(s, p, m, target, pressure)
        if (grenade) return grenade
        this.team.lure(s, p, team, target)
        const trap = this.team.trap(s, p, target)
        if (trap) return trap
      } else {
        const listen = this.ambush(s, p, m, interest)
        if (listen) return listen
      }
      this.team.assemble(s, p, team, target)
      return this.team.entry(s, p, target)
    }
  }
}
