import { maps, mapsFor } from './maps/index.ts'
import { Announcer, call, matchPoint } from './announcer.ts'
import { Assault, armRaider, initialWave, lostDefender, overshieldMax, recover } from './holdout.ts'
import type { Plan, Start } from './maps/plan.ts'
import { movePlayer } from './movement.ts'
import { Arsenal, inventory } from './arsenal.ts'
import { flags, dropFlag } from './objectives.ts'
import { Spawns } from './spawns.ts'
import { Bots } from './bots.ts'
import { Salvage } from './salvage.ts'
import { disembark, hanging, Railway } from './insertions.ts'
import { leaderLost } from './raids.ts'
import {
  assign,
  botDifficulty,
  carrying,
  capacity,
  defaults,
  equip,
  idle,
  modes,
  type Command,
  type Member,
  type Player,
  type Rules,
  type Side,
  type State,
} from './rules.ts'

function createPlayer(m: Member, team: Side): Player {
  return {
    ...m,
    team,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    grace: 0,
    jumpQueue: 0,
    landSpeed: 0,
    landTime: -10,
    takeoffTime: -10,
    grounded: true,
    yaw: 0,
    pitch: 0,
    hp: 0,
    stance: 'stand',
    slots: [equip('rifle'), equip('pistol')],
    active: 0,
    cooldown: 0,
    reload: 0,
    swap: 0,
    shield: 0,
    kills: 0,
    deaths: 0,
    captures: 0,
    returns: 0,
    respawn: 0,
    shots: 0,
    hits: 0,
    steps: 0,
    stepStance: 'stand',
    stepSprint: false,
    material: 'concrete',
    stepDistance: 0,
    moving: false,
    sprinting: false,
    killer: '',
    lastWeapon: 'rifle',
    damageYaw: 0,
    pickupCount: 0,
    feedback: 'body',
    impulse: { x: 0, y: 0, z: 0 },
    wound: 'body',
    hitTime: -10,
    shotTime: -10,
    spawnTime: 0,
    hurtTime: -10,
  }
}

