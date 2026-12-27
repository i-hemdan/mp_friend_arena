import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/game.ts'
import { armRaider, raidDamage, raiders, spectatorTarget, type Role } from '../src/holdout.ts'
import { inventory } from '../src/arsenal.ts'
import { holdoutIds, mapIds } from '../src/maps/index.ts'
import { HostSeats } from '../src/seats.ts'
import { idle, equip, capacity, modes, type Player, type State } from '../src/rules.ts'
import { dt, advance, game, members, place, seed } from './common.ts'

const raid = (s: State) => s.players.filter(p => p.raider && p.hp)
function eliminate(match: Match, shooter: Player, target: Player) {
  place(shooter, 0, 1)
  place(target, 0, -1)
  shooter.active = 0
  shooter.slots[0] = equip('rifle')
  shooter.cooldown = shooter.reload = shooter.swap = 0
  target.hp = 1
  match.arsenal.fire(shooter, { ...idle(), aim: true, shoot: true })
  assert.equal(target.hp, 0)
}

test('map restrictions are enforced at match creation as well as in setup', () => {
  for (const map of mapIds) assert.throws(() => game('holdout', map), /Map unavailable/)
  for (const map of holdoutIds)
    for (const mode of ['ctf', 'ffa', 'tdm'] as const) assert.throws(() => game(mode, map), /Map unavailable/)
  const players = members(6)
  const m = new Match(
    players.map(p => ({ ...p, preference: 'red' })),
    { mode: 'holdout', map: 'metro' },
  )
  assert.ok(m.state.players.every(p => p.team === 'blue'))
  assert.equal(m.state.wave!.lives, 9)
  assert.equal(m.addPlayer({ id: 'p7', name: 'extra', bot: false }), undefined)
})

test('the opening waits for humans, warns of a spawn, and relocates it if the spot becomes occupied', () => {
  const m = game('holdout', 'metro', 1)
  const s = m.state,
    p = s.players[0],
    w = s.wave!
  m.waitForPlayers()
  advance(m, 8)
  assert.equal(s.time, 0)
  m.ready(p.id)
  advance(m, 5.9)
  assert.equal(w.startsAt, 6)
  assert.equal(w.inbound, undefined)
  advance(m, 0.2)
  const first = { ...w.inbound! }
  assert.equal(w.total, 4)
  assert.equal(raid(s).length, 0)
  place(p, first.x, first.z, first.y)
  advance(m, 0.9)
  const second = { ...w.inbound! }
  assert.ok(second.at > first.at)
  assert.equal(raid(s).length, 0)
  assert.ok(Math.hypot(first.x - second.x, first.z - second.z) > 1.5)
  advance(m, 0.74)
  const unit = raid(s)[0]
  assert.equal(unit.raider?.role, 'runner')
  assert.equal(unit.shield, 0)
  assert.ok(unit.cooldown > 0)
  assert.equal(unit.team, 'red')
  assert.ok(unit.bot)
  assert.equal(w.remaining, 4)
})

test('role weapons and maximum health scale independently of the arena inventory', () => {
  const m = game('holdout', 'court')
  const s = m.state,
    pad = s.pads[0],
    p = s.players[1]
  place(p, pad.x, pad.z, pad.y)
  for (const role of Object.keys(raiders) as Role[]) {
    armRaider(p, role, 4)
    const expected = raiders[role].hp + (role === 'warden' ? 480 : 0)
    assert.equal(p.hp, expected)
    assert.equal(p.raider?.health, expected)
    const slot = p.slots[0]
    assert.equal(slot.key, raiders[role].gun)
    slot.ammo = 0
    p.cooldown = 0
    inventory(s, p, { ...idle(), pickup: true, reload: true }, dt)
    inventory(s, p, idle(), 5)
    assert.ok(slot.ammo > 0)
    assert.equal(slot.reserve, -1)
    assert.equal(p.pickupCount, 0)
    assert.equal(pad.remaining, 0)
  }
  for (const n of [1, 3, 6, 9]) {
    assert.ok(raidDamage('easy', n, 35) < raidDamage('medium', n, 35))
    assert.ok(raidDamage('medium', n, 35) < raidDamage('hard', n, 35))
  }
  assert.ok(raidDamage('easy', 9, 35) > raidDamage('easy', 1, 35))
})

test('a paid respawn survives a temporary squad wipe and the next death can end the match', () => {
  const m = game('holdout', 'metro', 1)
  const s = m.state,
    w = s.wave!,
    p = s.players[0]
  advance(m, 7.1)
  w.lives = 1
  eliminate(m, raid(s)[0], p)
  m.tick(dt)
  assert.equal(w.lives, 0)
  assert.equal(s.calls.at(-1)?.key, 'noLives')
  assert.ok(!s.winner && !p.eliminated && p.respawn > 0)
  advance(m, 4)
  assert.ok(p.hp > 0)
  eliminate(m, raid(s)[0], p)
  m.tick(dt)
  assert.equal(s.winner, 'red')
  assert.equal(s.score.red, 2)
  assert.equal(w.lives, 0)
  const time = s.time
  advance(m, 2)
  assert.equal(s.time, time)
})

