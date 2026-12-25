import * as T from 'three'
import { Stage, sides } from './stage.ts'
import { brass, team } from './structure.ts'
import { sequence } from './weathering.ts'
import { paper } from './hardware.ts'

// Spine crops in the upper-right tile of the bank reference. The spines
// wrap the corner of the model, with a separate row of exposed page tops.
const volumes = [
  [17, 21, 31, 133],
  [67, 19, 31, 135],
  [128, 30, 22, 124],
  [154, 20, 19, 135],
  [202, 21, 22, 134],
  [231, 25, 38, 130],
  [275, 36, 30, 118],
  [331, 20, 27, 134],
  [410, 21, 30, 133],
  [450, 21, 36, 133],
  [19, 179, 29, 139],
  [53, 179, 25, 139],
  [84, 180, 26, 139],
  [117, 176, 18, 143],
  [178, 195, 31, 123],
  [238, 183, 20, 135],
  [289, 193, 32, 125],
  [330, 182, 32, 137],
  [388, 180, 18, 140],
  [444, 180, 18, 138],
]
const walnut = 0x734428,
  dark = 0x211922,
  buff = 0xe2c79e,
  gilt = 0xf1c286

function volume(
  s: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  index: number,
  depth: number,
  slant: number,
) {
  const [left, top, width, height] = volumes[index]
  // The back disappears into the shelving. Use just the three visible
  // vertical faces of a binding with a small return on either side.
  const g = new T.PlaneGeometry(w, h, 3, 1)
  const { position: p, uv } = g.attributes
  for (let j = 0; j < 8; j++) {
    const k = j % 4,
      side = k === 0 || k === 3
    const shift = (uv.getY(j) - 0.5) * slant
    const u = [0.003, 0.073, 0.927, 0.997][k]
    p.setXYZ(j, x + (k < 2 ? -w : w) * 0.5 + shift, y + h * uv.getY(j), side ? 0.024 : depth)
    uv.setXY(j, (left + width * u) / 512, 1 - (top + height * (1 - uv.getY(j))) / 512)
  }
  g.computeVertexNormals()
  s.mesh(g, 0xfff7ed, 'ledgers', false, undefined, true)
  s.box(x + slant * 0.5, y + h - 0.008, depth * 0.5 + 0.012, w * 0.806, 0.011, depth - 0.035, buff)
}

function boxFile(s: Stage, x: number, y: number, w: number, h: number) {
  s.box(x, y + 0.41 * h, 0.086, w - 0.019, h * 0.81, 0.152, 0xc79c67, 'wood')
  s.box(x, y + 0.774 * h, 0.12, w, 0.115 * h, 0.133, 0x8e6440)
  s.box(x, y + h * 0.45, 0.167, w * 0.556, h * 0.343, 0.016, 0xe6d4a8)
  s.box(x, y + h * 0.498, 0.18, w * 0.31, 0.027, 0.019, 0x43311c)
  s.box(x, y + h * 0.248, 0.181, w * 0.315, 0.031, 0.038, brass)
}

export function records(s: Stage, w: number, h: number, base: number, seed: number, rows = 5) {
  const rand = sequence(seed)
  const step = h / rows,
    bays = Math.max(1, Math.round(w / 1.39)),
    width = w / bays
  s.box(0, base + h / 2, 0.029, w, h, 0.046, dark)
  for (let a = 0; a <= bays; a++)
    s.box(-w / 2 + width * a, base + h / 2, 0.093, 0.068, h, 0.184, walnut, 'wood')
  for (let i = 0; i <= rows; i++) {
    const floor = base + i * step
    s.box(0, floor, 0.092, w + 0.075, 0.048, 0.195, walnut, 'wood')
    if (i === rows) break
    const y = floor + 0.024
    for (let a = 0; a < bays; a++) {
      const start = -w / 2 + width * a + 0.038
      const end = start + width - 0.076
      let u = start
      // A tray of records cleared for a box or bundles of receipts.
      if (rand() < 0.137) {
        boxFile(s, u + 0.23, y, 0.44, step - 0.04)
        u += 0.465
      } else if (rand() < 0.113) {
        s.at([start + 0.204, y, -0.018], 0, () => {
          for (let n = 0; n < 4; n++)
            paper(s, (rand() - 0.5) * 0.037, 0.043 * n, 0.056, (rand() - 0.5) * 0.117, 0.041)
        })
        u += 0.419
      }
      const leaning = rand() < 0.32
      while (u < end - 0.063) {
        const index = Math.floor(rand() * volumes.length)
        const bw = ((0.057 + volumes[index][2] * 0.00139) * step) / 0.414
        const bh = step * (0.683 + rand() * 0.188)
        if (u + bw > end) break
        const tilt = leaning && u + bw * 2.45 > end ? 0.056 : 0.004
        if (u + bw + tilt > end) break
        volume(s, u + bw * 0.5 + tilt / 2, y, bw - 0.002, bh, index, 0.083 + rand() * 0.078, tilt)
        u += bw + tilt * 0.23
      }
    }
  }
}

// Cast-brass rays on the enamel entrance plaques echo the central light.
function rosette(s: Stage, tint: number, r: number) {
  s.rod([0, 0, 0], [0, 0, 0.025], r, dark, 'paint', 32)
  s.rod([0, 0, 0.026], [0, 0, 0.038], r * 0.938, tint, 'paint', 32)
  s.ring(0, 0, 0.045, r * 0.94, 0.022, gilt, false, 'brass', 32)
  s.ring(0, 0, 0.049, r * 0.603, 0.013, gilt, false, 'brass', 28)
  for (let i = 0; i < 20; i++)
    s.at(
      [0, 0, 0.052],
      0,
      () => {
        s.box(0, r * 0.755, 0, r * 0.051, r * (i % 2 ? 0.155 : 0.273), 0.018, gilt, 'brass')
      },
      Math.PI * i * 0.1,
    )
  for (const j of [-1, 0, 1])
    s.box(j * 0.257 * r, 0, 0.057, r * 0.133, (j ? 0.581 : 0.921) * r, 0.037, 0xffdfa4, 'brass')
}

export function seal(s: Stage, w: number, tint: number) {
  s.box(0, 1.792, 0.038, w - 0.32, 0.878, 0.087, 0x345049, 'blued')
  for (const k of sides) {
    s.box(0, 1.791 + k * 0.394, 0.094, w - 0.378, 0.044, 0.036, gilt, 'brass')
    for (const a of [-1, 0, 1])
      s.box(
        k * (w < 1.7 ? 0.455 : 0.557),
        1.779 + a * 0.102,
        0.092,
        (w < 1.7 ? 0.157 : 0.372) - Math.abs(a) * 0.06,
        0.044,
        0.022,
        brass,
        'brass',
      )
  }
  s.at([0, 1.79, 0.089], 0, () => rosette(s, team(tint), 0.346))
}
