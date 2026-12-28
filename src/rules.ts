import type { MapId } from './maps/index.ts'
import type { Position, Special, Team, Surface } from './maps/plan.ts'
import type { Body, Stance } from './physics.ts'
import type { Call } from './announcer.ts'
import type { Raider, Wave } from './holdout.ts'

export const capacity = 6
export const modes = {
  ffa: { name: 'Free for all', limit: 10, goal: 'First to 10 kills' },
  tdm: { name: 'Team deathmatch', limit: 25, goal: 'First team to 25 kills' },
  ctf: { name: 'Capture the flag', limit: 3, goal: 'First team to 3 captures' },
  holdout: { name: 'Holdout', limit: 9, goal: 'Survive 9 waves' },
}
export type Mode = keyof typeof modes
export const difficulties = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }
export type Difficulty = keyof typeof difficulties
export const difficultyIds = Object.keys(difficulties) as Difficulty[]
export type Rules = { map: MapId; mode: Mode; difficulty?: Difficulty }
export const defaults: Required<Rules> = { map: 'vault', mode: 'ffa', difficulty: 'medium' }
export function botDifficulty(value: unknown) {
  return difficultyIds.find(key => key === value) ?? defaults.difficulty
}
export const teams: Team[] = ['blue', 'red']
export const opposite = (side: Team): Team => (side === 'blue' ? 'red' : 'blue')
export const teamName = { red: 'Red', blue: 'Blue', free: 'Free' }
export type Member = { id: string; name: string; bot: boolean; preference?: Team }
export type Side = Team | 'free'

export const weapons = {
  rifle: {
    name: 'R30',
    role: 'Assault rifle',
    size: 30,
    reserve: -1,
    interval: 0.105,
    load: 1.56,
    damage: 18,
    critical: 29,
    spread: 0.015,
    zoom: 1.37,
    respawn: 0,
    color: '#ff9a37',
    sound: 'carbine',
  },
  pistol: {
    name: 'K12',
    role: 'Pistol',
    size: 12,
    reserve: -1,
    interval: 0.23,
    load: 1.05,
    damage: 31,
    critical: 53,
    spread: 0.006,
    zoom: 1.5,
    respawn: 0,
    color: '#ffb45f',
    sound: 'sidearm',
  },
  shotgun: {
    name: 'Pump',
    role: 'Pump shotgun',
    size: 6,
    reserve: 12,
    interval: 0.78,
    load: 1.85,
    damage: 17,
    critical: 20,
    spread: 0.125,
    zoom: 1.22,
    respawn: 18,
    color: '#ff8227',
    sound: 'buckshot',
  },
  scout: {
    name: 'Scout',
    role: 'Bolt-action rifle',
    size: 4,
    reserve: 6,
    interval: 1.12,
    load: 2.15,
    damage: 77,
    critical: 160,
    spread: 0.001,
    zoom: 3.25,
    respawn: 27,
    color: '#e4cc86',
    sound: 'longrifle',
  },
  launcher: {
    name: 'GL2',
    role: 'Grenade launcher',
    size: 2,
    reserve: 2,
    interval: 1.05,
    load: 2.4,
    damage: 150,
    critical: 150,
    spread: 0,
    zoom: 1.19,
    respawn: 36,
    color: '#cfbd54',
    sound: 'grenade',
  },
} as const
export type Weapon = keyof typeof weapons
export type Slot = { key: Weapon; ammo: number; reserve: number }
export function equip(key: Weapon): Slot {
  return { key, ammo: weapons[key].size, reserve: weapons[key].reserve }
}
export const weaponOf = (p: Player) => p.slots[p.active]
export const hostile = (a: Player, b: Player) => a.id !== b.id && (a.team === 'free' || a.team !== b.team)
export type Player = Member &
  Body & {
    team: Side
    raider?: Raider
    // No paid respawn. Teammates can bring the player back by clearing the wave.
    eliminated?: boolean
    yaw: number
    pitch: number
    hp: number
    // A human Holdout seat keeps its rechargeable layer during a bot handoff.
    // "shield" below is the unrelated, temporary spawn protection timer.
    overshield?: number
    breakTime?: number
    slots: [Slot, Slot]
    active: 0 | 1
    reload: number
    cooldown: number
    swap: number
    kills: number
    deaths: number
    captures: number
    returns: number
    respawn: number
    shield: number
    shots: number
    hits: number
    killer: string
    moving: boolean
    sprinting: boolean
    feedback: Feedback
    impulse: Position
    wound: 'body' | 'head' | 'blast'
    takeoffTime: number
    landTime: number
    landSpeed: number
    damageYaw: number
    lastWeapon: Weapon
    steps: number
    material: Surface
    stepDistance: number
    stepStance: Stance
    stepSprint: boolean
    pickupCount: number
    scavenged?: { at: number; key: Weapon; rounds: number }
    hitTime: number
    shotTime: number
    spawnTime: number
    hurtTime: number
  }
