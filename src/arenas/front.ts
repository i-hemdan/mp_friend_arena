import type { Point } from '../maps/plan.ts'
import type { Stage } from './stage.ts'

// The outline winds clockwise as viewed from above. Draw each stretch of
// masonry in local space, with the playable side facing positive Z.
export function perimeter(s: Stage, draw: (width: number, index: number, edge: boolean, mid: Point) => void) {
  const { halfX, halfZ, front } = s.plan
  const path = front!.outline
  for (let i = 0; i < path.length; i++) {
    const a = path[i],
      b = path[(i + 1) % path.length],
      dx = b.x - a.x,
      dz = b.z - a.z
    const x = (a.x + b.x) / 2,
      z = (a.z + b.z) / 2
    s.at([x, 0, z], Math.atan2(-dz, dx), () =>
      draw(Math.hypot(dx, dz), i, Math.abs(x) === halfX || Math.abs(z) === halfZ, { x, z }),
    )
  }
}