test('zero-life co-op regroup restores the eliminated defender and the survivor’s loadout', () => {
  const m = game('holdout', 'metro', 2)
  const s = m.state,
    w = s.wave!,
    [p, q] = s.players
  advance(m, 7.1)
  w.lives = 0
  eliminate(m, raid(s)[0], p)
  assert.equal(s.calls.at(-1)?.key, 'lastStand')
  assert.equal(p.eliminated, true)
  q.hp = 37
  eliminate(m, q, raid(s)[0])
  assert.equal(q.hp, 57)
  assert.equal(q.kills, 1)
  q.slots[1] = equip('scout')
  q.slots[1].ammo = 0
  s.pads[0].remaining = 29
  for (let i = 0; i < 1200 && !s.score.blue; i++) {
    for (const enemy of raid(s)) eliminate(m, q, enemy)
    m.tick(dt)
  }
  assert.equal(s.score.blue, 1)
  assert.equal(w.number, 2)
  assert.equal(w.lives, 0)
  assert.equal(w.startsAt - s.time, 8)
  assert.equal(q.hp, 100)
  assert.deepEqual(q.slots[1], equip('scout'))
  assert.equal(s.pads[0].remaining, 0)
  advance(m, 1.7)
  assert.ok(p.hp && !p.eliminated)
  assert.equal(s.winner, '')
})

test('nine waves include a Warden and two checkpoints, and wait for the final live grenade', () => {
  const m = game('holdout', 'metro', 1)
  const s = m.state,
    w = s.wave!,
    p = s.players[0]
  const roster = new Set<Role>(),
    checkpoints: number[] = []
  let total = 0,
    last = 0,
    wardens = 0
  for (let i = 0; i < 60 * 300 && !s.winner; i++) {
    if (w.number !== last && !w.startsAt) {
      last = w.number
      total += w.total
    }
    for (const enemy of raid(s)) {
      const role = enemy.raider!.role
      roster.add(role)
      if (role === 'warden') {
        assert.equal(w.number, modes.holdout.limit)
        wardens++
      }
      if (w.number === 9 && w.remaining === 1) {
        s.grenades.push({
          x: 0,
          y: 5,
          z: 0,
          owner: enemy.id,
          id: 999,
          life: 0.12,
          velocity: { x: 0, y: 0, z: 0 },
        })
      }
      eliminate(m, p, enemy)
      if (role === 'warden') {
        assert.equal(w.wardenDown, true)
        assert.equal(s.calls.at(-1)?.key, 'down')
      }
    }
    const oldLives = w.lives
    m.tick(dt)
    if (w.lives !== oldLives) {
      checkpoints.push(s.score.blue)
      assert.equal(w.lives - oldLives, 3)
      assert.ok(Math.abs(w.startsAt - s.time - 12) < 0.001)
    }
    if (s.grenades.length) assert.ok(!s.winner && s.players.some(q => q.id === s.grenades[0].owner))
    assert.ok(s.players.length <= 9)
    assert.equal(new Set(s.players.map(q => q.id)).size, s.players.length)
  }
  assert.deepEqual(checkpoints, [3, 6])
  assert.equal(wardens, 1)
  assert.equal(roster.size, Object.keys(raiders).length)
  assert.equal(total, 72)
  assert.equal(s.score.blue, modes.holdout.limit)
  assert.equal(s.winner, 'blue')
  assert.equal(w.remaining, 0)
  assert.equal(raid(s).length, 0)
  assert.equal(p.kills, total)
})

test('the spectator can cycle living defenders and keeps the same view across snapshots', () => {
  const m = game('holdout', 'storm', 3)
  const s = m.state,
    [viewer, a, b] = s.players
  advance(m, 7.2)
  assert.ok(raid(s).length)
  assert.equal(spectatorTarget(s, viewer), undefined)
  viewer.hp = 0
  viewer.hurtTime = s.time
  viewer.eliminated = true
  assert.equal(spectatorTarget(s, viewer), undefined)
  s.time++
  assert.equal(spectatorTarget(s, viewer), a)
  assert.equal(spectatorTarget(s, viewer, a.id, true), b)
  assert.equal(spectatorTarget(structuredClone(s), viewer, b.id)?.id, b.id)
  assert.equal(spectatorTarget(s, viewer, b.id, true), a)
  b.hp = 0
  assert.equal(spectatorTarget(s, viewer, b.id), a)
  a.hp = 0
  assert.equal(spectatorTarget(s, viewer), undefined)
  a.hp = 100
  viewer.eliminated = false
  assert.equal(spectatorTarget(s, viewer, a.id), undefined)
})

test('raiders are never offered as seats, counted as fill bots, or swapped on rejoin', () => {
  const rules = { mode: 'holdout', map: 'storm' } as const
  const party = members(1)
  const lobby = { ...rules, members: party, bots: 0 }
  const seats = new HostSeats(lobby)
  const m = new Match(party, rules, seed())
  seats.start(m)
  m.ready(party[0].id)
  advance(m, 9)
  const first = raid(m.state)[0]
  m.handoff(first.id, false, 'intruder')
  assert.ok(first.bot && first.name !== 'intruder')
  for (let i = 1; i < capacity; i++) {
    const offer = seats.join('Friend')
    assert.ok(offer.type === 'offer' && offer.kind === 'spawn')
    const welcome = seats.join('Friend', undefined, offer)
    assert.ok(welcome.type === 'welcome')
    const defender = m.state.players.find(p => p.id === welcome.id)!
    assert.equal(defender.team, 'blue')
    assert.equal(lobby.bots, 0)
    if (i !== 1) continue
    defender.hp = 43
    seats.drop(welcome.id)
    assert.equal(lobby.bots, 1)
    const back = seats.join('Friend', welcome.key)
    assert.ok(back.type === 'offer' && back.kind === 'rejoin')
    assert.equal(seats.join('Friend', welcome.key, back).type, 'welcome')
    assert.ok(!defender.bot && defender.hp === 43)
  }
  assert.equal(seats.join('Seventh').type, 'error')
  assert.equal(lobby.members.length, 6)
  assert.equal(lobby.bots, 0)
  assert.ok(m.state.players.length > capacity && first.bot)
})
