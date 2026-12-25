import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/game.ts'
import { HostSeats, type Admission, type Offer } from '../src/seats.ts'
import type { Lobby } from '../src/protocol.ts'
import { mapIds, type MapId } from '../src/maps/index.ts'
import { gap } from '../src/physics.ts'
import { capacity, defaults, equip, roster, type Difficulty, type Mode } from '../src/rules.ts'
import { advance, dt, input, seed } from './common.ts'

function welcome(result: Admission) {
  assert.equal(result.type, 'welcome')
  return result
}
function offer(result: Admission, kind: Offer['kind']) {
  assert.equal(result.type, 'offer')
  assert.equal(result.kind, kind)
  return result
}
function room(
  humans = 2,
  bots = 0,
  mode: Mode = 'ctf',
  map: MapId = 'vault',
  difficulty: Difficulty = defaults.difficulty,
) {
  const lobby: Lobby = { members: [{ id: 'host', name: 'Host', bot: false }], bots, mode, map, difficulty }
  const seats = new HostSeats(lobby)
  const guests = Array.from({ length: humans - 1 }, (_, i) => welcome(seats.join('Guest ' + i)))
  const match = new Match(roster(lobby.members, bots), lobby, seed())
  seats.start(match)
  for (const p of match.state.players) match.ready(p.id)
  return { seats, match, lobby, guests, s: match.state }
}

test('fill bots and stand-ins use the round difficulty across joins, drops and rematches', () => {
  const {
    seats,
    lobby,
    s,
    guests: [guest],
  } = room(2, 1, 'tdm', 'relay', 'hard')
  assert.equal(s.difficulty, 'hard')
  assert.equal(offer(seats.join('Late'), 'replace').difficulty, 'hard')
  seats.drop(guest.id)
  assert.ok(s.players.find(p => p.id === guest.id)?.bot)
  const reconnect = offer(seats.join('Guest', guest.key), 'rejoin')
  assert.equal(reconnect.difficulty, 'hard')
  welcome(seats.join('Guest', guest.key, reconnect))
  seats.finish()
  assert.equal(lobby.difficulty, 'hard')
  lobby.difficulty = 'easy'
  const next = new Match(roster(lobby.members, lobby.bots), lobby, seed())
  seats.start(next)
  assert.equal(offer(seats.join('Late'), 'replace').difficulty, 'easy')
  assert.equal(s.difficulty, 'hard')
})

test('a dropped flag carrier keeps their body, weapons, score and grenade when the controls change', () => {
  const {
    seats,
    match,
    s,
    lobby,
    guests: [user],
  } = room()
  const p = s.players[1]
  Object.assign(p, { hp: 38, shield: 0, kills: 6, deaths: 2, captures: 1, reload: 0.8, cooldown: 0.2 })
  p.slots[0] = { ...equip('launcher'), ammo: 1 }
  s.flags.blue.carrier = p.id
  s.score.red = 1
  s.grenades.push({ id: 1, owner: p.id, x: p.x, y: 1.5, z: p.z, velocity: { x: 0, y: 0, z: -5 }, life: 1 })
  input(match, p, { shoot: true, forward: 1, reload: true, select: 1 })
  const before = structuredClone(p)
  seats.drop(p.id, 100)
  assert.deepEqual(p, { ...before, bot: true })
  assert.ok(!match.controls.has(p.id))
  assert.equal(lobby.bots, 1)
  const returning = offer(seats.join('Other', user.key, undefined, 200), 'rejoin')
  assert.equal(p.bot, true)
  const back = welcome(seats.join('Other', user.key, returning, 300))
  assert.equal(back.id, user.id)
  assert.equal(s.players[1], p)
  assert.deepEqual(p, before)
  assert.equal(s.flags.blue.carrier, user.id)
  assert.equal(s.grenades[0].owner, user.id)
  assert.equal(s.score.red, 1)
  assert.equal(lobby.bots, 0)
  assert.equal(lobby.members.length, 2)
  assert.ok(!JSON.stringify([s, lobby, returning]).includes(user.key))
  p.reload = p.cooldown = 0
  match.tick(dt)
  assert.equal(p.shots, 0)
  assert.equal(p.active, 0)
})

