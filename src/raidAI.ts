import type { Plan, Position } from './maps/plan.ts'
import type { Front, Lane } from './maps/stronghold.ts'
import { canWalk, distance, gap, visible } from './physics.ts'
import { shout, type Raider } from './raids.ts'
import { approach } from './insertions.ts'
import { Maneuvers } from './maneuvers.ts'
import type { Player, State } from './rules.ts'

// All planning stays on the host. Only equipment, orders with visible
// gestures, and short radio calls travel with the normal state snapshot.
export type Intent = {
  goal: Position
  motion?: 'move' | 'hold' | 'duck'
  watch?: Position
  quiet?: boolean
  speed?: number
  run?: boolean
  turnAway?: boolean
  lean?: number
  peek?: boolean
  direct?: boolean
  covered?: boolean
  exclusive?: boolean
  crouch?: boolean
  sidearm?: boolean
  blind?: boolean
  precision?: number
}
type Mind = {
  step: number
  regroup?: boolean
  next: number
  nextCall: number
  nextDodge: number
  lastHit: number
  stop: number
  shots: number
  lastSeen: number
  alternate: boolean
  moveUntil: number
  destination?: Position
  heard?: Position
  alerted?: number
  drawn?: number
  sighted?: string
  stationed?: number
  rotate?: Position
  waitUntil: number
  volley?: number
  nextVolley: number
  backup?: Position
  guard?: Lane
}
const at = (p: Position) => ({ x: p.x, y: p.y, z: p.z })
const head = (p: Position) => ({ ...p, y: p.y + 1.62 })
const move = (goal: Position, speed = 1): Intent => ({ goal, motion: 'move', speed })
const stay = (p: Player, watch?: Position, duck = false): Intent => ({
  goal: at(p),
  watch,
  motion: duck ? 'duck' : 'hold',
})
const action = (r: Raider, kind: Raider['action'], until: number) => {
  r.action = kind
  r.until = until
}

