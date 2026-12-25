import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mapIds } from '../src/maps/index.ts'
import { eyeOf, facing, gap, visible } from '../src/physics.ts'
import { hostile, teams } from '../src/rules.ts'
import { Spawns, exposedAt } from '../src/spawns.ts'
import type { Plan, Start } from '../src/maps/plan.ts'
import { advance, game, place, seed } from './common.ts'

test('campers in the home zone do not force team flips, overlaps or exposed spawns when safe choices exist', () => {
  const rng = seed(44)
  for (const map of mapIds)
    for (const mode of ['ctf', 'tdm'] as const)
      for (const side of teams) {
        const g = game(mode, map, 6),
          s = g.state
        const starts = g.plan.spawns.filter(p => p.side === side)
        const me = s.players.find(p => p.team === side)!
        me.hp = 0
        for (const start of starts) {
          // One standing on the start, another aiming into the next exit and one at the flag.
          const enemies = s.players.filter(q => hostile(me, q))
          Object.assign(enemies[0], start)
          Object.assign(enemies[1], starts[(starts.indexOf(start) + 2) % starts.length])
          Object.assign(enemies[2], g.plan.flags[side])
          for (const q of enemies) {
            q.shield = 0
            q.yaw = facing(q, start)
            q.cooldown = 0.1
          }
          const rank = g.spawns.rank(me, s.players, 33)
          assert.ok(rank.length)
          const best = g.spawns.choose(me, s.players, 33, rng)
          assert.equal(best.start.side, side)
          assert.ok(s.players.every(q => q === me || gap(best.start, q) >= 1.55))
          if (rank.some(r => !r.dangerous)) {
            assert.ok(best.nearest >= 5.5)
            assert.equal(best.exposed, 0)
            assert.ok(
              !enemies.some(q => visible(g.plan, eyeOf(q), { ...best.start, y: best.start.y + 1.64 })),
            )
          }
        }
      }
})

test('fresh deaths and repeatedly used positions lose priority, old heat expires', () => {
  const g = game('tdm')
  const me = g.state.players[0]
  const first = g.spawns.rank(me, [me], 4)[0]
  g.spawns.used(first.start, 4)
  g.spawns.death(first.start, 4)
  const now = g.spawns.rank(me, [me], 5)
  assert.notEqual(now[0].start, first.start)
  assert.ok(now.find(s => s.start === first.start)!.score < first.score - 40)
  const later = g.spawns.rank(me, [me], 17)
  assert.equal(later.find(s => s.start === first.start)!.score, first.score)
})

test('a visible shoulder and an opponent pre-aiming an exit reduce spawn safety', () => {
  const g = game('tdm')
  const [me, foe] = g.state.players
  const starts: Start[] = [-1, 1].map(s => ({
    x: -5,
    y: 0,
    z: s * 1.7,
    yaw: s < 0 ? 0 : Math.PI,
    side: 'blue',
  }))
  const plan: Plan = {
    ...g.plan,
    spawns: starts,
    blocks: [{ x: 0, z: 0, w: 1, d: 3, bottom: 0, top: 5, kind: 'wall', surface: 'concrete' }],
  }
  const edge = { x: -5, y: 0, z: 3.32 }
  place(foe, 5, 0)
  assert.ok(!visible(plan, eyeOf(foe), { ...edge, y: 1.62 }))
  assert.ok(exposedAt(plan, eyeOf(foe), edge))
  const spawns = new Spawns(plan)
  for (const side of [-1, 1]) {
    foe.yaw = facing(foe, { x: -5, z: side * 4.5 })
    const [open, watched] = spawns.rank(me, [me, foe], 0)
    assert.equal(watched.exposed, 0)
    assert.equal(open.exposed, 0)
    assert.ok(watched.start.z * side > 0)
    assert.ok(open.score - watched.score > 6)
  }
})

test('the emergency path retries threats, stays on home side and grants extended protection', () => {
  const g = game('ctf')
  const [me, enemy] = g.state.players
  const start = g.plan.spawns.find(p => p.side === 'blue')!
  // Model a worst-case siege by restricting the pool to a camped position.
  g.spawns = new Spawns({ ...g.plan, spawns: [start, ...g.plan.spawns.filter(p => p.side === 'red')] })
  place(enemy, start.x, start.z - 2)
  enemy.yaw = facing(enemy, start)
  Object.assign(me, { hp: 0, deaths: 1, respawn: 0.05 })
  advance(g, 0.8)
  assert.equal(me.hp, 0)
  advance(g, 0.8)
  assert.equal(me.hp, 100)
  assert.ok(me.shield > 2.6)
  assert.equal(gap(start, me), 0)
  assert.equal(me.team, 'blue')
})

test('free for all treats every living opponent as a threat and uses both territories', () => {
  for (const map of mapIds) {
    const g = game('ffa', map, 6)
    const [p, ...others] = g.state.players
    const choices = g.spawns.rank(p, g.state.players, 0)
    const pool = g.spawns.rank(p, [p], 0)
    assert.equal(new Set(pool.map(c => c.start.side)).size, 3)
    assert.equal(choices.length, pool.filter(c => others.every(q => gap(q, c.start) >= 1.55)).length)
    assert.ok(teams.every(t => choices.some(c => c.start.side === t)))
    assert.ok(choices.every(c => c.nearest === Math.min(...others.map(q => gap(q, c.start)))))
    assert.ok(choices.every(c => c.nearest >= 1.55))
  }
})
