import type { Front } from './stronghold.ts'

// All dimensions and sight lines use metres. North is -Z. The game and the
// printable diagrams read the same plans, including underpasses and ramps.
export type Point = { x: number; z: number }
export type Position = Point & { y: number }
export type Rect = Point & { w: number; d: number }
export type Surface = 'concrete' | 'metal' | 'wood' | 'gravel'
export type Team = 'blue' | 'red'
export type Special = 'shotgun' | 'scout' | 'launcher'
export type Direction = 'N' | 'E' | 'S' | 'W'
// Optional set dressing for solids that share a footprint but perform
// different jobs. The plan still owns collision, surface and elevation.
export type Model =
  | 'tank'
  | 'boxcar'
  | 'throughCar'
  | 'strongroom'
  | 'bullion'
  | 'overturned'
  | 'pipes'
  | 'flatcar'
  | 'lumber'
  | 'covered'
  | 'coil'
  | 'crate'
  | 'shed'
  | 'forklift'
  | 'generator'
  | 'bottles'
  | 'switchgear'
  | 'bench'
  | 'transformer'
  | 'outcrop'
  | 'logs'
  | 'station'
  | 'hut'
  | 'barracks'
  | 'workshop'
  | 'radio'
  | 'sandbags'
  | 'cases'
  | 'diesel'
  | 'shelves'
  | 'cabinet'
  | 'trolley'
  | 'counter'
  | 'barrier'
  | 'pump'
  | 'motor'
  | 'sump'
  | 'pier'
  | 'lounger'
  | 'bar'
  | 'island'
  | 'coldstore'
  | 'balustrade'
  | 'portal'
  | 'carriage'
  | 'track'
  | 'kiosk'
  | 'seat'
  | 'altar'
  | 'ruin'
  | 'obelisk'
  | 'hangar'
  | 'airframe'
  | 'freight'
  | 'bulkhead'
  | 'cliff'
  | 'terminal'
  | 'rail'
  | 'arcade'
  | 'planter'
  | 'canal'

// A hit or footstep on a wagon, stacked timber or a sandbag should use the
// same material the player sees. Small attached details inherit their support.
const finish: Partial<Record<Model, Surface>> = {
  bar: 'wood',
  lounger: 'wood',
  island: 'metal',
  coldstore: 'metal',
  carriage: 'metal',
  kiosk: 'metal',
  seat: 'metal',
  balustrade: 'concrete',
  ruin: 'concrete',
  altar: 'concrete',
  canal: 'concrete',
  obelisk: 'concrete',
  hangar: 'metal',
  airframe: 'metal',
  freight: 'metal',
  bulkhead: 'metal',
  rail: 'metal',
  tank: 'metal',
  boxcar: 'metal',
  throughCar: 'metal',
  strongroom: 'metal',
  bullion: 'metal',
  overturned: 'metal',
  flatcar: 'metal',
  pipes: 'metal',
  forklift: 'metal',
  generator: 'metal',
  lumber: 'wood',
  covered: 'wood',
  crate: 'wood',
  coil: 'wood',
  hut: 'wood',
  barracks: 'wood',
  workshop: 'wood',
  logs: 'wood',
  sandbags: 'gravel',
  radio: 'wood',
  shelves: 'wood',
  barrier: 'concrete',
}
export type Block = Rect & {
  bottom: number
  top: number
  surface: Surface
  kind: 'wall' | 'cover' | 'ramp' | 'deck' | 'edge'
  up?: Direction
  model?: Model
  // Keep the map boundary closed for movement. Shots into the view beyond
  // a low wall don't leave impact marks in open air.
  opening?: { sill: number; width: number }
}
export type Start = Position & { side: Team | 'free'; yaw: number; gate?: 0 | 1 }
export type Route = { kind: 'lane' | 'flank' | 'sight'; points: number[][] }
export type Plan = {
  id: string
  holdout?: true
  front?: Front
  name: string
  number: string
  halfX: number
  halfZ: number
  height: number
  light: 'interior' | 'overcast' | 'sunset' | 'night' | 'day' | 'station' | 'atrium' | 'oasis' | 'squall'
  description: string
  tactic: string
  base: Surface
  accent: string
  zones: { north: string; south: string; mid: string; upper?: string; upperAbove?: number }
  blocks: Block[]
  floors: (Rect & { surface: Surface })[]
  spawns: Start[]
  flags: Record<Team, Position>
  pickups: (Position & { weapon: Special })[]
  routes: Route[]
  vantages: Position[]
  flanks: [Position, Position]
}
type Spec = Omit<Plan, 'blocks' | 'floors' | 'spawns' | 'flags' | 'pickups' | 'routes' | 'vantages'>
export const point = (x: number, z: number, y = 0): Position => ({ x, z, y })

