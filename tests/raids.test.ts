import { test } from 'node:test'
import assert from 'node:assert/strict'
import { armRaider, waveSize, type Role } from '../src/holdout.ts'
import { formation, leaderLost, type Rank, shout, squadSounds } from '../src/raids.ts'
import { Tactics } from '../src/raidAI.ts'
import { holdoutIds } from '../src/maps/index.ts'
import { gap, canWalk, eyeOf } from '../src/physics.ts'
import { exposedAt } from '../src/spawns.ts'
import { idle, type Player } from '../src/rules.ts'
import { Match } from '../src/game.ts'
import { advance, game, place, members } from './common.ts'

function encounter() {
  const m = game('holdout', 'court', 5),
    s = m.state,
    tactics = new Tactics(m.plan)
  const [player, leader, recruit, regular, other] = s.players
  function equip(p: Player, rank: Rank, role: Role, x: number, squad = 107) {
    p.team = 'red'
    armRaider(p, role, 1, { rank, role, lane: 0, squad, flank: rank === 'recruit' })
    place(p, x, 4)
  }
  place(player, -5, 7)
  equip(leader, 'captain', 'rifleman', -5)
  equip(recruit, 'recruit', 'breacher', -3)
  equip(regular, 'regular', 'rifleman', -7)
  equip(other, 'recruit', 'runner', -2, 314)
  s.wave!.startsAt = 0
  s.time = 3.1
  return { m, s, tactics, player, leader, recruit, regular, other, equip }
}

test('a grenade warning interrupts routine orders and survives the death of the speaker', () => {
  const { s, leader, regular } = encounter()
  shout(s, leader, 'order')
  s.time += 0.25
  shout(s, leader, 'grenade')
  const warning = s.wave!.shout!
  assert.ok(['raid-frag', 'raid-grenade'].includes(warning.clip))
  s.time += 0.12
  leader.hp = 0
  leaderLost(s, leader)
  shout(s, regular, 'shields')
  assert.equal(s.wave!.shout, warning)
  assert.equal(warning.x, leader.x)
  s.time += 1.2
  shout(s, regular, 'shields')
  assert.equal(s.wave!.shout!.clip, 'raid-shields')
})

test('the nine rosters teach ranks, then vary weapons, approaches and squad size without losing entries', () => {
  for (const map of holdoutIds) {
    const { state: s } = game('holdout', map, 1)
    const wave = s.wave!
    let count = 0
    const used = new Set<number>()
    for (let n = 1; n <= 9; n++) {
      wave.number = n
      const units = formation(s, waveSize(n, 1), 1)
      assert.equal(units.length, waveSize(n, 1))
      assert.ok(units.every(u => !used.has(u.squad)))
      for (const u of units) used.add(u.squad)
      assert.equal(units[0].lane, 1)
      assert.ok(units.some(u => u.lane === 0))
      if (n === 1)
        assert.ok(units.every(u => ['runner', 'rifleman'].includes(u.role) && u.rank !== 'captain'))
      if (n === 2)
        assert.deepEqual(
          units.slice(0, 2).map(u => u.rank),
          ['captain', 'recruit'],
        )
      if (n === 3) assert.ok(units.some(u => u.role === 'heavy'))
      if (n === 4) assert.equal(units.filter(u => u.role === 'marksman').length, 1)
      if (n === 6) assert.ok(units.some(u => u.role === 'marksman') && units.some(u => u.role === 'heavy'))
      if (n === 9) {
        assert.deepEqual(
          units.slice(0, 2).map(u => u.rank),
          ['warden', 'recruit'],
        )
        assert.equal(units.filter(u => u.squad === units[0].squad).length, 2)
      }
      assert.equal(units.filter(u => u.role === 'warden').length, n === 9 ? 1 : 0)
      count += units.length
    }
    assert.equal(count, 120)
  }
})

for (const after of [false, true])
  test(
    'captain lost ' + (after ? 'mid-order' : 'before signaling') + ' breaks only its own nearby squad',
    () => {
      const { s, m, tactics, player, leader, recruit, regular, other } = encounter()
      other.raider!.action = 'rally'
      other.raider!.until = 7
      if (after) {
        const c = tactics.think(s, leader, player, player)
        assert.equal(leader.raider!.action, 'signal')
        assert.equal(c.quiet, true)
        assert.ok(squadSounds.includes(s.wave!.shout!.clip))
        assert.equal(recruit.raider!.action, 'rally')
        assert.equal(regular.raider!.action, 'rally')
        const snap = JSON.parse(JSON.stringify(s))
        assert.equal(snap.players[1].raider.action, 'signal')
        assert.equal(snap.players[1].raider.squad, snap.players[2].raider.squad)
      }
      leader.hp = 1
      m.arsenal.fire(player, { ...idle(), aim: true, shoot: true })
      assert.equal(leader.hp, 0)
      assert.equal(leader.raider!.action, undefined)
      assert.equal(recruit.raider!.action, 'scatter')
      assert.equal(regular.raider!.action, 'cover')
      assert.equal(other.raider!.action, 'rally')
      assert.ok(s.wave!.shout && s.wave!.shout.x === recruit.x)
      const panic = tactics.think(s, recruit, player, player)
      assert.ok(panic.quiet && panic.turnAway && panic.run)
      assert.ok(canWalk(m.plan, recruit, panic.goal) && gap(recruit, panic.goal) > 2)
      assert.equal(tactics.think(s, regular, player, player).quiet, undefined)
      const until = recruit.raider!.until!
      assert.ok(until - s.time >= 2 && until - s.time <= 3)
      s.time = until + 0.01
      const regroup = tactics.think(s, recruit, player, player)
      assert.equal(regroup.motion, 'duck')
      assert.equal(regroup.quiet, true)
      s.time += 0.85
      assert.equal(recruit.raider!.action, undefined)
      assert.ok(!tactics.think(s, recruit, player, player).quiet)
    },
  )

