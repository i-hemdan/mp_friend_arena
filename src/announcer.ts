import type { Plan } from './maps/plan.ts'
import { gap } from './physics.ts'
import { carrying, home, modes, type Player, type State } from './rules.ts'

export const voiceKeys = [
  'ffa',
  'tdm',
  'ctf',
  'double',
  'triple',
  'spree',
  'shutdown',
  'revenge',
  'denied',
  'lastKill',
  'lastCapture',
  'victory',
  'defeat',
  'settled',
  'personal',
  'streak',
  'close',
  'five',
  'welcome',
  'quiet',
  'holdout',
  'one',
  'two',
  'three',
  'four',
  'fiveWave',
  'six',
  'seven',
  'eight',
  'final',
  'cleared',
  'secured',
  'noLives',
  'lastStand',
  'heavy',
  'warden',
  'down',
  'reinforce',
  'standing',
  'wiped',
  'complete',
  'breathe',
] as const
export type Line = (typeof voiceKeys)[number]
export type Call = { id: number; time: number; key: Line; priority: number; to?: string; follow?: Line }

// Keep a short journal in snapshots. Unreliable delivery may skip a frame or
// repeat a frame, so clients consume the serial once, never infer events from HP.
export function call(s: State, key: Line, priority = 3, to?: string, follow?: Line) {
  const id = (s.calls.at(-1)?.id ?? 0) + 1
  s.calls.push({ id, time: s.time, key, priority, to, follow })
  if (s.calls.length > 10) s.calls.shift()
}

type Run = { sinceSpawn: number; burst: number; last: number; nemesis?: string }
export class Announcer {
  private runs = new Map<string, Run>()
  private asides = 0
  private run(p: Player) {
    let run = this.runs.get(p.id)
    if (!run) {
      run = { sinceSpawn: 0, burst: 0, last: -10 }
      this.runs.set(p.id, run)
    }
    return run
  }
  // Check the last few metres while the victim still has the flag.
  kill(s: State, plan: Plan, killer: Player, victim: Player) {
    const ended = this.run(victim)
    const shutdown = ended.sinceSpawn >= 5
    this.runs.delete(victim.id)
    if (killer === victim) return
    if (!s.wave) this.run(victim).nemesis = killer.id
    if (killer.raider || !killer.hp) return
    const run = this.run(killer)
    run.burst = s.time - run.last <= 3.5 ? run.burst + 1 : 1
    run.last = s.time
    run.sinceSpawn++
    const revenge = run.nemesis === victim.id
    if (revenge) run.nemesis = undefined
    const denied =
      carrying(s, victim) &&
      victim.team !== 'free' &&
      home(s.flags[victim.team]) &&
      gap(victim, plan.flags[victim.team]) <= 5
    const to = killer.id
    // A single line per kill. A critical stop or a new streak wins over
    // incidental multikills. Never advance the simulation's random stream.
    if (denied) call(s, 'denied', 5, to, ++this.asides % 3 === 0 ? 'close' : undefined)
    else if (shutdown) call(s, 'shutdown', 3, to, ++this.asides % 3 === 0 ? 'streak' : undefined)
    else if (run.sinceSpawn === 5) call(s, 'spree', 3, to, ++this.asides % 3 === 0 ? 'five' : undefined)
    else if (run.burst === 3) call(s, 'triple', 3, to)
    else if (run.burst === 2) call(s, 'double', 2, to)
    else if (revenge)
      call(
        s,
        'revenge',
        2,
        to,
        ++this.asides % 3 === 0 ? (this.asides % 2 ? 'personal' : 'settled') : undefined,
      )
  }
}

export function resultLine(s: State, me: Player): Line {
  if (s.wave) return s.winner === 'blue' ? 'complete' : 'wiped'
  return (s.mode === 'ffa' ? me.id : me.team) === s.winner ? 'victory' : 'defeat'
}

export function matchPoint(s: State, newScore: number) {
  if (newScore === modes[s.mode].limit - 1) call(s, s.mode === 'ctf' ? 'lastCapture' : 'lastKill', 4)
}

// At most one pending call. The next wave supersedes old medals, and a
// reconnect never plays back the last several seconds of somebody else's game.
export class Commentary {
  private latest = 0
  private pending?: Call
  private finished = false
  poll(s: State, me: Player, enabled: boolean) {
    if (this.finished || s.waiting.length) return
    if (s.winner) {
      this.finished = true
      this.pending = undefined
      if (enabled) return { key: resultLine(s, me), priority: 9, time: s.time, id: -1 }
      return
    }
    for (const c of s.calls) {
      if (c.id <= this.latest) continue
      this.latest = c.id
      if ((c.to && c.to !== me.id) || s.time - c.time > 1.35) continue
      if (!this.pending || this.pending.priority <= c.priority || s.time - this.pending.time > 1.7)
        this.pending = c
    }
    if (!enabled || (this.pending && s.time - this.pending.time > 1.7)) this.pending = undefined
    return this.pending
  }
  consume() {
    this.pending = undefined
  }
}