export type Command = {
  forward: number
  right: number
  lean: number
  yaw: number
  pitch: number
  shoot: boolean
  reload: boolean
  sprint: boolean
  aim: boolean
  stance: Stance
  jump: boolean
  pickup: boolean
  pickupId?: number
  select: -1 | 0 | 1
}
export const idle = (): Command => ({
  forward: 0,
  right: 0,
  lean: 0,
  yaw: 0,
  pitch: 0,
  shoot: false,
  reload: false,
  sprint: false,
  aim: false,
  stance: 'stand',
  jump: false,
  pickup: false,
  select: -1,
})
export type Pad = Position & { weapon: Special; remaining: number }
export type Drop = Position & {
  id: number
  key: Weapon
  rounds: number
  time: number
  yaw: number
  spin: number
  normal?: Position
}
export type Flag = Position & { team: Team; carrier: string; dropped: number }
export type Feedback = 'body' | 'head' | 'kill' | 'protected'
export type Payload = 'smoke' | 'frag'
export type Grenade = Position & {
  id: number
  owner: string
  velocity: Position
  life: number
  payload?: Payload
  settled?: boolean
}
export type Cloud = Position & { time: number; id: number }
export type Impact = {
  at: Position
  normal: Position
  surface: Surface | 'sky' | 'armor' | 'protected' | 'head'
  target?: string
}
export type Shot = {
  id: number
  time: number
  owner: string
  weapon: Weapon
  origin: Position
  impacts: Impact[]
}
export type Blast = Position & { id: number; time: number }
export type State = Required<Rules> & {
  time: number
  calls: Call[]
  wave?: Wave
  waiting: string[]
  players: Player[]
  pads: Pad[]
  drops: Drop[]
  winner: string
  score: Record<Team, number>
  flags: Record<Team, Flag>
  grenades: Grenade[]
  shots: Shot[]
  blasts: Blast[]
  notice: string
  noticeTime: number
}
export const carrying = (s: State, p: Player) =>
  s.mode === 'ctf' && p.team !== 'free' && s.flags[opposite(p.team)].carrier === p.id
export const home = (f: Flag) => !f.carrier && f.dropped === 0

export function uniqueName(requested: string, players: Member[], id?: string) {
  let name = requested
  for (let suffix = 2; players.some(p => p.id !== id && p.name === name); suffix++)
    name = requested.slice(0, 13) + ' #' + suffix
  return name
}

export function roster(humans: Member[], bots: number): Member[] {
  const members = humans.slice()
  for (const [i, name] of ['Viper', 'Rook', 'Atlas', 'Drift', 'Echo'].entries()) {
    if (members.length >= capacity || members.length - humans.length >= bots) break
    // Humans who took over a bot keep its ID into the next lobby.
    const id = 'bot' + i
    if (members.some(p => p.id === id)) continue
    members.push({ id, name: uniqueName(name, members), bot: true })
  }
  return members
}
// Host selections are respected first. Auto players and bots fill the smaller team.
export function assign(members: Member[], mode: Mode): Side[] {
  if (mode === 'ffa') return members.map(() => 'free')
  if (mode === 'holdout') return members.map(() => 'blue')
  const count = { red: 0, blue: 0 }
  const out: Side[] = []
  for (const [i, m] of members.entries())
    if (m.preference && count[m.preference] < capacity / 2) {
      out[i] = m.preference
      count[m.preference]++
    }
  for (let i = 0; i < members.length; i++)
    if (!out[i]) {
      const team = count.blue <= count.red ? 'blue' : 'red'
      out[i] = team
      count[team]++
    }
  return out
}
