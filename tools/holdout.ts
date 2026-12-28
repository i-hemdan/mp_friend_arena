// Drive full matches with the real movement, combat and squad AI. An
// unusually long wave is usually a trapped raider or an inaccessible ramp.
import { Match } from '../src/game.ts'
import { raidSlots, waveBudget } from '../src/holdout.ts'
import { ridePosition } from '../src/insertions.ts'
import { holdoutIds } from '../src/maps/index.ts'
import { difficultyIds, modes } from '../src/rules.ts'
import { poses, support } from '../src/physics.ts'
import { members, seed } from '../tests/common.ts'
import { setPriority, constants } from 'node:os'

try {
  setPriority(0, constants.priority.PRIORITY_BELOW_NORMAL)
} catch {
  /* optional */
}
const reps = Number(process.argv[2] || 1)
if (!Number.isInteger(reps) || reps <= 0) throw Error('Use a positive integer number of trials.')
const dt = 1 / 60
for (const difficulty of difficultyIds)
  for (const count of [1, 3, 6]) {
    for (const map of holdoutIds) {
      for (let i = 0; i < reps; i++) {
        const g = new Match(
          members(count, true),
          { mode: 'holdout', map, difficulty },
          seed(233 + i * 100 + count),
        )
        const s = g.state,
          wave = s.wave!
        let budget = 0,
          waveStart = 0,
          finished = 0,
          longest = 0
        while (!s.winner) {
          const previous = wave.inbound,
            vehicle = wave.transport
          g.tick(dt)
          // Dead slots linger during the fall animation. Budget live
          // enemies independently, with the Warden using two places.
          let active = 0
          for (const p of s.players) {
            if (p.overshield !== undefined) throw Error('An AI-only seat acquired an overshield')
            if (!p.hp || !p.raider) continue
            active += p.raider.rank === 'warden' ? 2 : 1
            const ride = p.raider.ride
            if (ride) {
              if (
                !vehicle ||
                vehicle.open > ride.start ||
                vehicle.kind !== ride.kind ||
                !vehicle.points.includes(ride.to) ||
                ride.end < s.time
              )
                throw Error('Unannounced transport on ' + map)
              const at = ridePosition(ride, s.time)
              if (at.x !== p.x || at.z !== p.z || at.y !== p.y) throw Error('Off the insertion route')
              continue
            }
            if (
              p.spawnTime === s.time &&
              (!previous ||
                previous.at > s.time ||
                previous.x !== p.x ||
                previous.z !== p.z ||
                previous.gate !== p.raider.lane)
            )
              throw Error('Unannounced arrival on ' + map + ' wave ' + wave.number)
          }
          if (wave.number !== finished) {
            waveStart = s.time
            finished = wave.number
          }
          budget = Math.max(budget, s.players.length)
          longest = Math.max(longest, s.time - waveStart)
          if (
            longest > 185 ||
            budget > count + raidSlots ||
            active > waveBudget(wave.number, count) ||
            wave.number > modes.holdout.limit ||
            s.players.some(
              p =>
                !Number.isFinite(p.x + p.z + p.y) ||
                (p.hp &&
                  !p.raider?.ride &&
                  !Number.isFinite(support(g.plan, p, p.y, poses[p.stance].height))),
            )
          )
            throw Error(
              JSON.stringify({
                map,
                difficulty,
                count,
                i,
                wave,
                longest,
                budget,
                active,
                players: s.players.map(p => [p.id, p.name, p.x, p.z, p.y, p.stance, p.hp]),
              }),
            )
        }
        console.log(
          [
            map,
            difficulty,
            count,
            i,
            s.score.blue,
            s.score.red,
            Math.floor(s.time),
            Math.ceil(longest),
            budget,
          ].join(' '),
        )
      }
    }
  }
