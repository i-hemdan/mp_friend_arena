import {
  blueprint,
  point,
  type Model,
  type Point,
  type Position,
  type Rect,
  type Start,
  type Surface,
} from './plan.ts'

export type Lane = 0 | 1
type Pair<T> = [T, T]
type XY = [number, number]
type Mark = [number, number, number?]
type Box = [number, number, number, number]

// Both the encounter director and the environment read these from the plan.
// A gate is a group of actual spawn points behind a bend, with two approaches.
export type Gate = {
  name: string
  cue: 'train' | 'stone' | 'lift' | 'boat'
  mouth: Position
  beacon: Position
  routes: Pair<Position[]>
  perch: Position
  siege: Position
}
export type Front = {
  outline: Point[]
  water: Rect[]
  gates: Pair<Gate>
  guard: Pair<Position>
  forward: Position
  zone: (pos: Position) => string
}

// The sketches use metres from the NW corner. Do the conversion only at
// authoring time. All collision, route and mesh coordinates stay in world space.
export function stronghold(
  spec: Omit<Parameters<typeof blueprint>[0], 'flanks' | 'holdout'>,
  shape: XY[],
  elevated: number,
  flanks: Pair<Mark>,
) {
  const { halfX: X, halfZ: Z, id } = spec
  const at = (x: number, z: number, y = 0) => point(x - X, z - Z, y)
  const box = ([x, z, w, d]: Box) => ({ x: x + w / 2 - X, z: z + d / 2 - Z, w, d })
  const b = blueprint({ ...spec, holdout: true, flanks: [at(...flanks[0]), at(...flanks[1])] })
  const plan = b.plan
  const outline = shape.map(p => at(...p))
  const water: Rect[] = []
  const sea = id === 'storm'
  if (sea || id === 'court')
    for (const side of ['N', 'E', 'S', 'W'] as const) b.overlook(side, sea ? 1.15 : 1.34)
  // Decompose the outside of a rectilinear silhouette into non-overlapping
  // slabs. These are real station walls or mesa faces, or open water on the rig.
  const rows = [...new Set(shape.map(p => p[1]))].sort((a, b) => a - b)
  const outside: Box[] = []
  for (let i = 1; i < rows.length; i++) {
    const top = rows[i - 1],
      bottom = rows[i],
      mid = (top + bottom) / 2
    const edges = shape.filter(([, z], j) => z > mid !== shape.at(j - 1)![1] > mid).map(([x]) => x)
    edges.push(0, 2 * X)
    edges.sort((a, b) => a - b)
    for (let j = 1; j < edges.length; j += 2) {
      const x = edges[j - 1],
        w = edges[j] - x
      if (!w) continue
      const last = outside.find(([u, v, l, d]) => u === x && l === w && v + d === top)
      if (last) last[3] += bottom - top
      else outside.push([x, top, w, bottom - top])
    }
  }
  for (const r of outside) {
    const { x, z, w, d } = box(r)
    if (sea) water.push(box(r))
    else b.wall(x, z, w, d, spec.height, id === 'court' ? 'cliff' : 'terminal')
  }
  function wall(r: Box, h: number, model: Model, y = 0) {
    const { x, z, w, d } = box(r)
    if (y) b.lintel(x, z, w, d, y, y + h, model)
    else b.wall(x, z, w, d, h, model)
  }
  function cover(r: Box, h: number, model: Model, y = 0) {
    const { x, z, w, d } = box(r)
    b.cover(x, z, w, d, h, y, model)
  }
  function deck(r: Box, bridge = false, surface: Surface = spec.base) {
    const { x, z, w, d } = box(r)
    b.deck(x, z, w, d, elevated, surface, bridge)
  }
  function ramp(r: Box, up: 'N' | 'S' | 'E' | 'W', surface: Surface = 'metal') {
    const { x, z, w, d } = box(r)
    b.ramp(x, z, w, d, up, elevated, surface)
  }
  function floor(r: Box, surface: Surface) {
    const { x, z, w, d } = box(r)
    b.floor(x, z, w, d, surface)
  }
  function pad(key: 'launcher' | 'scout' | 'shotgun', x: number, z: number, y = 0) {
    b.pickup(key, x - X, z - Z, y)
  }
  function route(kind: 'lane' | 'flank' | 'sight', ...list: Mark[]) {
    b.route(kind, ...list.map(([x, z, y]) => (y === undefined ? [x - X, z - Z] : [x - X, z - Z, y])))
  }
  function starts(side: Start['side'], lane: Lane, look: XY, positions: XY[], y = 0) {
    for (const [x, z] of positions) {
      b.spawn(side, x - X, z - Z, look[0] - X, look[1] - Z, y)
      plan.spawns.at(-1)!.gate = lane
    }
  }
  function gate(
    name: string,
    cue: Gate['cue'],
    mouth: Mark,
    beacon: Mark,
    perch: Mark,
    siege: Mark,
    routeA: Mark[],
    routeB: Mark[],
  ): Gate {
    return {
      name,
      cue,
      mouth: at(...mouth),
      beacon: at(...beacon),
      perch: at(...perch),
      siege: at(...siege),
      routes: [routeA.map(p => at(...p)), routeB.map(p => at(...p))],
    }
  }
  function finish(home: Mark, forward: Mark, guard: Pair<Mark>, gates: Pair<Gate>, zone: Front['zone']) {
    plan.front = {
      outline,
      water,
      gates,
      guard: [at(...guard[0]), at(...guard[1])],
      forward: at(...forward),
      zone,
    }
    plan.flags.blue = at(...home)
    plan.flags.red = gates[0].mouth
    plan.vantages.push(...gates.map(g => g.perch), ...plan.front.guard)
    return plan
  }
  return { at, box, b, wall, cover, deck, ramp, floor, pad, route, starts, gate, finish, water }
}
