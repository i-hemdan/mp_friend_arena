import * as T from 'three'
import type { Block } from '../maps/plan.ts'
import type { Finish } from './materials.ts'
import { Stage, sides, half } from './stage.ts'
import { dark, gold, steel } from './structure.ts'
import { sequence } from './weathering.ts'

// Set the dials to the local shift at kickoff. Each spindle advances
// with match time so the hands agree on every client and stop on pause.
export function clockHands(s: Stage, x: number, y: number, z: number, r: number, hour: number) {
  const start = hour * 3600 + 6 * 60 + 17
  s.at([x, y, z], 0, () => {
    const hand = (
      period: number,
      width: number,
      length: number,
      tail: number,
      depth: number,
      color: number,
    ) => {
      const speed = (-2 * Math.PI) / period
      const g = new T.BoxGeometry(width * r, (length + tail) * r, r * 0.013)
      g.translate(0, ((length - tail) * r) / 2, depth * r).rotateZ(speed * start)
      s.rotor(g, color, speed)
    }
    hand(43200, 0.082, 0.626, 0.079, 0, 0x242019)
    hand(3600, 0.054, 0.796, 0.115, 0.015, 0x18151a)
    hand(60, 0.026, 0.883, 0.201, 0.031, 0xbc3424)
  })
}

// Build oblong equipment along X on the local floor, whatever its bearing.
export function along(
  s: Stage,
  b: Block,
  draw: (length: number, depth: number, height: number) => void,
  reverse = false,
) {
  s.at([b.x, b.bottom, b.z], (b.w < b.d ? half : 0) + (reverse ? Math.PI : 0), () => {
    draw(Math.max(b.w, b.d), Math.min(b.w, b.d), b.top - b.bottom)
  })
}

export function shade(s: Stage, x: number, z: number, w: number, d: number, y = 0, yaw = 0) {
  s.flat(x, y + 0.004, z, w, d, 0x151315, 'shade', yaw)
}

// Occupied margins collect dust and debris. The middle of a lane stays
// mostly bare except for marks left by feet and wheels.
export function weather(s: Stage) {
  const { id, blocks } = s.plan
  const indoor = id === 'vault' || id === 'turbine'
  const tint = id === 'relay' ? 0x49381e : id === 'spillway' ? 0x343f39 : 0x291e19
  for (const b of blocks) {
    if (b.kind === 'ramp' || b.kind === 'edge' || b.bottom > 0) continue
    const { x, w, z, d } = b
    const rand = sequence(x * 187 + z * 53)
    if (b.kind === 'cover' || (w < 4 && d < 4)) shade(s, x, z, w * 1.52 + 0.28, d * 1.55 + 0.28)
    for (const a of sides) {
      const dx = x + a * w * 0.5,
        dz = z + a * d * 0.5
      s.flat(dx, 0.003, dz, 1.2 + rand() * 1.7, 1.4 + rand(), tint, indoor ? 'scuff' : 'dirt', rand() * 3)
      if (!indoor && Math.max(w, d) > 3) {
        const off = rand() - 0.5
        s.flat(w > d ? x + w * off : dx, 0.003, w > d ? dz : z + d * off, 3.6, 2.3, tint, 'dirt', rand() * 3)
      }
    }
  }
}

export function bolts(
  s: Stage,
  x: number,
  y: number,
  z: number,
  r: number,
  n: number,
  size: number,
  color = steel,
) {
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) * Math.PI * 2) / n
    const u = x + r * Math.cos(a),
      v = y + r * Math.sin(a)
    s.rod([u, v, z], [u, v, z + size * 0.7], size, color, 'paint', 6)
  }
}

export function wheel(s: Stage, x: number, y: number, z: number, r: number, tint: number, spokes = 5) {
  s.rod([x, y, z - r * 0.6], [x, y, z + r * 0.13], r * 0.225, steel)
  s.ring(x, y, z, r, r * 0.085, tint)
  for (let i = 0; i < spokes; i++) {
    const a = ((i + 0.5) * Math.PI * 2) / spokes
    s.rod([x, y, z], [x + r * Math.cos(a), y + r * Math.sin(a), z], 0.068 * r, tint, 'paint', 6)
  }
  s.rod([x, y, z + r * 0.13], [x, y, z + r * 0.2], r * 0.124, 0xd2c7ab, 'paint', 6)
}

export function switchBox(
  s: Stage,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  finish: Finish = 'breaker',
  tint = steel,
) {
  s.cut(x, y, z, w, h, 0.14, 0.026, tint)
  s.box(x, y, z + 0.07, w * 0.93, h * 0.91, 0.015, dark)
  s.panel(x - w * 0.044, y, z + 0.08, w * 0.76, h * 0.8, 0xfff6df, finish)
  for (let j = 0; j < 3; j++) {
    s.box(
      x + w * 0.393,
      y + h * (0.32 - j * 0.13),
      z + 0.09,
      w * 0.057,
      h * 0.049,
      0.025,
      [0x7ef5c8, 0xffad36, 0x49201c][j],
      j < 2 ? 'lamp' : 'paint',
    )
  }
  s.box(x + w * 0.39, y - h * 0.22, z + 0.1, 0.03, h * 0.26, 0.06, 0xd5c8a3)
}

