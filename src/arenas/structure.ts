import * as T from 'three'
import { shaftHalf } from '../maps/turbine.ts'
import type { Plan, Block } from '../maps/plan.ts'
import { clamp, indoors, materialAt, topAt } from '../physics.ts'
import { Stage, sides, half } from './stage.ts'
import type { Finish } from './materials.ts'

export const steel = 0x525866,
  dark = 0x292c33,
  gold = 0xffbd43,
  brass = 0xd79a49,
  orange = 0xff571b
export const team = (sign: number) => (sign < 0 ? 0x2589dc : 0xf74b33)
export function floors(s: Stage) {
  const p = s.plan
  // Only indoor floors need the extra samples for lamp occlusion.
  const density = indoors(p) ? 3 : 2.3
  const cuts = (axis: 'x' | 'z', bound: number) => {
    const list = new Set([-bound, bound])
    for (const f of p.floors)
      for (const k of sides) list.add(clamp(f[axis] + (k * (axis === 'x' ? f.w : f.d)) / 2, -bound, bound))
    return [...list].sort((a, b) => a - b)
  }
  const xs = cuts('x', p.halfX),
    zs = cuts('z', p.halfZ)
  for (let i = 1; i < xs.length; i++)
    for (let j = 1; j < zs.length; j++) {
      const w = xs[i] - xs[i - 1],
        d = zs[j] - zs[j - 1],
        x = xs[i] - w / 2,
        z = zs[j] - d / 2
      if (p.id === 'turbine' && Math.abs(x) < shaftHalf && Math.abs(z) < shaftHalf) continue
      const surface = materialAt(p, { x, z, y: 0 })
      const key: Finish = p.id === 'vault' && surface === 'concrete' ? 'tile' : surface
      const tint =
        key === 'tile'
          ? 0xb4c5ac
          : key === 'metal'
            ? 0xacb9c5
            : key === 'concrete'
              ? p.id === 'turbine'
                ? 0x908faa
                : 0xd7dcde
              : key === 'gravel'
                ? 0xd3c6bb
                : 0xdab89c
      s.mesh(
        new T.PlaneGeometry(w, d, Math.ceil(w * density), Math.ceil(d * density))
          .rotateX(-half)
          .translate(x, 0, z),
        tint,
        key,
        true,
      )
    }
}

export function shell(s: Stage, b: Block, tint: number, key: Finish = 'concrete') {
  const { x, z, w, d, bottom, top } = b,
    h = top - bottom
  const g = new T.BoxGeometry(w, h, d, Math.ceil(w * 1.8), Math.ceil(h * 1.75), Math.ceil(d * 1.8)).translate(
    x,
    bottom + h / 2,
    z,
  )
  // BoxGeometry groups run +X, -X, +Y, -Y, +Z, -Z. Skip buried undersides
  // and faces against the map perimeter or a sealed ceiling.
  const { halfX, halfZ, height } = s.plan
  const visible = [
    x + w / 2 < halfX,
    x - w / 2 > -halfX,
    !!b.up || top < height || !indoors(s.plan),
    bottom > 0,
    z + d / 2 < halfZ,
    z - d / 2 > -halfZ,
  ]
  const indices = g.index!.array
  g.setIndex(
    g.groups.flatMap(({ start, count }, i) =>
      visible[i] ? Array.from(indices.subarray(start, start + count)) : [],
    ),
  )
  g.clearGroups()
  if (b.up) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, (p.getY(i) * topAt(b, { x: p.getX(i), z: p.getZ(i) })) / top)
    g.computeVertexNormals()
  }
  if (key === 'floodwall') {
    // Anchor the algae line at the actual foot of each concrete pour.
    const { normal: n, uv } = g.attributes
    for (let i = 0; i < uv.count; i++) {
      const span = Math.abs(n.getX(i)) > 0.7 ? d : w
      uv.setX(i, uv.getX(i) * Math.max(0.32, span / Math.min(4.6, h * 1.45)))
    }
  }
  s.mesh(g, tint, key, true, b, key === 'floodwall')
}

// Local +Z points out of the face. Wall-mounted features never need to
// know which way the flag rooms or the long axis of a piece are oriented.
export function faces(
  s: Stage,
  b: Block,
  draw: (width: number, side: number, acrossX: boolean) => void,
  inside = false,
) {
  for (const side of sides) {
    if (!inside || b.z * side < 0)
      s.at([b.x, b.bottom, b.z + (side * b.d) / 2], side < 0 ? Math.PI : 0, () => draw(b.w, side, true))
    if (!inside || b.x * side < 0)
      s.at([b.x + (side * b.w) / 2, b.bottom, b.z], half * side, () => draw(b.d, side, false))
  }
}

