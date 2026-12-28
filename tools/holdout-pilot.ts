// Paired Medium runs through the human input path. The live squad responds
// to a human seat in both cases. The external controller only sends commands.
import assert from 'node:assert/strict'
import { Bots } from '../src/bots.ts'
import { Match } from '../src/game.ts'
import { overshieldMax } from '../src/holdout.ts'
import { holdoutIds, type MapId } from '../src/maps/index.ts'
import { poses, support } from '../src/physics.ts'
import { dt, members, seed } from '../tests/common.ts'

function play(map: MapId, defenders: number, trial: number, shield: boolean) {
  const roster = members(defenders, true)
  roster[0].bot = false
  const code = 325 + trial * 100 + defenders
  const g = new Match(roster, { mode: 'holdout', map, difficulty: 'medium' }, seed(code))
  const { state: s, plan } = g
  const p = s.players[0],
    wave = s.wave!
  const controller = new Bots(plan, seed(code * 17))
  const pilot = { ...p, bot: true }
  const home = plan.front!.zone(p)
  const gates = [0, 0],
    deaths: number[] = [],
    contact: number[] = []
  const arrivals = { train: 0, boat: 0, air: 0, rappel: 0 }
  const actions: Record<string, number> = {}
  const previousAction = new WeakMap<object, string>()
  let weaponsDropped = 0,
    leanShots = 0,
    peekShots = 0
  let spawn = -1,
    number = 0,
    start = 0,
    atHome = 0,
    ticks = 0,
    lastFight = 0,
    quiet = 0,
    breaks = 0
  assert.equal(p.overshield, overshieldMax)
  if (!shield) delete p.overshield

  for (let frame = 0; !s.winner; frame++) {
    if (p.hp) {
      if (spawn !== p.spawnTime) {
        controller.reset(p.id)
        spawn = p.spawnTime
      }
      // In its own view the controller must see itself among AI defenders
      // when choosing a guard post. Never change the real roster.
      Object.assign(pilot, p, { bot: true })
      const view = { ...s, players: s.players.map(q => (q === p ? pilot : q)) }
      g.input(p.id, controller.command(view, pilot, dt))
    }
    const previousDeaths = p.deaths,
      previousBreak = p.breakTime
    g.tick(dt)
    // Count soldiers, not vehicles. A reserved passenger may have to
    // approach on foot if the player moves into a landing zone.
    for (const q of s.players) {
      const r = q.raider
      if (!r) continue
      if (r.ride && q.spawnTime === s.time) arrivals[r.ride.kind]++
      if (r.action && previousAction.get(q) !== r.action) actions[r.action] = (actions[r.action] ?? 0) + 1
      previousAction.set(q, r.action ?? '')
      if (q.shotTime === s.time) {
        if (q.lean) leanShots++
        if (q.rise) peekShots++
      }
    }
    for (const drop of s.drops) if (drop.time === s.time) weaponsDropped++
    // Respawning restores the shield on a human slot. Strip it after each
    // tick in the control run, including the tick of a protected respawn.
    if (!shield) delete p.overshield
    else assert.ok(p.overshield !== undefined && p.overshield >= 0 && p.overshield <= overshieldMax)
    assert.ok(p.hp >= 0 && p.hp <= 100)
    assert.ok(frame * dt < 1800, 'Match timeout')
    if (wave.startsAt) continue
    if (wave.number !== number) {
      number = wave.number
      start = lastFight = s.time
      deaths.push(0)
    }
    assert.ok(s.time - start < 185, 'Wave timeout')
    if (wave.inbound?.since === s.time) gates[wave.inbound.gate]++
    if (p.breakTime !== undefined && p.breakTime !== previousBreak) breaks++
    deaths[number - 1] += p.deaths - previousDeaths
    if (s.shots.some(shot => shot.time === s.time)) {
      if (contact.length < number) contact.push(+(s.time - start).toFixed(2))
      lastFight = s.time
    }
    quiet = Math.max(quiet, s.time - lastFight)
    if (p.hp && frame % 6 === 0) {
      assert.ok(Number.isFinite(support(plan, p, p.y, poses[p.stance].height)))
      if (plan.front!.zone(p) === home) atHome++
      ticks++
    }
  }
  return {
    map,
    defenders,
    trial,
    shield,
    waves: s.score.blue,
    kills: p.kills,
    deaths: p.deaths,
    seconds: Math.round(s.time),
    breaks,
    arrivals,
    actions,
    weaponsDropped,
    leanShots,
    peekShots,
    gates,
    deathsByWave: deaths,
    firstShot: contact,
    longestLull: +quiet.toFixed(2),
    homePercent: Math.round((100 * atHome) / ticks),
  }
}

const reps = Number(process.argv[2] || 3)
if (!Number.isInteger(reps) || reps <= 0) throw Error('Use a positive integer number of trials.')
for (const map of holdoutIds)
  for (const defenders of [1, 3, 6])
    for (let i = 0; i < reps; i++)
      for (const shield of [true, false]) console.log(JSON.stringify(play(map, defenders, i, shield)))
