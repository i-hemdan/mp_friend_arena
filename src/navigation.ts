import type { Plan, Position } from './maps/plan.ts'
import { canWalk, distance, gap, inside, support, topAt } from './physics.ts'

// Maps use a 1 m lattice. Columns may contain two independent nodes, above
// and beneath a deck. Edges are built using the same clearance as the players.
type Node = Position & { index: number; neighbors: number[] }
export class Navigation {
  plan: Plan
  nodes: Node[] = []
  private columns: Node[][] = []
  private halfX: number
  private halfZ: number
  private queue: Int32Array
  private previous: Int32Array

  constructor(plan: Plan) {
    this.plan = plan
    // An odd number of metres puts the perimeter halfway between cells.
    // Keep world zero on the grid so lookup and construction agree.
    this.halfX = Math.floor(plan.halfX)
    this.halfZ = Math.floor(plan.halfZ)
    for (let z = -this.halfZ; z <= this.halfZ; z++)
      for (let x = -this.halfX; x <= this.halfX; x++) {
        const col: Node[] = []
        const add = (sample: number) => {
          // At the lip of a ramp the player's feet may still touch the
          // higher deck. Use the actual support height on both sides.
          const y = support(plan, { x, z }, sample)
          if (!Number.isFinite(y) || col.some(n => n.y === y)) return
          col.push({ x, z, y, index: this.nodes.length, neighbors: [] })
          this.nodes.push(col[col.length - 1])
        }
        this.columns.push(col)
        add(0)
        for (const b of plan.blocks)
          if ((b.kind === 'deck' || b.up) && inside({ x, z }, b, 0.001)) add(topAt(b, { x, z }))
      }
    for (const n of this.nodes) {
      for (const [dx, dz] of [
        [1, 0],
        [0, 1],
        [1, 1],
        [-1, 1],
      ]) {
        const col = this.column(n.x + dx, n.z + dz)
        if (!col) continue
        for (const o of col)
          if (Math.abs(o.y - n.y) < 0.65 && canWalk(plan, n, o) && canWalk(plan, o, n)) {
            n.neighbors.push(o.index)
            o.neighbors.push(n.index)
          }
      }
    }
    this.queue = new Int32Array(this.nodes.length)
    this.previous = new Int32Array(this.nodes.length)
  }
  private column(x: number, z: number) {
    if (Math.abs(x) > this.halfX || Math.abs(z) > this.halfZ) return
    return this.columns[(z + this.halfZ) * (2 * this.halfX + 1) + x + this.halfX]
  }
  nearest(p: Position) {
    let best: Node | undefined,
      low = Infinity
    for (let ring = 0; ring <= 3; ring++) {
      for (let i = -ring; i <= ring; i++)
        for (let j = -ring; j <= ring; j++) {
          if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue
          const col = this.column(Math.round(p.x) + i, Math.round(p.z) + j)
          if (!col) continue
          for (const n of col) {
            const cost = distance(n, p) + Math.abs(p.y - n.y) * 2.2
            if (n.neighbors.length && cost < low && (!best || low > 1.7 || canWalk(this.plan, p, n))) {
              low = cost
              best = n
            }
          }
        }
      if (best && low <= ring + 0.5) return best
    }
    return best ?? this.nodes[0]
  }

  // A backwards BFS leaves a chain of next hops to the goal.
  path(start: Position, end: Position) {
    const a = this.nearest(start),
      b = this.nearest(end)
    const prev = this.previous
    prev.fill(-1)
    let count = 1
    this.queue[0] = b.index
    prev[b.index] = b.index
    for (let i = 0; i < count && prev[a.index] < 0; i++) {
      const n = this.nodes[this.queue[i]]
      for (const j of n.neighbors) {
        if (prev[j] !== -1) continue
        prev[j] = n.index
        this.queue[count++] = j
      }
    }
    if (prev[a.index] < 0) return []
    const path: Node[] = []
    for (let n = a; n !== b; n = this.nodes[prev[n.index]]) path.push(n)
    path.push(b)
    return path
  }
  waypoint(start: Position, end: Position): Position {
    if (canWalk(this.plan, start, end)) return end
    const path = this.path(start, end)
    let target: Position = path[0] ?? end
    for (let i = 1; i < path.length; i++) {
      if (!canWalk(this.plan, start, path[i])) break
      target = path[i]
      if (gap(start, target) > 8) break
    }
    return target
  }
}
const cache = new WeakMap<Plan, Navigation>()
export function navigation(plan: Plan) {
  let nav = cache.get(plan)
  if (!nav) {
    nav = new Navigation(plan)
    cache.set(plan, nav)
  }
  return nav
}
