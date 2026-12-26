import { test } from 'node:test'
import assert from 'node:assert/strict'
import { callsign, command, heartbeatDeadline, inviteCode, inviteFromHash, inviteLink } from '../src/protocol.ts'
import { idle } from '../src/rules.ts'
import { game, advance, input } from './common.ts'

test('only a map loading heartbeat extends the time until the next packet', () => {
  assert.equal(heartbeatDeadline(1000), 13000)
  assert.equal(heartbeatDeadline(1000, { type: 'ping', loading: true }), 31000)
  assert.equal(heartbeatDeadline(2000, { type: 'ping' }), 14000)
  assert.equal(heartbeatDeadline(2000, { ...idle(), loading: true }), 14000)
  assert.equal(heartbeatDeadline(2000, { type: 'ping', loading: 'true' }), 14000)
})
test('guest controls preserve legal stances, slots and actions while rejecting invalid movement', () => {
  const c = {
    ...idle(),
    stance: 'prone',
    pickup: true,
    jump: true,
    select: 1,
    forward: 1,
    right: 1,
    sprint: true,
    aim: true,
    shoot: true,
    reload: true,
  }
  assert.deepEqual(command(c), c)
  assert.equal(command({ ...c, yaw: NaN }), undefined)
  assert.equal(command({ ...c, pitch: Infinity }), undefined)
  assert.equal(command({ right: 0 }), undefined)
  const clean = command({
    ...idle(),
    stance: 'levitate',
    select: 4,
    pitch: -80,
    right: 9,
    forward: -9,
    shoot: 1,
    pickup: 'true',
    hp: 999,
    team: 'blue',
  })
  assert.deepEqual(clean, { ...idle(), right: 1, forward: -1, pitch: -1.48 })
})
test('room codes are six unambiguous letters or digits and names stay bounded', () => {
  for (let i = 0; i < 24; i++) assert.match(inviteCode(), /^[A-HJ-NP-Z2-9]{6}$/)
  assert.equal(callsign('    '), 'Agent')
  assert.equal(callsign('guest name       '), 'guest name')
  assert.equal(callsign('abc'.repeat(10)).length, 16)
})
test('a shared link keeps the Pages project path and accepts only complete generated codes', () => {
  const page = 'https://i-hemdan.github.io/mp_friend_arena/'
  const shared = inviteLink(page + '?ref=friend#stale', 'ZX52EV')
  assert.equal(shared, page + '#join=ZX52EV')
  assert.equal(inviteFromHash(new URL(shared).hash), 'ZX52EV')
  assert.equal(inviteFromHash('#join=zx52ev'), 'ZX52EV')
  for (const value of [
    '',
    '#join=AJ',
    '#join=AB1IO0',
    '#join=ABCDEF123',
    '#join=ABCDEF&next=https://other.example',
    '#join=%3Cimg%3E',
  ])
    assert.equal(inviteFromHash(value), undefined)
})
test('waiting players do not lose protection or get farmed before taking control', () => {
  const g = game('tdm', 'vault', 4)
  const [p, q, r, b] = g.state.players
  b.bot = true
  g.waitForPlayers()
  assert.deepEqual(g.state.waiting, [p.id, q.id, r.id])
  g.ready(p.id)
  g.ready(p.id)
  g.remove(r.id)
  input(g, p, { shoot: true, forward: 1 })
  const before = structuredClone(g.state)
  advance(g, 10)
  assert.deepEqual(g.state, before)
  g.ready(q.id)
  advance(g, 0.2)
  assert.ok(g.state.time > 0)
  assert.ok(p.shots > 0)
})