export class Match {
  state: State
  plan: Plan
  controls = new Map<string, Command>()
  spawns: Spawns
  arsenal: Arsenal
  private tapped = new Set<string>()
  private rng: () => number
  private bots: Bots
  private announcer = new Announcer()
  private salvage = new Salvage()
  private railway?: Railway
  private assault?: Assault
  constructor(members: Member[], rules: Rules = defaults, rng: () => number = Math.random) {
    this.rng = rng
    if (!mapsFor(rules.mode).includes(rules.map)) throw new Error('Map unavailable for this mode')
    this.plan = maps[rules.map]
    if (rules.map === 'metro') {
      this.plan = { ...this.plan, blocks: [...this.plan.blocks] }
      this.railway = new Railway(this.plan)
    }
    const teams = assign(members, rules.mode)
    this.state = {
      map: rules.map,
      mode: rules.mode,
      difficulty: botDifficulty(rules.difficulty),
      time: 0,
      calls: [],
      waiting: [],
      winner: '',
      players: members.map((m, i) => createPlayer(m, teams[i])),
      score: { blue: 0, red: 0 },
      grenades: [],
      drops: [],
      shots: [],
      blasts: [],
      notice: '',
      noticeTime: -10,
      pads: this.plan.pickups.map(p => ({ ...p, remaining: 0 })),
      flags: {
        blue: { ...this.plan.flags.blue, team: 'blue', carrier: '', dropped: 0 },
        red: { ...this.plan.flags.red, team: 'red', carrier: '', dropped: 0 },
      },
    }
    if (rules.mode === 'holdout') {
      this.assault = new Assault()
      this.state.wave = initialWave(members.length)
    }
    if (rules.map === 'grand') call(this.state, 'welcome', 1, undefined, 'quiet')
    else call(this.state, rules.mode, 1)
    this.spawns = new Spawns(this.plan)
    this.bots = new Bots(this.plan, rng, maps[rules.map])
    this.arsenal = new Arsenal(this.plan, this.state, rng, (p, q) => this.kill(p, q))
    for (const p of this.state.players) this.respawn(p)
  }
  private clearInput(id: string) {
    this.controls.delete(id)
    this.tapped.delete(id)
    this.bots.reset(id)
  }
  // A controller changes, the body does not. Flags, projectiles, the
  // respawn timer and every other reference keep the same player ID.
  handoff(id: string, bot: boolean, name: string) {
    const p = this.state.players.find(q => q.id === id)
    if (!p || p.raider || this.state.winner) return
    this.clearInput(id)
    this.ready(id)
    p.bot = bot
    p.name = name
    if (this.state.wave && !bot) p.overshield ??= 0
  }
  addPlayer(member: Member) {
    const { players, mode, winner } = this.state
    if (winner || players.filter(p => !p.raider).length >= capacity || players.some(p => p.id === member.id))
      return
    const blue = players.filter(p => p.team === 'blue').length
    const p = createPlayer(
      member,
      mode === 'ffa' ? 'free' : mode === 'holdout' || blue * 2 <= players.length ? 'blue' : 'red',
    )
    this.respawn(p)
    players.push(p)
    return p
  }
  remove(id: string) {
    const p = this.state.players.find(q => q.id === id)
    if (p) dropFlag(this.state, this.plan, p)
    this.clearInput(id)
    this.ready(id)
    this.state.players = this.state.players.filter(q => q.id !== id)
  }
  waitForPlayers() {
    this.state.waiting = this.state.players.filter(p => !p.bot).map(p => p.id)
  }
  ready(id: string) {
    if (this.state.waiting.length) this.state.waiting = this.state.waiting.filter(v => v !== id)
  }
  input(id: string, c: Command) {
    if (c.shoot) this.tapped.add(id)
    const prev = this.controls.get(id)
    // Latch short actions if two network packets arrive between ticks.
    this.controls.set(id, {
      ...c,
      pickup: c.pickup || !!prev?.pickup,
      pickupId: c.pickup ? c.pickupId : prev?.pickupId,
      reload: c.reload || !!prev?.reload,
      jump: c.jump || !!prev?.jump,
      select: c.select === -1 ? (prev?.select ?? -1) : c.select,
    })
  }
  // The host can stall between receiving a packet and simulating it.
  // Stop held controls without losing the taps waiting for that first tick.
  releaseHeld(id: string) {
    const c = this.controls.get(id)
    if (!c) return
    c.forward = c.right = c.lean = 0
    c.sprint = c.shoot = c.aim = false
  }
  private kill(p: Player, q: Player) {
    const s = this.state
    q.deaths++
    this.salvage.release(this.plan, s, q)
    q.killer = p === q ? 'Self' : p.name
    q.respawn = 2.6
    q.moving = q.sprinting = false
    q.reload = 0
    this.announcer.kill(s, this.plan, p, q)
    if (s.wave) {
      if (q.raider) leaderLost(s, q)
      if (!q.raider) {
        s.score.red++
        lostDefender(s, q)
      } else if (q.raider.role === 'warden') {
        s.wave.wardenDown = true
        call(s, 'down', 5)
      }
    }
    dropFlag(s, this.plan, q)
    this.spawns.death(q, s.time)
    if (p === q) return
    p.kills++
    if (s.wave && !p.raider && p.hp > 0) p.hp = Math.min(100, p.hp + 20)
    if (s.mode === 'ffa') matchPoint(s, p.kills)
    if (s.mode === 'ffa' && p.kills >= modes.ffa.limit) s.winner = p.id
    if (s.mode === 'tdm' && p.team !== 'free') {
      s.score[p.team]++
      matchPoint(s, s.score[p.team])
      if (s.score[p.team] >= modes.tdm.limit) s.winner = p.team
    }
  }
  private place(p: Player, start: Start, shield: number) {
    const { x, y, z, yaw } = start
    if (this.state.wave && (!p.bot || p.overshield !== undefined)) {
      p.overshield = overshieldMax
      delete p.breakTime
    }
    Object.assign(p, {
      x,
      y,
      z,
      yaw,
      vx: 0,
      vy: 0,
      vz: 0,
      grace: 0,
      jumpQueue: 0,
      lean: 0,
      rise: 0,
      climb: undefined,
      slide: 0,
      slideRest: 0,
      landSpeed: 0,
      landTime: -10,
      takeoffTime: -10,
      grounded: true,
      stance: 'stand',
      pitch: 0,
      hp: 100,
      respawn: 0,
      spawnTime: this.state.time,
      scavenged: undefined,
      impulse: { x: 0, y: 0, z: 0 },
      hitTime: -10,
      shotTime: -10,
      hurtTime: -10,
      cooldown: 0,
      reload: 0,
      swap: 0,
      sprinting: false,
      moving: false,
      stepDistance: 0,
      active: 0,
      shield,
      slots: [equip('rifle'), equip('pistol')],
    })
    this.spawns.used(start, this.state.time)
    this.clearInput(p.id)
  }
  private respawn(p: Player) {
    const pick = this.spawns.choose(p, this.state.players, this.state.time, this.rng)
    // Retry briefly under siege. Never switch sides, even at the timeout.
    if (p.deaths && pick.dangerous && p.respawn > -1.25) return
    this.place(p, pick.start, pick.dangerous ? 3 : p.deaths ? 1.9 : 1.25)
  }
  tick(dt: number) {
    const s = this.state
    if (s.winner || s.waiting.length) return
    s.time += dt
    this.railway?.tick(s)
    this.salvage.update(this.plan, s, dt)
    this.arsenal.tick(dt)
    if (s.winner) return
    for (const p of s.players) {
      if (!p.hp) continue
      if (p.raider?.ride && disembark(p, s.time)) {
        // A marksman can lock the descender for one aimed shot. Use
        // ordinary perception, tracking, crossfire limits and ballistics.
        if (hanging(p.raider.ride, s.time)) {
          const aim = this.bots.command(s, p, dt)
          p.yaw = aim.yaw
          p.pitch = aim.pitch
          p.cooldown = Math.max(0, p.cooldown - dt)
          this.arsenal.fire(p, aim)
        }
        continue
      }
      const c = p.bot
        ? this.bots.command(s, p, dt)
        : (this.controls.get(p.id) ?? { ...idle(), yaw: p.yaw, pitch: p.pitch, stance: p.stance })
      p.shield = Math.max(0, p.shield - dt)
      if (!p.raider) recover(p, s.time, dt)
      p.yaw = c.yaw
      p.pitch = c.pitch
      movePlayer(this.plan, p, c, dt, carrying(s, p), s.time)
      inventory(s, p, c, dt)
      this.arsenal.fire(p, this.tapped.delete(p.id) && !c.shoot ? { ...c, shoot: true } : c)
      c.jump = c.reload = c.pickup = false
      c.pickupId = undefined
      c.select = -1
      if (s.winner) break
    }
    if (s.winner) return
    if (s.mode === 'ctf') flags(s, this.plan, dt)
    this.assault?.update(
      s,
      dt,
      this.rng,
      (lane, warned) =>
        this.spawns.choose(
          createPlayer({ id: 'entry', name: '', bot: true }, 'red'),
          s.players,
          s.time,
          this.rng,
          lane,
          warned,
        ).start,
      ({ id, unit, start, ride }) => {
        const p = createPlayer({ id, name: '', bot: true }, 'red')
        this.place(p, start, 0)
        armRaider(p, unit.role, s.players.filter(q => !q.raider).length, unit)
        if (ride) {
          p.raider!.ride = ride
          p.grounded = false
        }
        s.players.push(p)
      },
    )
    if (s.winner) return
    // Rank spawns after everyone has moved. A later player rounding a corner
    // this frame must be visible to the spawn evaluator, regardless of join order.
    for (const p of s.players)
      if (!p.hp && !p.raider && !p.eliminated) {
        const previous = p.respawn
        p.respawn -= dt
        if (p.respawn <= 0 && (previous > 0 || Math.floor(previous * 4) !== Math.floor(p.respawn * 4)))
          this.respawn(p)
      }
  }
}
