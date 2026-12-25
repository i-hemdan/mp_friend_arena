// All dimensions and sight lines use metres. North is -Z. The game and the
// printable diagrams read the same plans, including underpasses and ramps.
export type Point = { x: number; z: number }
export type Position = Point & { y: number }
export type Rect = Point & { w: number; d: number }
export type Surface = 'concrete' | 'metal' | 'wood' | 'gravel'
export type Team = 'blue' | 'red'
export type Special = 'shotgun' | 'scout' | 'launcher'
export type Direction = 'N' | 'E' | 'S' | 'W'
export type Block = Rect & {
  bottom: number
  top: number
  surface: Surface
  kind: 'wall' | 'cover' | 'ramp' | 'deck' | 'edge'
  up?: Direction
}
export type Start = Position & { side: Team | 'free'; yaw: number }
export type Route = { kind: 'lane' | 'flank' | 'sight'; points: number[][] }
export type Plan = {
  id: string
  name: string
  number: string
  halfX: number
  halfZ: number
  height: number
  light: 'interior' | 'overcast' | 'sunset' | 'night' | 'day'
  description: string
  tactic: string
  base: Surface
  accent: string
  zones: { north: string; south: string; mid: string; upper?: string }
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
  if (Math.abs(p.x) > halfX * 0.56) return p.x < 0 ? 'A|Blue base' : 'B|Red base'
  if (p.y > 1.4 && zones.upper) return '↑|' + zones.upper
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
    plan.blocks.push({ kind, x, z, w, d, top, bottom, surface, up })
  }
  for (const side of [-1, 1]) {
    block('edge', side * (X + 0.5), 0, 1, 2 * Z, H)
    block('edge', 0, side * (Z + 0.5), 2 * X + 2, 1, H)
  }
  return {
    plan,
    wall: (x: number, z: number, w: number, d: number, h = H) => block('wall', x, z, w, d, h),
    cover: (x: number, z: number, w: number, d: number, h = 1.14, y = 0) =>
      block('cover', x, z, w, d, y + h, y, 'metal'),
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