export class Tactics {
  private minds = new WeakMap<Player, Mind>()
  private map: Plan
  private front: Front
  private special: Maneuvers
  constructor(map: Plan) {
    this.map = map
    this.front = map.front!
    this.special = new Maneuvers(map)
  }
  private mind(p: Player) {
    let m = this.minds.get(p)
    if (!m) {
      m = {
        step: 0,
        next: 0,
        nextCall: p.spawnTime + 2.6,
        nextDodge: 0,
        lastHit: -1,
        stop: 0,
        shots: p.shots,
        lastSeen: p.spawnTime,
        alternate: p.raider?.rank !== 'recruit' && !!p.raider?.flank,
        moveUntil: 0,
        waitUntil: 0,
        nextVolley: 0,
      }
      this.minds.set(p, m)
    }
    return m
  }
  // Prefer a reachable nearby corner that breaks eye contact. A captain
  // favors lateral movement. A routed recruit wants distance above all.
  private cover(p: Player, from: Position, flee: boolean, side = 1) {
    const source = head(from)
    let best: Position = at(p),
      high = -Infinity
    const base = Math.atan2(p.z - from.z, p.x - from.x)
    for (const turn of [0, 0.53, -0.53, 1.12, -1.12, 1.62, -1.62, 2.25, -2.25]) {
      const dx = Math.cos(base + turn * side),
        dz = Math.sin(base + turn * side)
      for (const d of flee ? [8, 5, 3] : [4.6, 2.7]) {
        const probe = { x: p.x + d * dx, z: p.z + d * dz, y: p.y }
        // Reject walls cheaply before asking the navigator to smooth a move.
        if (!canWalk(this.map, p, probe)) continue
        const hidden = !visible(this.map, source, head(probe))
        const score =
          (hidden ? 8 : 0) + (flee ? d * (1 + 0.5 * Math.cos(turn)) : Math.sin(turn) * 4 + d * 0.4)
        if (score > high) {
          high = score
          best = probe
        }
      }
    }
    return best
  }
  private defend(s: State, p: Player, m: Mind, target?: Player, interest?: Position): Intent {
    const w = s.wave!,
      t = s.time,
      front = this.front
    const allies = s.players.filter(q => !q.raider && q.bot && q.hp)
    const i = allies.indexOf(p)
    const humans = s.players.filter(q => !q.bot && q.hp)
    if (m.guard === undefined || w.startsAt) {
      const lead = humans[0]
      const empty = lead && gap(lead, front.guard[0]) <= gap(lead, front.guard[1]) ? 1 : 0
      m.guard = (i + empty) % 2 === 0 ? 0 : 1
    }
    const lane = m.guard,
      gate = front.gates[lane]
    const guard = front.guard[lane]
    if (p.hp < 34 && t - p.hurtTime < 4.4) {
      if (!m.backup || m.lastHit !== p.hurtTime) {
        m.lastHit = p.hurtTime
        m.backup = distance(p, guard) > 12 ? guard : this.cover(p, interest ?? gate.siege, true)
      }
      if (gap(p, m.backup) > 1) return move(m.backup)
      return stay(p, interest ?? gate.siege, true)
    }
    if (target) {
      m.lastSeen = t
      if (gap(p, target) < 7) return { goal: at(target) }
      // Don't trade harmless long-range bursts forever with the last
      // marksman. Close on a marked straggler or a distant exposed shot.
      if (!w.startsAt && w.remaining <= 2 && gap(p, target) > 15) return move(at(target))
      if (gap(p, target) > (target.raider?.rank === 'warden' ? 14 : 22) && (!humans.length || i >= 2))
        return move(at(target))
      if (distance(p, guard) > 10 && p.hp > 60 && i < 2) return move(guard)
      return stay(p, target)
    }
    if (w.startsAt) m.lastSeen = t
    // The last two contacts are marked for every defender, including bots.
    if (!w.startsAt && w.remaining <= 2 && t - m.lastSeen > 4) {
      const last = s.players.filter(q => q.hp && q.raider).sort((a, b) => gap(a, p) - gap(b, p))[0]
      if (last) return move(at(last))
    }
    if (interest && gap(p, interest) < 11) return move(interest)
    // Leave room at both exits. Additional defenders screen a forward
    // position while the closest pair watches the two different gates.
    const home = i < 2 ? guard : i === 2 ? front.forward : i === 3 ? gate.perch : front.guard[lane]
    const focus = interest ?? gate.siege
    if (gap(p, home) > 1.3) return move(home)
    if (!w.startsAt && t - m.lastSeen > 8) {
      const lead = humans[0]
      if (lead && gap(lead, p) > 14 && gap(lead, guard) > 13 && i === 0) return move(at(lead))
      if (gap(p, front.forward) > 2) return move(front.forward)
    }
    return stay(p, focus)
  }
  private follow(s: State, p: Player, r: Raider, m: Mind): Intent {
    const front = this.front,
      gate = front.gates[r.lane],
      route = approach(this.map, r, m.alternate)
    // Never march back through the entire approach after a firefight.
    if (!m.next) m.next = s.time + 7
    // A firefight can carry this member past a bend. Resume from the
    // closest remaining waypoint rather than marching back to the gate.
    if ((m.regroup || (s.time - m.lastSeen < 4.6 && s.time - p.spawnTime > 5)) && m.step < route.length) {
      for (let j = m.step + 1; j < route.length; j++)
        if (gap(p, route[j]) + (m.regroup ? 0.5 : 3) < gap(p, route[m.step])) m.step = j
      if (m.regroup) {
        m.next = s.time + 6.5
        m.regroup = false
      }
    }
    while (m.step < route.length && (gap(p, route[m.step]) < 2 || s.time > m.next)) {
      m.step++
      m.next = s.time + 6.5
    }
    if (m.step < route.length) {
      const close = gap(p, route[m.step]) < 6
      return { ...move(route[m.step], r.role === 'heavy' && close ? 0.68 : 1), run: r.role === 'runner' }
    }
    // Sweep empty pockets, then rotate to the other front. A silent player
    // who left home is found by searching terrain, never by reading their pose.
    const opposite = r.lane ? 0 : 1
    const pockets = this.map.spawns.filter(q => q.side === 'blue')
    const sweep = [
      this.map.flags.blue,
      pockets[0],
      pockets.at(-1)!,
      front.guard[opposite],
      front.forward,
      front.gates[opposite].perch,
      front.gates[opposite].mouth,
      gate.siege,
      gate.mouth,
    ]
    let index = (m.step - route.length) % sweep.length
    if (gap(p, sweep[index]) < 2.5 || s.time > m.next) {
      m.step++
      m.next = s.time + 10
      index = (index + 1) % sweep.length
    }
    return move(sweep[index])
  }
  private officer(s: State, p: Player, r: Raider, m: Mind, target?: Player): Intent | undefined {
    const t = s.time
    if (r.action === 'signal') return { ...stay(p, target ?? this.front.forward), quiet: true }
    if (t >= m.nextCall && (target || t - p.spawnTime > 5.7) && !p.reload) {
      const unit = s.players.filter(q => q !== p && q.hp && q.raider?.squad === r.squad && !q.raider.ride)
      if (unit.length) {
        const flanker = unit.find(q => q.raider!.flank || q.raider!.role === 'breacher')
        action(r, 'signal', t + 0.82)
        shout(s, p, flanker ? 'flank' : 'order')
        m.nextCall = t + 7
        for (const q of unit) {
          const ally = this.mind(q)
          ally.alerted = t
          ally.heard = target ? at(target) : m.heard
          if (q === flanker) ally.alternate = true
          if (!q.raider!.action || q.raider!.action === 'freeze' || q.raider!.action === 'rally')
            action(q.raider!, 'rally', t + 3.7)
        }
        return { ...stay(p, target ?? this.front.forward), quiet: true }
      }
    }
    if (target && m.lastHit !== p.hurtTime && t >= m.nextDodge && t - p.hurtTime < 1) {
      m.lastHit = p.hurtTime
      m.nextDodge = t + 3.9
      m.destination = this.cover(p, target, false, r.lane ? -1 : 1)
      m.moveUntil = t + 1.05
      m.stop = t + 1.45
    }
    if (m.destination && m.stop > t) {
      if (t < m.moveUntil && distance(p, m.destination) > 0.6) return { ...move(m.destination), quiet: true }
      return stay(p, m.heard, true)
    }
  }
  private marksman(s: State, p: Player, r: Raider, m: Mind, target?: Player): Intent | undefined {
    const gate = this.front.gates[r.lane],
      t = s.time
    const watch = m.heard ?? this.front.guard[r.lane]
    // Claim high ground before acquiring a distant target. Abandon a
    // compromised nest and rotate after a shot. No aiming through walls.
    if (!m.stationed && gap(p, gate.perch) < 1.45) m.stationed = t
    if (!m.stationed && t - p.spawnTime < 12 && (!target || gap(p, target) > 9)) {
      return { ...move(gate.perch), quiet: true, turnAway: true }
    }
    if (p.shots !== m.shots) {
      m.shots = p.shots
      m.moveUntil = t + 1.45
      const relocate = gap(p, watch) > 18 && (t - p.spawnTime > 13 || m.shots % 2 === 0)
      m.destination = relocate ? watch : this.cover(p, watch, false, m.shots % 2 ? 1 : -1)
      m.drawn = undefined
      r.action = undefined
    }
    if (m.destination && t < m.moveUntil && gap(p, m.destination) > 0.75)
      return { ...move(m.destination), quiet: true }
    if (target && gap(p, target) > 10) {
      if (t - p.spawnTime > 21 && gap(p, target) > 17) {
        m.drawn = undefined
        r.action = undefined
        return { ...move(at(target)), quiet: true }
      }
      const assisted = this.special.team.assisted(s, p, target)
      if (m.sighted !== target.id || !m.drawn) {
        m.sighted = target.id
        m.drawn = t + (assisted ? 0.54 : s.wave!.number < 4 ? 0.64 : 1.08)
        action(r, 'scope', m.drawn)
      }
      return { ...stay(p, target), quiet: t < m.drawn, precision: assisted ? 0.88 : 1.32 }
    }
    m.sighted = undefined
    if (!target && m.stationed && t - m.stationed < 4.8) return stay(p, watch)
  }
  private boss(s: State, p: Player, r: Raider, m: Mind, target?: Player): Intent | undefined {
    const gate = this.front.gates[r.lane],
      t = s.time
    const watch = m.heard ?? this.front.guard[r.lane]
    if (!m.stationed && gap(p, gate.siege) < 2.6) m.stationed = t
    if (p.shots > m.shots) {
      m.shots = p.shots
      if (p.lastWeapon === 'launcher' && !p.slots[0].ammo) {
        m.nextVolley = t + 3.7
        m.volley = undefined
        // Cross the cistern, circle through the train gap or change the
        // firing angle on the long pier during the exposed reload.
        m.rotate =
          t - p.spawnTime > 20 && m.heard
            ? m.heard
            : m.rotate === gate.siege
              ? this.front.forward
              : gate.siege
        if (gap(p, m.rotate) < 4) m.rotate = this.cover(p, watch, false, m.shots % 4 ? 1 : -1)
        m.moveUntil = t + 2.6
      }
    }
    if (m.rotate && m.moveUntil > t) return { ...move(m.rotate), quiet: true }
    if (target && gap(p, target) > 7) {
      // After the opening bombardment, press the last sighting rather
      // than lobbing shells over the same rail for the entire encounter.
      if (gap(p, target) > 15 && t - p.spawnTime > 23 && r.action !== 'salvo' && !m.volley)
        return { ...move(at(target)), quiet: true }
      if (
        t >= m.nextVolley &&
        !p.reload &&
        !p.cooldown &&
        p.slots[0].ammo &&
        (!m.volley || t > m.volley + 4)
      ) {
        m.volley = t + 1.22
        action(r, 'salvo', m.volley)
        shout(s, p, 'siege')
      }
      if (r.action === 'salvo') return { ...stay(p, target), quiet: true }
      const aim = !!m.volley && t >= m.volley && t - m.volley < 4
      const order = m.stationed || gap(p, target) < 12 ? stay(p, target) : move(gate.siege, 0.75)
      return { ...order, quiet: !aim }
    }
    if (!target && !m.stationed && t - p.spawnTime < 17 && r.phase !== 3) return move(gate.siege)
    if (!target && t - m.lastSeen < 6 && m.heard) return move(m.heard)
  }
  think(s: State, p: Player, target?: Player, interest?: Position, pressure = 0): Intent {
    const m = this.mind(p),
      r = p.raider,
      t = s.time
    if (!r) return this.defend(s, p, m, target, interest)
    if (r.ride?.watchAt !== undefined) {
      // Losing line of sight cancels the glint and its firing window.
      // The descent resumes on schedule even if no target appears.
      if (!target || p.shots) {
        delete r.action
        delete r.until
        m.sighted = undefined
      } else if (m.sighted !== target.id) {
        m.sighted = target.id
        action(r, 'scope', t + 1.12)
      }
      return {
        ...stay(p, target ?? this.front.guard[r.lane]),
        exclusive: true,
        quiet: !target || !!p.shots || t < (r.until ?? Infinity),
        precision: 1.47,
      }
    }
    if (interest) m.heard = at(interest)
    if (target) m.lastSeen = t
    if (
      r.action &&
      t >= (r.until ?? 0) &&
      ['signal', 'rally', 'scatter', 'cover', 'scope', 'salvo'].includes(r.action)
    ) {
      if (r.action === 'scatter' || r.action === 'cover') {
        m.waitUntil = t + (r.action === 'scatter' ? 0.78 : 0.28)
        m.destination = undefined
      }
      r.action = undefined
      delete r.until
    }
    if (r.action === 'scatter' || r.action === 'cover') {
      if (m.alerted !== r.until) {
        m.alternate = false
        m.alerted = r.until
        m.destination = this.cover(p, interest ?? this.front.guard[r.lane], true)
      }
      const flee = r.action === 'scatter',
        dest = m.destination!
      if (!flee && target && t < r.until! - 0.7) return stay(p, target)
      if (distance(p, dest) < 0.7) return { ...stay(p, interest, true), quiet: flee }
      return { ...move(dest), turnAway: flee, quiet: flee, run: flee }
    }
    if (t < m.waitUntil) return { ...stay(p, interest, true), quiet: true }
    const team = s.players.filter(q => q !== p && q.raider?.squad === r.squad && q.hp)
    const task = this.special.think(s, p, team, target, interest, pressure, (q, threat, side = 0) =>
      this.cover(q, threat, !side, side || 1),
    )
    if (r.action === 'stack' || r.action === 'breach') m.regroup = true
    if (task) return task
    const special =
      r.rank === 'warden'
        ? this.boss(s, p, r, m, target)
        : r.rank === 'captain'
          ? this.officer(s, p, r, m, target)
          : r.role === 'marksman'
            ? this.marksman(s, p, r, m, target)
            : undefined
    if (special) return special

    const led = team.some(q => q.raider!.rank === 'captain' || q.raider!.rank === 'warden')
    const brave = led || r.action === 'rally'
    const threat = interest ?? (m.alerted && t - m.alerted < 3 ? m.heard : undefined)
    if (r.rank === 'recruit' && !brave) {
      if (t - p.hurtTime < 0.65 && p.hurtTime > m.lastHit && t > m.nextDodge) {
        m.lastHit = p.hurtTime
        m.nextDodge = t + 4
        m.destination = this.cover(p, threat ?? this.front.guard[r.lane], true)
        m.moveUntil = t + 0.81
      }
      if (m.destination && t < m.moveUntil) return move(m.destination)
    }
    // Hold the inside corner until the officer signals the outside
    // approach. When the leader dies, the order is abandoned immediately.
    if (
      r.rank === 'recruit' &&
      led &&
      r.flank &&
      !m.alternate &&
      t - p.spawnTime < 5 &&
      r.role !== 'runner'
    ) {
      if (target && gap(p, target) < 10) return { goal: at(target) }
      if (m.step > 0 || t - p.spawnTime > 2.25)
        return { ...stay(p, threat ?? this.front.guard[r.lane], true), quiet: r.role === 'breacher' }
    }
    if (!target) {
      if (threat && !m.alternate) return move(threat)
      if (threat && distance(p, threat) < 9) return move(threat)
      return this.follow(s, p, r, m)
    }
    const range = gap(p, target)
    if (r.role === 'breacher') {
      if (range < 6) return { goal: at(target) }
      if (r.rank !== 'captain' && range > 11 && t - p.spawnTime < 13) {
        if (team.length && r.action !== 'rally' && m.step < 3 && (t - p.spawnTime) % 3.7 < 0.65)
          return { ...stay(p, target, true), quiet: true }
        return { ...this.follow(s, p, r, m), run: true, quiet: true }
      }
      return { ...move(at(target)), run: true, quiet: range > 10 }
    }
    if (r.role === 'runner') {
      if (brave && r.rank === 'recruit' && m.nextCall < t) {
        m.nextCall = t + 8
        shout(s, p, 'rush')
      }
      if (range < 5) return { goal: at(target) }
      const dash = (t - p.spawnTime) % 2 < (brave ? 1.38 : 0.95)
      if (dash) return { ...move(at(target)), run: true, quiet: range > 9 }
      return stay(p, target, !brave)
    }
    if (r.role === 'heavy') {
      if (range > 10 && (t - p.spawnTime) % 4 < 2.9) return move(at(target), 0.57)
      return stay(p, target)
    }
    // Fire and movement in pairs. One soldier shoots while the other
    // bounds forward. A leaderless rifleman still knows how to fight.
    if (r.role === 'rifleman' && range > 10 && team.length) {
      const covering = (t - p.spawnTime + (r.flank ? 1.8 : 0)) % 3.6 < 2.1
      if (covering) {
        if (t > m.nextCall && r.rank === 'regular') {
          m.nextCall = t + 7
          shout(s, p, 'pin')
        }
        return stay(p, target)
      }
      if (r.flank && t - p.spawnTime < 14) return this.follow(s, p, r, m)
      return move(at(target), 0.88)
    }
    return { goal: at(target) }
  }
}
