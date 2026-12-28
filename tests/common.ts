import { Match } from '../src/game.ts'
import { idle, type Command, type Mode, type Player } from '../src/rules.ts'
import type { MapId } from '../src/maps/index.ts'

export const dt = 1 / 60
export function advance(m: Match, seconds: number) {
  for (let i = 0; i < Math.ceil(seconds / dt); i++) m.tick(dt)
}
export function members(n = 2, bot = false) {
  return Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'Agent ' + i, bot }))
}
export function seed(initial = 145) {
  return () => {
    initial = (Math.imul(initial, 1664525) + 1013904223) >>> 0
    return initial / 4294967296
  }
}
export function game(mode: Mode = 'ffa', map: MapId = 'vault', size = 2) {
  return new Match(members(size), { mode, map }, seed())
}
export function place(p: Player, x: number, z: number, y = 0) {
  Object.assign(p, {
    x,
    y,
    z,
    yaw: 0,
    pitch: 0,
    stance: 'stand',
    shield: 0,
    grounded: true,
    vx: 0,
    vy: 0,
    vz: 0,
    grace: 0,
    jumpQueue: 0,
    lean: 0,
    rise: 0,
    slide: 0,
    slideRest: 0,
    climb: undefined,
  })
}
export function input(m: Match, p: Player, c: Partial<Command> = {}) {
  m.input(p.id, { ...idle(), stance: p.stance, yaw: p.yaw, pitch: p.pitch, ...c })
}
