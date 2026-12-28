import type { Player, State } from './rules.ts'
import type { Plan, Position } from './maps/plan.ts'
import { canWalk, clamp, distance, eyeOf, facing, gap, visible } from './physics.ts'
import { type Raider, shout } from './raids.ts'
import { approach } from './insertions.ts'
import type { Intent } from './raidAI.ts'
import { smokeDepth } from './equipment.ts'

type Action = NonNullable<Raider['action']>
export function act(p: Player, kind: Action, until: number) {
  p.raider!.action = kind
  p.raider!.until = until
}
export function release(p: Player, ...kinds: Action[]) {
  const r = p.raider!
  if (!kinds.length || (r.action && kinds.includes(r.action))) {
    delete r.action
    delete r.until
    delete r.canister
  }
}
export const at = ({ x, y, z }: Position): Position => ({ x, y, z })
export const wait = (p: Player, watch?: Position, duck = false): Intent => ({
  exclusive: true,
  goal: at(p),
  watch,
  motion: duck ? 'duck' : 'hold',
  quiet: true,
})
export const go = (goal: Position, speed = 1): Intent => ({
  exclusive: true,
  motion: 'move',
  goal: at(goal),
  speed,
})
const behind = (p: Position, yaw: number, back: number, side = 0) => ({
  x: p.x + Math.sin(yaw) * back + Math.cos(yaw) * side,
  z: p.z + Math.cos(yaw) * back - Math.sin(yaw) * side,
  y: p.y,
})
export const available = (p: Player) =>
  p.hp > 0 && !p.climb && !p.raider?.ride && (!p.raider?.action || p.raider.action === 'rally')
type Extraction = { helper: Player; casualty: Player; end: number; dest: Position; towing: boolean }
type Stack = {
  lead: Player
  wing: Player
  at: Position
  back: Position
  exit: Position
  left: Position
  start: number
  ready?: number
  go?: number
}
type Trap = { bait: Player; ambush: Player; hide: Position; end: number; watch: Position }
type Spot = { target: string; time: number; by: Player }