export function zoneAt(plan: Plan, p: Position) {
  const { halfX, halfZ, zones } = plan
  if (plan.front) return plan.front.zone(p)
  if (!plan.holdout && Math.abs(p.x) > halfX * 0.56) return p.x < 0 ? 'A|Blue base' : 'B|Red base'
  if (p.y > (zones.upperAbove ?? 1.4) && zones.upper) return '↑|' + zones.upper
  if (p.z < -halfZ * 0.41) return 'N|' + zones.north
  if (p.z > halfZ * 0.41) return 'S|' + zones.south
  return plan.number + '|' + zones.mid
}

export function blueprint(spec: Spec) {
  const { halfX: X, halfZ: Z, height: H } = spec
  const plan: Plan = {
    ...spec,
    blocks: [],
    floors: [],
    spawns: [],
    flags: { blue: point(0, 0), red: point(0, 0) },
    pickups: [],
    routes: [],
    vantages: [],
  }
  function block(
    kind: Block['kind'],
    x: number,
    z: number,
    w: number,
    d: number,
    top: number,
    bottom = 0,
    surface: Surface = 'concrete',
    up?: Direction,
  ) {
    const item: Block = { kind, x, z, w, d, top, bottom, surface, up }
    plan.blocks.push(item)
    return item
  }
  for (const side of [-1, 1]) {
    block('edge', side * (X + 0.5), 0, 1, 2 * Z, H)
    block('edge', 0, side * (Z + 0.5), 2 * X + 2, 1, H)
  }
  return {
    plan,
    overlook: (side: Direction, sill: number, width?: number) => {
      const b = plan.blocks.find(
        o =>
          o.kind === 'edge' &&
          (side === 'N' ? o.z < 0 : side === 'S' ? o.z > 0 : side === 'W' ? o.x < 0 : o.x > 0),
      )!
      b.opening = { sill, width: width ?? Math.max(b.w, b.d) }
    },
    wall: (x: number, z: number, w: number, d: number, h = H, model?: Model) => {
      const surface = model && finish[model]
      block('wall', x, z, w, d, h, 0, surface).model = model
    },
    // An overhead lintel stops shots and jumps, with a passage below.
    lintel: (x: number, z: number, w: number, d: number, bottom: number, top: number, model: Model) => {
      block('wall', x, z, w, d, top, bottom, finish[model]).model = model
    },
    cover: (x: number, z: number, w: number, d: number, h = 1.14, y = 0, model?: Model) => {
      const surface = model && finish[model]
      block('cover', x, z, w, d, y + h, y, surface ?? 'metal').model = model
    },
    deck: (
      x: number,
      z: number,
      w: number,
      d: number,
      y: number,
      surface: Surface = 'metal',
      bridge = false,
    ) => block('deck', x, z, w, d, y, bridge ? y - 0.36 : 0, surface),
    ramp: (
      x: number,
      z: number,
      w: number,
      d: number,
      up: Direction,
      y: number,
      surface: Surface = 'metal',
    ) => block('ramp', x, z, w, d, y, 0, surface, up),
    floor: (x: number, z: number, w: number, d: number, surface: Surface) =>
      plan.floors.push({ x, z, w, d, surface }),
    base: (side: Team, x: number, z: number, y = 0) => {
      plan.flags[side] = point(x, z, y)
    },
    spawn: (side: Team | 'free', x: number, z: number, lookX: number, lookZ: number, y = 0) =>
      plan.spawns.push({ ...point(x, z, y), side, yaw: Math.atan2(x - lookX, z - lookZ) }),
    pickup: (weapon: Special, x: number, z: number, y = 0) =>
      plan.pickups.push({ ...point(x, z, y), weapon }),
    perch: (x: number, z: number, y: number) => plan.vantages.push(point(x, z, y)),
    route: (kind: Route['kind'], ...points: number[][]) => plan.routes.push({ kind, points }),
  }
}
