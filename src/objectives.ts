import type { Plan, Team } from './maps/plan.ts'
import { matchPoint } from './announcer.ts'
import { clamp, gap, inside, radius, topAt, visible } from './physics.ts'
import { home, modes, opposite, teams, type Player, type State } from './rules.ts'

export function announce(s: State, message: string) {
  s.notice = message
  s.noticeTime = s.time
}
function reset(s: State, plan: Plan, team: Team) {
  Object.assign(s.flags[team], plan.flags[team], { carrier: '', dropped: 0 })
}
export function dropFlag(s: State, plan: Plan, p: Player) {
  if (s.mode !== 'ctf') return
  for (const f of Object.values(s.flags)) {
    if (f.carrier !== p.id) continue
    f.x = p.x
    f.z = p.z
    f.y = 0
    // At the lip of a fort or bridge the carrier's feet can still be on
    // the deck after their centre has crossed the edge. Keep the socket
    // over the supporting surface instead of in the corner below it.
    for (const b of plan.blocks) {
      if (!inside(p, b, b.kind === 'deck' || b.up ? radius : 0.001)) continue
      const y = topAt(b, p)
      if (y <= f.y || y > p.y + 0.1) continue
      f.x = clamp(p.x, b.x - b.w / 2, b.x + b.w / 2)
      f.z = clamp(p.z, b.z - b.d / 2, b.z + b.d / 2)
      f.y = y
    }
    f.carrier = ''
    f.dropped = 15
    announce(s, p.name + ' dropped the ' + f.team + ' flag')
  }
}
export function flags(s: State, plan: Plan, dt: number) {
  for (const side of teams) {
    const f = s.flags[side]
    if (f.carrier) {
      const p = s.players.find(q => q.id === f.carrier)
      if (!p || !p.hp) {
        reset(s, plan, side)
        continue
      }
      f.x = p.x
      f.y = p.y
      f.z = p.z
    } else {
      if (f.dropped > 0) {
        f.dropped -= dt
        if (f.dropped <= 0) {
          reset(s, plan, side)
          announce(s, side + ' flag returned')
        }
      }
      const near = s.players.filter(
        q => q.hp > 0 && gap(q, f) <= 1.38 && visible(plan, { ...q, y: q.y + 0.43 }, { ...f, y: f.y + 0.43 }),
      )
      const defender = near.find(q => q.team === side)
      if (f.dropped && defender) {
        reset(s, plan, side)
        defender.returns++
        announce(s, defender.name + ' returned the ' + side + ' flag')
        continue
      }
      const taker = near.find(q => q.team === opposite(side))
      if (taker) {
        f.carrier = taker.id
        f.dropped = 0
        taker.shield = 0
        announce(s, taker.name + ' took the ' + side + ' flag')
      }
    }
  }
  // A capture requires a home flag. Resolve returns before checking captures.
  for (const side of teams) {
    const enemy = opposite(side)
    if (!home(s.flags[side]) || !s.flags[enemy].carrier) continue
    const p = s.players.find(q => q.id === s.flags[enemy].carrier)
    if (!p || gap(p, plan.flags[side]) > 1.62) continue
    reset(s, plan, enemy)
    p.captures++
    s.score[side]++
    matchPoint(s, s.score[side])
    announce(s, p.name + ' scored for ' + side)
    if (s.score[side] >= modes.ctf.limit) s.winner = side
  }
}