test('a guest leaving during ready-up releases the wait and the bot moves in a 1v1', () => {
  const {
    seats,
    match,
    s,
    guests: [guest],
  } = room()
  match.waitForPlayers()
  match.ready('host')
  advance(match, 0.5)
  assert.equal(s.time, 0)
  const p = s.players[1],
    start = { ...p }
  seats.drop(guest.id)
  assert.deepEqual(s.waiting, [])
  advance(match, 1.5)
  assert.ok(s.time > 1)
  assert.ok(gap(p, start) > 1)
  assert.equal(p.bot, true)
  const before = structuredClone(p)
  const go = offer(seats.join('Guest', guest.key), 'rejoin')
  welcome(seats.join('Guest', guest.key, go))
  assert.deepEqual(p, { ...before, bot: false })
  advance(match, 0.4)
  assert.equal(p.moving, false)
  assert.deepEqual(s.waiting, [])
})

test('60 seconds are exclusive even for an identical name, then another guest can take over', () => {
  const {
    seats,
    s,
    guests: [guest],
  } = room(6)
  seats.drop(guest.id, 1000)
  seats.drop(guest.id, 1500)
  for (const key of [undefined, guest.id, 'bad']) {
    const result = seats.join('Guest 0', key, undefined, 60999)
    assert.equal(result.type, 'error')
    assert.match(result.message, /reserved/)
    assert.equal(result.wait, 1)
  }
  const owner = offer(seats.join('Guest 0', guest.key, undefined, 60999), 'rejoin')
  const next = offer(seats.join('New', undefined, undefined, 61000), 'replace')
  const taken = welcome(seats.join('New', undefined, next, 61000))
  assert.equal(taken.id, guest.id)
  assert.notEqual(taken.key, guest.key)
  assert.equal(seats.join('Guest 0', guest.key, owner, 61001).type, 'error')
  assert.equal(s.players[1].name, 'New')
  assert.equal(s.players.length, capacity)
  assert.ok(s.players.every(p => !p.bot))
})

test('the owner can return after a minute if unclaimed, even when dead', () => {
  const {
    seats,
    s,
    guests: [guest],
  } = room(6)
  const p = s.players[1]
  Object.assign(p, { hp: 0, shield: 0, deaths: 3, respawn: 1.22 })
  seats.drop(p.id, 2)
  const go = offer(seats.join('Return', guest.key, undefined, 90000), 'rejoin')
  const back = welcome(seats.join('Return', guest.key, go, 90001))
  assert.equal(back.id, guest.id)
  assert.equal(p.hp, 0)
  assert.equal(p.respawn, 1.22)
  assert.equal(p.shield, 0)
  assert.equal(p.deaths, 3)
})

test('fill bots go first and the original guest can still reclaim the stand-in', () => {
  const {
    seats,
    guests: [guest],
    s,
  } = room(2, 2, 'tdm')
  seats.drop(guest.id, 1)
  const go = offer(seats.join('Buddy', undefined, undefined, 70000), 'replace')
  const bot = s.players[3]
  bot.kills = 9
  const buddy = welcome(seats.join('Buddy', undefined, go, 70001))
  assert.equal(buddy.id, bot.id)
  assert.equal(bot.team, 'red')
  assert.equal(bot.kills, 9)
  assert.ok(!bot.bot)
  assert.equal(s.players.length, 4)
  const back = offer(seats.join('Guest 0', guest.key, undefined, 70002), 'rejoin')
  assert.equal(welcome(seats.join('Guest 0', guest.key, back, 70003)).id, guest.id)
})

test('when all bots are reserved a newcomer gets a safe spawn, never a reserved slot', () => {
  for (const map of mapIds)
    for (const mode of ['tdm', 'ctf', 'ffa'] as const) {
      const {
        seats,
        match,
        s,
        guests: [guest],
      } = room(3, 0, mode, map)
      advance(match, 4)
      seats.drop(guest.id, 100)
      const before = structuredClone(s)
      const go = offer(seats.join('Late', undefined, undefined, 200), 'spawn')
      assert.deepEqual(s, before)
      const late = welcome(seats.join('Late', undefined, go, 250))
      const p = s.players[3]
      assert.equal(p.id, late.id)
      assert.notEqual(p.id, guest.id)
      assert.equal(p.team, mode === 'ffa' ? 'free' : 'red')
      assert.ok(
        match.plan.spawns.some(start => gap(start, p) === 0 && (mode === 'ffa' || p.team === start.side)),
      )
      assert.ok(s.players.every(q => q === p || gap(q, p) >= 1.55))
      assert.ok(p.shield > 0)
      assert.equal(p.spawnTime, s.time)
      assert.deepEqual(s.players.slice(0, 3), before.players)
      assert.deepEqual(s.waiting, [])
      advance(match, 0.2)
      assert.ok(s.time > before.time)
      const rejoin = offer(seats.join('Guest', guest.key, undefined, 300), 'rejoin')
      assert.equal(welcome(seats.join('Guest', guest.key, rejoin, 310)).id, guest.id)
    }
})

