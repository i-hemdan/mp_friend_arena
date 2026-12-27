// Drive full matches with the real movement, combat and squad AI. An
// unusually long wave is usually a trapped raider or an inaccessible ramp.
import { Match } from '../src/game.ts'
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
          g.tick(dt)
          if (wave.number !== finished) {
            waveStart = s.time
            finished = wave.number
          }
          budget = Math.max(budget, s.players.length)
          longest = Math.max(longest, s.time - waveStart)
          if (
            longest > 185 ||
            budget > count + 8 ||
            wave.number > modes.holdout.limit ||
            s.players.some(
              p =>
                !Number.isFinite(p.x + p.z + p.y) ||
                (p.hp && !Number.isFinite(support(g.plan, p, p.y, poses[p.stance].height))),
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