export function shutter(s: Stage, x: number, y: number, z: number, w: number, h: number, tint: number) {
  s.at([x, y, z], 0, () => {
    s.box(0, h / 2, 0, w, h, 0.034, dark)
    s.tile(0, h * 0.493, 0.023, w - 0.19, h * 0.95, tint, 'shutter', Math.max(1, Math.round(w / 2)), h / 2.35)
    for (const k of sides) {
      s.box(k * (w / 2 - 0.058), h / 2, 0.048, 0.128, h, 0.13, steel)
      s.box(k * (w / 2 - 0.132), h / 2, 0.056, 0.036, h, 0.062, 0x191e25)
      s.box(k * w * 0.31, 0.43, 0.044, 0.24, 0.093, 0.064, dark)
    }
    // Raised coil drum and the central heel plate at the guide channel.
    for (const a of sides) {
      s.rod([a * (w * 0.47 - 0.126), 0.392, 0.099], [a * (w * 0.47 - 0.126), 0.474, 0.099], 0.038, steel)
      s.box(a * w * 0.31, 0.472, 0.121, 0.263, 0.042, 0.078, 0x947556)
    }
    s.box(0, 0.192, 0.077, 0.194, 0.224, 0.059, steel)
    s.ring(0, 0.198, 0.121, 0.052, 0.018, 0xbb8f52)
    s.box(0, 0.121, 0.139, 0.113, 0.095, 0.055, 0xb78f45)
    s.box(0, h - 0.059, 0.073, w + 0.11, 0.21, 0.21, 0x384047)
    s.rod([-w / 2, h - 0.059, 0.143], [w / 2, h - 0.059, 0.143], 0.103, 0x585250, 'paint', 10)
    s.box(0, 0.061, 0.063, w, 0.122, 0.14, 0x1f2628)
  })
}

export function pallet(s: Stage, w: number, d: number) {
  for (const k of [-1, 0, 1]) {
    s.box(k * (w / 2 - 0.087), 0.069, 0, 0.134, 0.137, d, 0xaf8760, 'wood')
  }
  const n = Math.max(4, Math.round(d / 0.22))
  for (let i = 0; i < n; i++)
    s.box(0, 0.149, ((i + 0.5) / n - 0.5) * d, w, 0.057, d / n - 0.022, 0xefdbb4, 'wood')
}

export function paper(
  s: Stage,
  x: number,
  y: number,
  z: number,
  yaw: number,
  thickness = 0.007,
  tint = 0xfffeed,
) {
  s.at([x, y, z], yaw, () => {
    if (thickness > 0.012) s.box(0, thickness * 0.5, 0, 0.309, thickness, 0.415, 0xf9e5ba)
    s.flat(0, thickness + 0.003, 0, 0.309, 0.415, tint, 'forms')
    if (thickness > 0.012) shade(s, 0, 0.02, 0.51, 0.6, 0)
  })
}

export function mug(s: Stage, x: number, y: number, z: number, tint: number) {
  shade(s, x, z, 0.29, 0.28, y)
  s.rod([x, y, z], [x, y + 0.154, z], 0.055, tint, 'paint', 12, 0.068)
  s.rod([x, y + 0.154, z], [x, y + 0.156, z], 0.06, 0x291910, 'paint', 12)
  s.ring(x + 0.071, y + 0.085, z, 0.04, 0.012, tint, false, 'paint', 12)
}

export function railing(s: Stage, x: number, y: number, z: number, w: number, h: number, color = gold) {
  const n = Math.ceil(w / 1.85)
  for (let i = 0; i <= n; i++) {
    const u = x + (i / n - 0.5) * w
    s.rod([u, y, z], [u, y + h, z], 0.041, color)
    s.box(u, y + 0.064, z, 0.126, 0.13, 0.127, steel)
  }
  for (const t of [0.49, 1])
    s.rod([x - w / 2, y + h * t, z], [x + w / 2, y + h * t, z], t === 1 ? 0.047 : 0.033, color)
}

export function fence(s: Stage, w: number, h: number, post = 0x5d625b) {
  s.tile(0, h / 2, 0, w, h, 0x494c46, 'wire', w / 1.4, h / 1.4)
  const count = Math.ceil(w / 3.3)
  for (let i = 0; i <= count; i++) {
    const u = (i / count - 0.5) * w
    s.rod([u, 0, 0], [u, h, 0], 0.064, post)
    s.rod([u, h, 0], [u, h + 0.42, -0.31], 0.04, post)
    s.box(u, 0.1, 0, 0.2, 0.2, 0.2, steel)
  }
  for (const y of [0.1, h]) s.rod([-w / 2, y, 0], [w / 2, y, 0], 0.045, post)
  for (let i = 1; i <= 3; i++)
    s.rod([-w / 2, h + i * 0.132, -0.1 * i], [w / 2, h + i * 0.132, -0.1 * i], 0.014, 0x3c3833, 'paint', 5)
}
