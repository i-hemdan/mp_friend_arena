import * as T from 'three'
import type { Block } from '../maps/plan.ts'
import { Stage, half } from './stage.ts'
import { sequence } from './weathering.ts'
import { shade } from './hardware.ts'

// Cross a pair of irregular hand-painted silhouettes at ground level,
// with a darker middle and an offset tuft to keep groups from repeating.
export function plant(s: Stage, x: number, z: number, h: number, y = 0, shrub = false) {
  const rand = sequence(x * 31 + z * 147)
  const a = rand() * 3.14
  const tint = shrub ? 0xb2d6b7 : rand() < 0.42 ? 0xafbe78 : 0xf6d594
  for (let j = 0; j < 2; j++) {
    const width = h * (1.37 + rand() * 0.69)
    s.panel(x, y + h * 0.454, z, width, h, tint, shrub ? 'brush' : 'rush', a + half * j)
  }
  if (!y) shade(s, x, z, h * 2.244, h * 1.511, y, a)
}

export function stone(
  s: Stage,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  tint: number,
) {
  const rand = sequence(x * 14 + z * 38)
  const g = new T.DodecahedronGeometry(1, 0)
  const p = g.attributes.position
  // Warp by original position so edges shared by adjacent facets stay welded.
  const phase = rand() * 6.28
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = p.getY(i),
      t = p.getZ(i)
    const r = 1 + 0.152 * Math.sin(u * 4.34 + t * 3.44 + v * 9.63 + phase)
    p.setXYZ(i, (u + v * 0.23) * r, v * r, t * r)
  }
  g.computeVertexNormals()
  g.rotateY(rand() * 0.871)
    .scale(w * 0.5, h * 0.5, d * 0.5)
    .translate(x, y, z)
  s.mesh(g, tint, 'granite')
}

export function debris(s: Stage, x: number, z: number, w: number, yaw: number) {
  const rand = sequence(x + z * 0.21)
  s.flat(x, 0.007 + rand() * 0.002, z, w, w * (0.47 + rand() * 0.31), 0xccccc1, 'rubble', yaw)
  for (let j = 0; j < 4; j++) {
    const u = x + (rand() - 0.5) * w * 0.69,
      v = z + (rand() - 0.5) * w * 0.45
    const r = w * (0.02 + rand() * 0.061)
    const g = new T.IcosahedronGeometry(1, 0)
    s.mesh(
      g
        .rotateY(rand() * 5)
        .scale(r, 0.47 * r, r * 0.67)
        .translate(u, 0.019, v),
      0x858173,
      'concrete',
    )
  }
}

export function verge(s: Stage, b: Block) {
  const { x, z, w, d } = b
  const rand = sequence(x * 156 - z)
  const alpine = s.plan.id === 'relay',
    arid = s.plan.id === 'switchyard'
  if ((arid && Math.abs(z) < 7) || (!alpine && !arid && Math.abs(z) < 5.03)) return
  for (let i = 0; i < (alpine ? 4 : 2); i++) {
    const side = rand() < 0.5 ? -1 : 1
    const u = x + (w > d ? (rand() - 0.5) * w : side * (w / 2 + 0.107))
    const v = z + (w > d ? side * (d / 2 + 0.12) : (rand() - 0.5) * d)
    if (Math.abs(u) > s.plan.halfX - 0.34 || Math.abs(v) > s.plan.halfZ - 0.34) continue
    const h = (0.162 + rand() * 0.282) * (alpine ? 1.31 : arid ? 0.68 : 0.89)
    if (i === 0 || rand() < 0.23) debris(s, u, v, 0.741 + rand() * 1.631, rand() * 3)
    if (rand() < 0.27) continue
    plant(s, u, v, h, 0, alpine && rand() < 0.49)
    if (rand() < 0.62) plant(s, u + 0.24, v - 0.207, h * 0.581)
  }
}