test('a captain reacts to incoming fire with a reachable dodge, then a crouched pause', () => {
  const { s, tactics, m, leader, player } = encounter()
  s.time = 1.13
  leader.hurtTime = s.time
  const dodge = tactics.think(s, leader, player, player)
  assert.ok(dodge.quiet && dodge.motion === 'move' && gap(leader, dodge.goal) > 1)
  assert.ok(canWalk(m.plan, leader, dodge.goal))
  s.time += 1.1
  assert.equal(tactics.think(s, leader, player, player).motion, 'duck')
})

test('losing the Warden in a confined bay interrupts its escort, with no transfer to a replacement', () => {
  const { s, tactics, m, leader, recruit, player, regular, equip } = encounter()
  equip(leader, 'warden', 'warden', -5, 900)
  equip(recruit, 'recruit', 'runner', -5, 900)
  const pocket = m.plan.spawns.find(p => p.side === 'blue')!
  place(recruit, pocket.x, pocket.z, pocket.y)
  place(leader, pocket.x + 1, pocket.z, pocket.y)
  leader.hp = 0
  leaderLost(s, leader)
  const retreat = tactics.think(s, recruit, player, player)
  assert.ok(retreat.quiet)
  assert.ok(canWalk(m.plan, recruit, retreat.goal))
  assert.equal(regular.raider!.action, undefined)
  const replacement = { ...recruit }
  equip(replacement, 'regular', 'rifleman', -3, 901)
  assert.ok(!tactics.think(s, replacement, player, player).quiet)
  assert.equal(replacement.raider!.action, undefined)
  s.time += 3
  tactics.think(s, recruit)
  s.time += 0.9
  assert.ok(!tactics.think(s, recruit).quiet)
})

test('a marksman reaches its assigned perch and warns on each new shot, even after losing sight', () => {
  const { s, tactics, m, regular, player, equip } = encounter()
  equip(regular, 'regular', 'marksman', -5)
  const perch = m.plan.front!.gates[0].perch
  assert.deepEqual(tactics.think(s, regular).goal, perch)
  place(regular, perch.x, perch.z, perch.y)
  const aim = tactics.think(s, regular, player, player)
  assert.equal(regular.raider!.action, 'scope')
  assert.ok(aim.quiet)
  s.time += 0.7
  assert.equal(tactics.think(s, regular, player, player).quiet, false)
  tactics.think(s, regular)
  assert.ok(tactics.think(s, regular, player, player).quiet)
  s.time += 0.7
  regular.shots = 1
  const after = tactics.think(s, regular, player, player)
  assert.equal(after.motion, 'move')
  assert.equal(after.quiet, true)
  s.time += 24
  assert.equal(tactics.think(s, regular, player, player).motion, 'move')
})

test('Warden signals, commits to a salvo and leaves the firing angle with an empty launcher', () => {
  const { s, tactics, m, leader, player, equip } = encounter()
  equip(leader, 'warden', 'warden', -5)
  const front = m.plan.front!,
    siege = front.gates[0].siege
  place(leader, siege.x, siege.z, siege.y)
  place(player, front.guard[0].x, front.guard[0].z, front.guard[0].y)
  leader.cooldown = 0
  assert.ok(tactics.think(s, leader, player, player).quiet)
  assert.equal(leader.raider!.action, 'salvo')
  s.time += 1.23
  assert.equal(tactics.think(s, leader, player, player).quiet, false)
  leader.lastWeapon = 'launcher'
  leader.shots = 2
  leader.slots[0].ammo = 0
  const reload = tactics.think(s, leader, player, player)
  assert.equal(reload.motion, 'move')
  assert.ok(reload.quiet && gap(leader, reload.goal) > 2)
})

test('the director rechecks the warned spawn and switches gates when the first is camped', () => {
  for (const map of holdoutIds)
    for (const lane of [0, 1]) {
      const m = new Match(members(1), { mode: 'holdout', map }, () => (lane === 0 ? 0.12 : 0.78))
      const [player] = m.state.players,
        w = m.state.wave!
      advance(m, 6.1)
      const prev = w.inbound!
      assert.equal(prev.gate, lane)
      const spots = m.plan.spawns.filter(p => p.side === 'red' && p.gate === lane)
      const center = spots.find(q =>
        spots.every(p => gap(q, p) < 5.5 || exposedAt(m.plan, eyeOf({ ...q, stance: 'stand' }), p)),
      )!
      assert.ok(center, map)
      place(player, center.x, center.z, center.y)
      advance(m, 0.94)
      const fresh = w.inbound!
      assert.notEqual(fresh.gate, lane)
      assert.ok(fresh.since >= prev.at && fresh.at - fresh.since >= 0.74)
      assert.ok(!exposedAt(m.plan, eyeOf(player), fresh))
      advance(m, 0.73)
      const enemy = m.state.players.find(p => p.raider)!
      assert.ok(enemy && enemy.raider!.lane === fresh.gate)
    }
})