export function fixture(s: Stage, x: number, y: number, z: number, width = 1, light = 0xffdc87) {
  s.box(x, y, z, width, 0.32, 0.11, dark)
  s.box(x, y, z + 0.07, width - 0.1, 0.205, 0.05, light, 'lamp')
  for (const k of sides) s.box(x + k * width * 0.3, y, z + 0.11, 0.025, 0.27, 0.035, steel)
  s.panel(x, y, z + 0.135, width * 2.8, 1.98, light, 'glow')
  s.pool(x, y - 0.33, z + 0.62, light, Math.min(3.7, width * 2.6), 1.28)
}

// The timber siding and steel gallery ramps share the same stringer
// layout. The upper surface remains the plane used by the simulation.
export function incline(s: Stage, b: Block) {
  const { x, z, w, d, up, top: h } = b
  const wood = b.surface === 'wood'
  const yaw = { S: 0, N: Math.PI, E: half, W: -half }[up!]
  const across = up === 'E' || up === 'W',
    l = across ? w : d,
    width = across ? d : w
  const girder = wood ? 0x624332 : 0x373f4f,
    tread = wood ? 0xd4a47b : 0xabb8bf
  shell(s, b, wood ? 0xb48868 : 0x7e8696, wood ? 'wood' : 'plate')
  s.at([x, 0, z], yaw, () => {
    const theta = Math.atan2(h, l),
      length = Math.hypot(h, l)
    const deck = new T.BoxGeometry(width, 0.065, length, 7, 1, 16)
    s.mesh(deck.rotateX(-theta).translate(0, h * 0.5 - 0.017, 0), tread, b.surface)
    for (const k of sides) {
      const u = k * width * 0.5
      for (const [offset, y, width, height, tint] of [
        [0.017, -0.101, 0.111, 0.271, girder],
        [-0.052, 0.061, 0.159, 0.093, wood ? 0xcd8a39 : gold],
        [0, 0.027, 0.286, 0.036, wood ? 0x885537 : steel],
      ]) {
        const g = new T.BoxGeometry(width, height, length - 0.118).rotateX(-theta)
        s.mesh(g.translate(u + k * offset, h / 2 + y, 0), tint)
      }
      const bays = Math.max(4, Math.round(l / 1.75)),
        span = l / bays
      for (let j = 1; j <= bays; j++) {
        const t = j / bays,
          v = (t - 0.5) * l - 0.102,
          y = t * h - 0.13
        s.box(u, y / 2, v, 0.175, y, 0.208, girder)
        s.box(u, 0.098, v, 0.253, 0.194, 0.286, wood ? 0x43342a : dark)
        s.box(u, y - 0.196, v, 0.214, 0.293, 0.281, wood ? 0x935f42 : 0x787b83)
        for (const a of sides)
          s.rod(
            [u, y - 0.171 + a * 0.076, v],
            [u + k * 0.137, y - 0.171 + a * 0.076, v],
            0.037,
            dark,
            'paint',
            6,
          )
        if (j > 1) {
          s.beam([u, 0.111, v - span], [u, y - 0.318, v], 0.122, girder)
          if (!wood) s.box(u, 0.154, v - span / 2, 0.078, 0.231, span - 0.09, 0xad702d, 'hazard')
        }
      }
      s.box(u, 0.094, 0, 0.105, 0.188, l, wood ? 0x704631 : dark)
    }
    const count = Math.round(l / (wood ? 0.406 : 0.326))
    for (let i = 1; i < count; i++) {
      const t = i / count,
        v = (t - 0.5) * l,
        y = t * h + 0.023
      if (!wood || i % 2 === 0) s.box(0, y, v, width - 0.312, 0.025, 0.061, wood ? 0x633928 : steel)
      else s.box(0, y - 0.005, v, width - 0.325, 0.015, 0.023, 0x483224)
      if (i % 3 === 0)
        for (const a of sides) {
          const x = a * (width / 2 - 0.34)
          s.rod([x, y - 0.012, v], [x, y + 0.023, v], 0.042, wood ? 0x9a8369 : 0xe5c590, 'paint', 6)
        }
    }
  })
}

// Short inlaid corners leave the actual flag and its socket legible in CTF.
export function bases(s: Stage, p: Plan) {
  for (const k of sides) {
    const base = p.flags[k < 0 ? 'blue' : 'red']
    for (const a of sides)
      for (const t of sides) {
        s.box(base.x + a * 0.92, 0.006, base.z + t * 0.76, 0.094, 0.012, 0.42, team(k))
        s.box(base.x + a * 0.69, 0.006, base.z + t * 0.925, 0.38, 0.012, 0.09, team(k))
      }
  }
}