test('competing offers cannot overfill the lobby, steal a taken bot, or bypass a changed offer', () => {
  for (const count of [4, 5]) {
    const { seats, s, lobby } = room(count, 1)
    const a = offer(seats.join('Friend'), 'replace')
    const b = offer(seats.join('Friend'), 'replace')
    const first = welcome(seats.join('Friend', undefined, a))
    const second = seats.join('Friend', undefined, b)
    if (count === 5) {
      assert.equal(second.type, 'error')
      assert.match(second.message, /full/)
    } else {
      const next = offer(second, 'spawn')
      const other = welcome(seats.join('Friend', undefined, next))
      assert.notEqual(other.id, first.id)
      assert.equal(s.players.at(-1)?.name, 'Friend #2')
    }
    assert.equal(s.players.length, capacity)
    assert.equal(lobby.members.length, capacity)
    assert.equal(new Set(s.players.map(p => p.id)).size, capacity)
    assert.equal(lobby.bots, 0)
  }
})

test('refresh with a still-open connection keeps one player and clears stale input', () => {
  const {
    seats,
    s,
    lobby,
    match,
    guests: [guest],
  } = room(6)
  input(match, s.players[1], { shoot: true, forward: 1 })
  const go = offer(seats.join('Refresh', guest.key), 'rejoin')
  assert.ok(match.controls.has(guest.id))
  assert.equal(welcome(seats.join('Refresh', guest.key, go)).id, guest.id)
  assert.equal(lobby.members.length, 6)
  assert.equal(s.players.length, 6)
  assert.ok(!match.controls.has(guest.id))
  advance(match, 0.2)
  assert.equal(s.players[1].shots, 0)
})

test('round changes invalidate offers, preserve the results and keep rematch IDs unique', () => {
  const {
    seats,
    s,
    lobby,
    guests: [guest],
  } = room(2, 4, 'ffa')
  const go = offer(seats.join('Rook'), 'replace')
  const newPlayer = welcome(seats.join('Rook', undefined, go))
  assert.equal(newPlayer.id, 'bot0')
  const old = offer(seats.join('Late'), 'replace')
  s.winner = 'host'
  const result = structuredClone(s)
  seats.drop(guest.id)
  assert.equal(seats.join('Late', undefined, old).type, 'error')
  assert.deepEqual(s, result)
  seats.finish()
  lobby.bots = 4
  const members = roster(lobby.members, lobby.bots)
  assert.equal(members.length, 6)
  assert.equal(new Set(members.map(m => m.id)).size, 6)
  assert.equal(new Set(members.map(m => m.name)).size, 6)
  const match = new Match(members, { mode: 'tdm', map: 'turbine' }, seed())
  seats.start(match)
  const next = offer(seats.join('Late', undefined, old), 'replace')
  assert.equal(next.map, 'turbine')
  assert.equal(next.mode, 'tdm')
  assert.notEqual(next.round, old.round)
  assert.deepEqual(match.state.waiting, ['host', newPlayer.id])
  seats.drop(newPlayer.id)
  assert.deepEqual(match.state.waiting, ['host'])
  const back = offer(seats.join('Rook', newPlayer.key), 'rejoin')
  assert.equal(welcome(seats.join('Rook', newPlayer.key, back)).id, newPlayer.id)
})

test('leaving the lobby releases the seat, while a live-round reservation ends at the rematch', () => {
  const {
    seats,
    lobby,
    guests: [guest],
  } = room(2)
  seats.drop(guest.id)
  seats.finish()
  assert.equal(lobby.members.length, 1)
  const next = welcome(seats.join('Guest 0', guest.key))
  assert.notEqual(next.id, guest.id)
  assert.notEqual(next.key, guest.key)
  const reload = welcome(seats.join('Guest 0', next.key))
  assert.equal(reload.id, next.id)
  assert.equal(lobby.members.length, 2)
  seats.drop(next.id)
  assert.equal(lobby.members.length, 1)
  for (let i = 1; i < capacity; i++) welcome(seats.join('Host'))
  assert.equal(seats.join('Extra').type, 'error')
  assert.equal(new Set(lobby.members.map(m => m.name)).size, capacity)
})