// A shared task lives on the two actual actors, never an ID which the
// director can recycle. Both sides can cancel it at the next decision.
export class Fireteams {
  private map: Plan
  private rescue = new WeakMap<Player, Extraction>()
  private rescued = new WeakSet<Player>()
  private stacks = new WeakMap<Player, Stack>()
  private staged = new Set<number>()
  private traps = new WeakMap<Player, Trap>()
  private baited = new Set<number>()
  private reports = new WeakMap<Player, Spot>()
  private nextRescue = 0
  constructor(map: Plan) {
    this.map = map
  }
  private clearPath(a: Position, b: Position) {
    return gap(a, b) < 12 && canWalk(this.map, a, b)
  }
  // Order a short extraction. Only a living casualty can be moved, and
  // the same soldier cannot be repeatedly pulled out of danger.
  rescueOrder(s: State, captain: Player, team: Player[], find: (p: Player) => Position) {
    if (s.time < this.nextRescue || !available(captain)) return
    const casualty = team.find(
      q =>
        available(q) &&
        !this.rescued.has(q) &&
        q.hp <= q.raider!.health * 0.42 &&
        !q.raider!.guard &&
        gap(captain, q) < 17 &&
        s.time - q.hurtTime < 2.65,
    )
    if (!casualty) return
    const helper = team.find(
      q =>
        q !== casualty &&
        available(q) &&
        q.raider!.rank === 'regular' &&
        !q.raider!.guard &&
        q.raider!.role !== 'marksman' &&
        q.hp > q.raider!.health * 0.45 &&
        gap(q, casualty) < 6.7 &&
        this.clearPath(q, casualty),
    )
    if (!helper) return
    const dest = find(casualty)
    if (distance(casualty, dest) < 1.9) return
    const task = { casualty, helper, dest, end: s.time + 5.2, towing: false }
    this.rescue.set(helper, task)
    this.rescue.set(casualty, task)
    this.rescued.add(casualty)
    this.nextRescue = s.time + 6
    act(captain, 'order', s.time + 0.65)
    act(helper, 'drag', task.end)
    act(casualty, 'wounded', task.end)
    shout(s, captain, 'rescue')
  }
  extraction(s: State, p: Player, watch?: Position): Intent | undefined {
    const task = this.rescue.get(p)
    if (!task) return
    const { helper, casualty, dest } = task,
      t = s.time
    const separation = gap(helper, casualty)
    if (
      !helper.hp ||
      !casualty.hp ||
      helper.raider?.action !== 'drag' ||
      casualty.raider?.action !== 'wounded' ||
      t >= task.end ||
      (task.towing && (separation > 2.6 || distance(helper, dest) < 0.56))
    ) {
      release(helper, 'drag')
      release(casualty, 'wounded')
      this.rescue.delete(helper)
      this.rescue.delete(casualty)
      return
    }
    if (separation < 1.08) task.towing = true
    if (p === casualty) {
      if (!task.towing || separation < 0.8) return wait(p, watch, true)
      return {
        ...go(helper, clamp((separation - 0.52) * 1.35, 0.23, 1)),
        quiet: true,
        watch,
        crouch: true,
        direct: true,
      }
    }
    if (!task.towing) return { ...go(casualty), run: true, direct: true, quiet: true }
    // The helper backs away facing the casualty. Both bodies still
    // move through the ordinary collision solver, including on ramps.
    return { ...go(dest, separation > 1.32 ? 0.19 : 0.45), watch: at(casualty), quiet: true, direct: true }
  }
  // Stage at the lane's choke, then send the point man across while the
  // second gun covers for a beat and peels out to the other side.
  assemble(s: State, p: Player, team: Player[], target?: Player) {
    const r = p.raider!
    if (
      this.staged.has(r.squad) ||
      !available(p) ||
      s.time - p.spawnTime > 11.5 ||
      r.rank === 'warden' ||
      r.role === 'marksman' ||
      r.spotter ||
      r.guard ||
      (target && gap(p, target) < 14)
    )
      return
    const route = approach(this.map, r, !!r.flank)
    const k = r.inserted ? 0 : 1
    const anchor = route[k],
      exit = route[k + 1]
    if (!exit || gap(p, anchor) > 6.4) return
    const wing = team.find(
      q =>
        available(q) &&
        !q.raider!.spotter &&
        !q.raider!.guard &&
        q.raider!.rank !== 'warden' &&
        q.raider!.role !== 'marksman' &&
        q.raider!.lane === r.lane &&
        gap(q, anchor) < 10,
    )
    if (!wing) return
    const yaw = facing(anchor, exit)
    const back = [
      behind(anchor, yaw, 1.26, 0.44),
      behind(anchor, yaw, 1.15, -0.55),
      behind(anchor, yaw, 1.18),
    ].find(point => this.clearPath(anchor, point))
    if (!back) return
    const left =
      [behind(exit, yaw, 0.53, -1.88), behind(exit, yaw, 0.58, 1.88)].find(q => this.clearPath(exit, q)) ??
      exit
    this.staged.add(r.squad)
    const task: Stack = { lead: p, wing, at: anchor, exit, left, back, start: s.time }
    this.stacks.set(p, task)
    this.stacks.set(wing, task)
    act(p, 'stack', s.time + 3.8)
    act(wing, 'stack', s.time + 3.8)
  }
  entry(s: State, p: Player, target?: Player): Intent | undefined {
    const task = this.stacks.get(p)
    if (!task) return
    const { lead, wing, at: anchor, back, exit, left, start } = task,
      t = s.time
    if (
      [lead, wing].some(q => !q.hp || !['stack', 'breach'].includes(q.raider!.action ?? '')) ||
      (task.go && t > task.go + 1.98) ||
      (!task.go && ((target && gap(p, target) < 8) || t - start > 3.6))
    ) {
      for (const q of [lead, wing]) {
        this.stacks.delete(q)
        release(q, 'stack', 'breach')
      }
      return
    }
    if (!task.ready && gap(lead, anchor) < 1.15 && gap(wing, back) < 1.41) {
      task.ready = t
      shout(s, lead, 'prepare')
    }
    if (
      !task.go &&
      ((task.ready && t - task.ready >= 0.69) ||
        t - start > 2.83 ||
        lead.hurtTime >= start ||
        wing.hurtTime >= start)
    ) {
      task.go = t
      act(lead, 'breach', t + 1.98)
      act(wing, 'breach', t + 1.98)
      shout(s, lead, 'breach')
    }
    const first = p === lead
    if (task.go) {
      if (!first && t - task.go < 0.57) return { ...wait(p, exit), quiet: false }
      return { ...go(first ? exit : left), run: true }
    }
    const dest = first ? anchor : back
    if (distance(p, dest) > 0.42) return { ...go(dest), direct: this.clearPath(p, dest) }
    return { ...wait(p, exit, !first), quiet: !target || first }
  }
  // One conspicuous retreat per team, and only when a real shotgun
  // ambush is in position behind the retreating soldier.
  lure(s: State, p: Player, team: Player[], target: Player) {
    const r = p.raider!
    if (
      this.baited.has(r.squad) ||
      !available(p) ||
      r.spotter ||
      r.guard ||
      r.rank === 'warden' ||
      r.role === 'breacher' ||
      r.role === 'marksman'
    )
      return
    const range = gap(p, target)
    if (range < 6.1 || range > 19) return
    const ambush = team.find(
      q =>
        q.raider!.role === 'breacher' &&
        available(q) &&
        q.raider!.rank !== 'captain' &&
        gap(q, p) < 9 &&
        gap(q, target) > range + 1.25 &&
        this.clearPath(p, q),
    )
    if (!ambush) return
    const yaw = facing(ambush, target)
    const hide = [
      behind(ambush, yaw, 1.92, 1.4),
      behind(ambush, yaw, 1.92, -1.4),
      behind(ambush, yaw, 1.5),
    ].find(q => this.clearPath(p, q))
    if (!hide) return
    const task = { bait: p, ambush, hide, watch: at(target), end: s.time + 3.65 }
    this.baited.add(r.squad)
    this.traps.set(p, task)
    this.traps.set(ambush, task)
    act(p, 'decoy', task.end)
    act(ambush, 'watch', task.end)
    shout(s, p, 'retreat')
  }
  trap(s: State, p: Player, target?: Player): Intent | undefined {
    const job = this.traps.get(p)
    if (!job) return
    const { bait, ambush, hide, end, watch } = job
    if (
      !bait.hp ||
      !ambush.hp ||
      bait.raider!.action !== 'decoy' ||
      ambush.raider!.action !== 'watch' ||
      end <= s.time ||
      (p === ambush && target && gap(p, target) < 7.7) ||
      ambush.hurtTime > end - 3.65
    ) {
      this.traps.delete(bait)
      this.traps.delete(ambush)
      release(bait, 'decoy')
      release(ambush, 'watch')
      if (p === ambush && target && available(ambush)) act(ambush, 'breach', s.time + 1.12)
      return
    }
    if (p === ambush) return { ...wait(p, watch, true), peek: end - s.time < 1.36 }
    return distance(p, hide) > 0.55
      ? { ...go(hide), direct: true, watch, quiet: true }
      : { ...wait(p, watch, true), quiet: false, peek: true }
  }
  // Follow on the protected side of the shield and expose a shoulder
  // when firing. The plate itself can stop an ill-timed friendly shot.
  screen(s: State, p: Player, team: Player[], target?: Player): Intent | undefined {
    const r = p.raider!
    if (r.guard) {
      if (!target) return
      const cycle = (s.time - p.spawnTime) % 4.1
      if (cycle > 2.68 || gap(p, target) < 5.8) {
        act(p, 'brace', s.time + 0.28)
        return { ...wait(p, target), quiet: false }
      }
      return { ...go(target, 0.62), quiet: true, watch: at(target) }
    }
    const bearer = team.find(q => q.raider!.guard && !q.raider!.ride && gap(p, q) < 10)
    if (
      !bearer ||
      (target && gap(p, target) < 6.6) ||
      r.rank === 'warden' ||
      r.spotter ||
      r.role === 'marksman' ||
      (s.time - p.spawnTime > 15 && !target) ||
      Math.abs(bearer.y - p.y) > 0.36
    )
      return
    const index = team.some(q => q !== bearer && q.id < p.id) ? 1 : 0
    const sign = index ? -1 : 1
    const exposing = target && (s.time + index * 1.55) % 3.1 < 1.29
    const dest = behind(bearer, bearer.yaw, index ? 2.05 : 1.1, sign * (exposing ? 0.57 : 0.18))
    if (!this.clearPath(p, dest)) return
    act(p, 'screen', s.time + 0.32)
    const left = distance(p, dest)
    const order =
      left > 0.22
        ? { ...go(dest, clamp(left * 1.45, 0.32, 1)), direct: true }
        : wait(p, target ?? behind(bearer, bearer.yaw, -6))
    return { ...order, lean: exposing && left < 0.64 ? sign : 0, quiet: !exposing || left > 1 }
  }
  spot(s: State, p: Player, team: Player[], target?: Player): Intent | undefined {
    const sniper = team.find(q => q.raider!.role === 'marksman')
    if (!sniper || (target && gap(p, target) < 8.7)) {
      release(p, 'spot')
      return
    }
    if (gap(p, sniper) > 5.1) return go(sniper)
    if (target && smokeDepth(s, eyeOf(p), eyeOf(target)) < 1) {
      const record = this.reports.get(sniper)
      if (!record || record.target !== target.id || s.time - record.time > 3.1) shout(s, p, 'spot')
      this.reports.set(sniper, { target: target.id, time: s.time, by: p })
      act(p, 'spot', s.time + 0.39)
      // Look through binoculars, then drop them and take a supporting shot.
      if ((s.time - p.spawnTime) % 3.98 < 2.72) return wait(p, target)
      release(p, 'spot')
      return { ...wait(p, target, true), quiet: false, peek: true }
    }
    if (s.time - p.spawnTime > 21) return
    const dest = behind(sniper, sniper.yaw, 1.14, 1.32)
    if (distance(p, dest) > 0.7 && this.clearPath(p, dest)) return { ...go(dest, 0.86), direct: true }
    return wait(p, behind(sniper, sniper.yaw, -6), true)
  }
  assisted(s: State, p: Player, target: Player) {
    const report = this.reports.get(p)
    return !!(
      report &&
      report.target === target.id &&
      s.time - report.time < 0.46 &&
      report.by.hp &&
      gap(report.by, p) < 7 &&
      visible(this.map, eyeOf(report.by), eyeOf(target)) &&
      smokeDepth(s, eyeOf(report.by), eyeOf(target)) < 1
    )
  }
}
