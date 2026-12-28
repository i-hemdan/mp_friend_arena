// Deterministic bot scrimmages. No browser, network, audio or desktop input.
import { setPriority, constants } from 'node:os'
import { writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { exposedAt } from '../src/spawns.ts'
import { Match } from '../src/game.ts'
import { mapIds } from '../src/maps/index.ts'
import {
  defaults,
  difficultyIds,
  hostile,
  modes,
  type Difficulty,
  type Mode,
  type Member,
} from '../src/rules.ts'
import { distance, eyeOf, gap, inside, poses, support } from '../src/physics.ts'

try {
  setPriority(0, constants.priority.PRIORITY_BELOW_NORMAL)
} catch {
  /* optional scheduling hint */
}
const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { difficulty: { type: 'string', default: defaults.difficulty } },
})
const difficulty = difficultyIds.find(level => level === values.difficulty)
if (!difficulty) throw Error('Choose --difficulty easy, medium or hard.')
const reps = Number(positionals[0] || 1),
  seconds = Number(positionals[1] || 600),
  size = Number(positionals[2] || 6)
if (![reps, seconds, size].every(n => Number.isInteger(n) && n > 0) || size < 2 || size > 6)
  throw Error('Use positive integer trials and seconds with a room size from 2 to 6.')
const members: Member[] = Array.from({ length: size }, (_, i) => ({
  id: 'b' + i,
  name: 'Bot ' + i,
  bot: true,
}))
type Stats =
  | 'respawns'
  | 'offside'
  | 'early'
  | 'nearby'
  | 'camped'
  | 'unanswered'
  | 'exposed'
  | 'pressured'
  | 'close'
  | 'stuck'
  | 'pickups'
type Summary = Record<Stats, number> & {
  size: number
  difficulty: Difficulty
  map: string
  mode: Mode
  seed: number
  winner: string
  time: number
  nearest: number
  score: { red: number; blue: number }
}
const results: Summary[] = []
for (const mode of ['ffa', 'tdm', 'ctf'] as const)
  for (const map of mapIds) {
    for (let i = 0; i < reps; i++) {
      const initial =
        392 + size * 100000 + i * 1000 + Object.keys(modes).indexOf(mode) * 10 + mapIds.indexOf(map)
      let seed = initial
      function rng() {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        return seed / 4294967296
      }
      const g = new Match(members, { map, mode, difficulty }, rng)
      const s = g.state
      let early = 0,
        offside = 0,
        stuck = 0,
        exposed = 0,
        respawns = 0,
        camped = 0,
        unanswered = 0,
        pressured = 0,
        close = 0,
        nearby = 0
      let nearest = Infinity
      const old = s.players.map(p => ({
        death: p.deaths,
        spawn: p.spawnTime,
        steps: p.steps,
        shots: p.shots,
        openingShots: p.shots,
        t: 0,
        x: p.x,
        z: p.z,
        startX: p.x,
        startZ: p.z,
        walked: 0,
      }))
      for (let frame = 0; frame < seconds * 60 && !s.winner; frame++) {
        g.tick(1 / 60)
        for (const [j, p] of s.players.entries()) {
          const prev = old[j]
          if (
            !Number.isFinite(p.x + p.y + p.z) ||
            !inside(p, { x: 0, z: 0, w: g.plan.halfX * 2, d: g.plan.halfZ * 2 }) ||
            !Number.isFinite(support(g.plan, p, p.y, poses[p.stance].height + (p.rise ?? 0)))
          )
            throw new Error(JSON.stringify({ map, mode, p }))
          if (p.spawnTime !== prev.spawn) {
            respawns++
            if (!g.plan.spawns.some(pt => (p.team === 'free' || p.team === pt.side) && gap(pt, p) < 1e-4))
              offside++
            if (p.shield > 2) pressured++
            const foes = s.players.filter(q => q.hp > 0 && hostile(p, q))
            if (foes.some(q => exposedAt(g.plan, eyeOf(q), p))) exposed++
            const min = Math.min(...foes.map(q => gap(q, p)))
            if (min < 5.5) close++
            nearest = Math.min(nearest, min)
            prev.spawn = p.spawnTime
            prev.startX = p.x
            prev.startZ = p.z
            prev.walked = 0
            prev.openingShots = p.shots
          } else prev.walked += distance(p, prev)
          prev.x = p.x
          prev.z = p.z
          if (p.deaths !== prev.death) {
            if (p.spawnTime > 0 && s.time - p.spawnTime < 3) {
              early++
              if (Math.hypot(prev.startX - p.x, prev.startZ - p.z) < 4) nearby++
              if (prev.walked < 4) {
                camped++
                if (p.shots === prev.openingShots) unanswered++
              }
            }
            prev.death = p.deaths
          }
          if (!p.hp || prev.steps !== p.steps || prev.shots !== p.shots) {
            prev.steps = p.steps
            prev.shots = p.shots
            prev.t = s.time
          }
          if (s.time - prev.t > 6) {
            stuck++
            prev.t = s.time
          }
        }
      }
      const pickups = s.players.reduce((n, p) => n + p.pickupCount, 0)
      results.push({
        size,
        difficulty,
        mode,
        map,
        seed: initial,
        winner: s.winner,
        time: Math.round(s.time),
        respawns,
        offside,
        early,
        camped,
        unanswered,
        nearby,
        exposed,
        pressured,
        close,
        nearest,
        stuck,
        pickups,
        score: s.score,
      })
    }
  }
console.table(
  results.map(
    ({ size, mode, map, winner, time, respawns, offside, early, camped, exposed, stuck, pickups }) => ({
      size,
      mode,
      map,
      winner: winner || 'TIME',
      time,
      respawns,
      offside,
      early,
      camped,
      exposed,
      stuck,
      pickups,
    }),
  ),
)
const sum = (field: Stats) => results.reduce((n, r) => n + r[field], 0)
console.log(
  JSON.stringify({
    size,
    difficulty,
    trials: results.length,
    finished: results.filter(r => r.winner).length,
    respawns: sum('respawns'),
    offside: sum('offside'),
    early: sum('early'),
    nearby: sum('nearby'),
    camped: sum('camped'),
    unanswered: sum('unanswered'),
    exposed: sum('exposed'),
    pressured: sum('pressured'),
    close: sum('close'),
    nearest: Math.min(...results.map(r => r.nearest)),
    stuck: sum('stuck'),
    pickups: sum('pickups'),
  }),
)
if (positionals[3]) writeFileSync(positionals[3], JSON.stringify(results, null, 2) + '\n')
