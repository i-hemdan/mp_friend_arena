import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Arsenal } from '../src/arsenal.ts'
import { sees } from '../src/bots.ts'
import { armRaider, type Role } from '../src/holdout.ts'
import { type Rank, leaderLost } from '../src/raids.ts'
import { Tactics } from '../src/raidAI.ts'
import { type Block, type Plan } from '../src/maps/plan.ts'
import { eyeOf, visible, gap, distance } from '../src/physics.ts'
import { equip, idle, type Player, weaponOf } from '../src/rules.ts'
import { canThrow, cloudLife, smokeDepth, throwCanister, windup } from '../src/equipment.ts'
import { Fireteams } from '../src/fireteam.ts'
import { dt, game, place } from './common.ts'

function field(n = 2, blocks: Block[] = []) {
  const m = game('holdout', 'court', n)
  const s = m.state,
    plan: Plan = { ...m.plan, blocks }
  const [player, lead, helper, ally] = s.players
  const arsenal = new Arsenal(
    plan,
    s,
    () => 0,
    () => {},
  )
  const tactics = new Tactics(plan)
  s.wave!.startsAt = 0
  s.wave!.number = 5
  s.wave!.remaining = 8
  s.time = 10
  place(player, 0, 0)
  const train = (p: Player, rank: Rank, role: Role, x = 0, z = -10, flags = {}) => {
    p.team = 'red'
    p.bot = true
    armRaider(p, role, 1, { rank, role, squad: 501, lane: 0, flank: false, ...flags })
    place(p, x, z)
    p.yaw = Math.PI
    p.cooldown = 0
  }
  for (const p of s.players.slice(1)) train(p, 'regular', 'rifleman')
  const fire = (p: Player) => {
    p.cooldown = 0
    arsenal.fire(p, { ...idle(), shoot: true })
  }
  const tick = (time: number) => {
    for (let j = 0; j < Math.ceil(time / dt); j++) {
      s.time += dt
      arsenal.tick(dt)
    }
  }
  return { s, plan, arsenal, tactics, player, lead, helper, ally, train, fire, tick }
}
const barrier = (height: number, z = -8.95): Block => ({
  kind: 'wall',
  surface: 'metal',
  x: 0,
  z,
  d: 0.82,
  w: 3,
  bottom: 0,
  top: height,
})
test('a moving shield intercepts fire from either team, breaks, and leaves feet and flanks open', () => {
  const { s, lead, player, helper, train, fire } = field(3)
  train(lead, 'regular', 'heavy', 0, -6, { shieldBearer: true })
  const r = lead.raider!
  fire(player)
  assert.equal(s.shots.at(-1)!.impacts[0].surface, 'metal')
  assert.equal(r.guard, 162 - 18)
  assert.equal(player.feedback, 'protected')
  assert.equal(lead.hp, r.health)
  const before = player.overshield
  fire(helper)
  assert.equal(r.guard, 144)
  assert.equal(player.overshield, before)
  player.pitch = Math.atan2(0.14 - 1.62, 6)
  fire(player)
  assert.equal(lead.hp, r.health - 18)
  player.pitch = 0
  lead.yaw = Math.PI / 2
  fire(player)
  assert.equal(lead.hp, r.health - 18 - 29)
  lead.yaw = Math.PI
  r.guard = 9
  fire(player)
  assert.equal(r.guard, 0)
  assert.equal(r.plateTime, s.time)
  fire(player)
  assert.equal(lead.hp, r.health - 18 - 58)
})
test('a GL2 round strikes the plate, then splash reaches the bearer and stops at concrete', () => {
  const { s, lead, player, train, fire, tick, plan, helper } = field(3)
  plan.blocks.push(barrier(3, -7))
  train(lead, 'regular', 'heavy', 0, -6, { shieldBearer: true })
  train(helper, 'recruit', 'runner', 0, -8)
  player.slots[0] = equip('launcher')
  fire(player)
  tick(0.27)
  assert.ok(s.blasts.length && s.blasts[0].z > -5.5)
  assert.ok(lead.hp < lead.raider!.health)
  assert.equal(helper.hp, helper.raider!.health)
})
test('one timed smoke screen hides targets from both sides and expires, without blocking rounds', () => {
  const { s, plan, lead, player, fire, tick } = field()
  const spot = { x: 0, y: 0, z: -5 }
  assert.ok(canThrow(plan, s, lead, spot, 'smoke'))
  throwCanister(s, lead, spot, 'smoke')
  tick(0.62)
  assert.equal(s.grenades.length, 1)
  tick(1.65)
  assert.equal(s.grenades.length, 0)
  assert.equal(s.wave!.smoke?.length, 1)
  assert.ok(smokeDepth(s, eyeOf(lead), eyeOf(player)) > 3.9)
  assert.ok(smokeDepth(s, spot, eyeOf(lead)) > 1)
  assert.ok(!sees(plan, lead, player, s) && !sees(plan, player, lead, s))
  fire(player)
  assert.ok(lead.hp < lead.raider!.health)
  tick(cloudLife)
  assert.ok(sees(plan, lead, player, s))
  assert.equal(s.wave!.smoke?.length, 0)
})
test('a frag bounces before opening, honors walls and keeps its fuse after the thrower falls', () => {
  const { s, plan, lead, player, tick } = field()
  assert.ok(canThrow(plan, s, lead, player, 'frag'))
  throwCanister(s, lead, player, 'frag')
  lead.hp = 0
  const hp = player.overshield!
  tick(1.65)
  assert.equal(s.blasts.length, 0)
  assert.ok(s.grenades[0].y < 0.51)
  tick(0.4)
  assert.equal(s.blasts.length, 1)
  assert.ok(player.overshield! < hp)
  const wall = field(2, [barrier(4, -5)])
  assert.equal(canThrow(wall.plan, wall.s, wall.lead, wall.player, 'frag'), false)
  throwCanister(wall.s, wall.lead, wall.player, 'frag')
  wall.tick(2.1)
  assert.ok(wall.s.blasts[0].z < -5)
  assert.equal(wall.player.overshield, hp)
})
test('a pinned recruit ducks and fires high over short cover at the last sound', () => {
  const { s, plan, lead, train, player, tactics, fire } = field(2, [barrier(1.29)])
  train(lead, 'recruit', 'rifleman')
  lead.stance = 'crouch'
  assert.ok(!visible(plan, eyeOf(lead), eyeOf(player)))
  assert.equal(tactics.think(s, lead, undefined, player, 0.9).blind, true)
  s.time += 0.5
  player.x = 4
  const spray = tactics.think(s, lead)
  assert.equal(spray.watch!.x, 0)
  assert.equal(spray.quiet, false)
  fire(lead)
  assert.ok(s.shots[0].origin.y > 1.5 && eyeOf(lead).y < 1.1)
  plan.blocks.push({ ...barrier(1.39, -10), bottom: 1.3 })
  fire(lead)
  assert.equal(lead.shots, 1)
})
test('a shaken recruit sees a death, freezes, then charges the last sighting once', () => {
  const { s, lead, train, helper, player, tactics } = field(3)
  train(lead, 'recruit', 'runner')
  helper.hp = 0
  helper.hurtTime = s.time
  helper.z = -6
  assert.equal(tactics.think(s, lead, player, player).motion, 'duck')
  assert.equal(lead.raider!.action, 'freeze')
  s.time += 1.4
  assert.ok(tactics.think(s, lead, player, player).run)
  assert.equal(lead.raider!.action, 'charge')
  s.time += 4
  tactics.think(s, lead, player, player)
  assert.notEqual(lead.raider!.action, 'charge')
})
test('a held angle draws a warned grenade with a fixed aim point, and a hit spoils the throw', () => {
  for (const interrupt of [false, true]) {
    const { s, lead, player, tactics } = field()
    tactics.think(s, lead, player, player)
    for (let i = 0; i < 9; i++) {
      s.time += 0.2
      tactics.think(s, lead, player, player)
    }
    assert.equal(lead.raider!.action, 'throw')
    assert.equal(s.grenades.length, 0)
    assert.match(s.wave!.shout!.clip, /raid-(frag|grenade)/)
    player.x = 8
    if (interrupt) lead.hurtTime = s.time
    s.time += windup
    tactics.think(s, lead, player, player)
    assert.equal(s.grenades.length, interrupt ? 0 : 1)
    if (!interrupt) assert.equal(s.grenades[0].velocity.x, 0)
  }
})
test('a captain orders a real extraction, locks both guns immediately and cancels on a casualty', () => {
  const { tactics, lead, helper, ally, train, fire, s, player } = field(4)
  train(lead, 'captain', 'rifleman', -1)
  train(ally, 'recruit', 'runner', 1)
  ally.hp = 11
  ally.hurtTime = s.time
  const order = tactics.think(s, lead, player, player)
  assert.ok(order.quiet)
  assert.equal(lead.raider!.action, 'order')
  assert.equal(helper.raider!.action, 'drag')
  assert.equal(ally.raider!.action, 'wounded')
  for (const p of [helper, ally, lead]) {
    fire(p)
    assert.equal(p.shots, 0)
  }
  const pull = tactics.think(s, helper, player, player)
  assert.ok(pull.quiet && distance(pull.goal, player) > distance(helper, player))
  helper.z -= 0.8
  const tow = tactics.think(s, ally, player, player)
  assert.ok(tow.quiet && tow.crouch && gap(tow.goal, helper) === 0)
  helper.hp = 0
  tactics.think(s, ally, player, player)
  assert.notEqual(ally.raider!.action, 'wounded')
  assert.equal(ally.hp, 11)
})
test('a fallen captain can be replaced once and the field promotion can be interrupted', () => {
  for (const interrupt of [false, true]) {
    const { lead, s, tactics, helper, train } = field(4)
    train(lead, 'captain', 'rifleman')
    lead.hp = 0
    leaderLost(s, lead)
    assert.ok(helper.raider!.successor)
    s.time += 1.54
    tactics.think(s, helper)
    s.time += 0.3
    assert.ok(tactics.think(s, helper).quiet)
    assert.equal(helper.raider!.action, 'promote')
    if (interrupt) helper.hurtTime = s.time + 0.2
    s.time += 1.28
    tactics.think(s, helper)
    assert.equal(helper.raider!.rank, interrupt ? 'regular' : 'captain')
    assert.ok(!helper.raider!.successor)
    s.time += 3
    tactics.think(s, helper)
    assert.notEqual(helper.raider!.action, 'promote')
  }
})
test('an isolated captain duels, withdraws to recover once, and cannot heal under fire', () => {
  const { lead, s, tactics, train, player } = field()
  train(lead, 'captain', 'breacher')
  assert.ok(tactics.think(s, lead, player, player).sidearm)
  s.time += 1.6
  lead.hp = 19
  lead.hurtTime = s.time
  const exit = tactics.think(s, lead, player, player)
  assert.ok(exit.quiet && exit.run && exit.turnAway)
  place(lead, exit.goal.x, exit.goal.z)
  s.time += 1.7
  tactics.think(s, lead, player, player)
  assert.equal(lead.hp, 19)
  tactics.think(s, lead)
  s.time += 1
  tactics.think(s, lead)
  assert.ok(lead.hp > 19 && lead.hp < lead.raider!.health)
  lead.hp = 14
  s.time += 2
  tactics.think(s, lead, player, player)
  assert.notEqual(lead.raider!.action, 'recover')
})
test('a spotter must see the target to steady the sniper and a break call uses a frozen point', () => {
  const { lead, s, tactics, train, player, helper, plan } = field(3)
  train(lead, 'regular', 'marksman')
  train(helper, 'regular', 'rifleman', 1, -10, { spotter: true })
  const team = new Fireteams(plan)
  team.spot(s, helper, [lead], player)
  assert.ok(team.assisted(s, lead, player))
  s.wave!.smoke = [{ time: s.time - 1, id: -1, x: 0, z: -5, y: 0.1 }]
  assert.ok(!team.assisted(s, lead, player))
  s.wave!.smoke = []
  helper.hp = 0
  assert.ok(!team.assisted(s, lead, player))
  train(lead, 'regular', 'rifleman')
  player.breakTime = s.time
  player.overshield = 0
  const order = tactics.think(s, lead, player, player)
  assert.ok(order.run)
  player.x = 17
  assert.equal(tactics.think(s, lead).goal.x, 0)
})
test('a breacher waits on a sound, checks the corner and bursts from the ambush', () => {
  const { lead, s, tactics, train, player } = field(2, [barrier(3)])
  train(lead, 'regular', 'breacher')
  const sound = { x: 0, y: 0, z: -6 }
  const start = tactics.think(s, lead, undefined, sound)
  assert.ok(start.quiet && start.motion === 'duck')
  s.time += 1.6
  assert.ok(tactics.think(s, lead, undefined, sound).peek)
  place(player, 3, -6)
  assert.ok(tactics.think(s, lead, player, player).run)
})
test('a lure retreats behind a living breacher, and losing the ambusher ends the order', () => {
  const { lead, s, tactics, train, player, helper } = field(3)
  train(helper, 'regular', 'breacher', 1, -13)
  const bait = tactics.think(s, lead, player, player)
  assert.ok(bait.quiet && distance(bait.goal, player) > distance(helper, player))
  assert.equal(helper.raider!.action, 'watch')
  helper.hp = 0
  tactics.think(s, lead, player, player)
  assert.notEqual(lead.raider!.action, 'decoy')
})
test('the Warden sheds armor, calls the escort, screens the advance and commits to the rifle', () => {
  const { lead, s, tactics, train, player, helper } = field(3)
  train(lead, 'warden', 'warden', 0, -17)
  assert.equal(weaponOf(lead).key, 'launcher')
  lead.hp = 260
  tactics.think(s, lead, player, player)
  assert.equal(lead.raider!.phase, 2)
  assert.equal(helper.raider!.action, 'charge')
  s.time += 0.9
  tactics.think(s, lead, player, player)
  assert.equal(lead.raider!.action, 'throw')
  s.time += windup + 0.01
  tactics.think(s, lead, player, player)
  assert.equal(s.grenades[0].payload, 'smoke')
  lead.hp = 100
  s.time += 0.4
  tactics.think(s, lead, player, player)
  assert.equal(lead.raider!.plateTime, s.time)
  assert.equal(lead.raider!.phase, 3)
  s.time += 0.8
  const order = tactics.think(s, lead, player, player)
  assert.ok(order.sidearm && order.run)
})
