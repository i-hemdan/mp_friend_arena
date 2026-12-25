import * as T from 'three'
import { type Block } from '../maps/plan.ts'
import { Stage, sides, half } from './stage.ts'
import { along, bolts, pallet, shade } from './hardware.ts'
import { dark, steel } from './structure.ts'
import { sequence } from './weathering.ts'

const strap = 0x48392e

// Steam-bent wire drum. A dark core backs the cable, while each raised
// turn catches the sunset independently of the wooden reel cheeks.
export function reel(s: Stage, w: number, d: number, h: number, wire = 0x6f5240) {
  const r = Math.min(w, d) * 0.496
  s.rod([0, 0.064, 0], [0, h - 0.071, 0], r * 0.855, wire, 'paint', 20)
  for (let j = 0; j < 13; j++)
    s.ring(0, 0.108 + ((h - 0.205) * j) / 12, 0, r * 0.843, 0.045, wire, true, 'paint', 16)
  for (const k of sides) {
    const v = k > 0 ? h - 0.117 : 0
    s.rod([0, v, 0], [0, v + 0.117, 0], r, 0xffdd9e, 'wood', 24)
    s.ring(0, v + 0.052, 0, r, 0.019, strap, true)
    s.at([0, h, 0], k > 0 ? 0 : Math.PI, () => {
      s.box(0, -h * 0.362, r * 0.883, 0.063, h * 0.571, 0.041, 0x393330)
    })
  }
  s.rod([0, h, 0], [0, h + 0.009, 0], r * 0.27, 0x564339, 'paint', 16)
  s.rod([0, h + 0.009, 0], [0, h + 0.015, 0], r * 0.169, 0x262324, 'paint', 16)
  for (let j = 0; j < 6; j++) {
    const a = (j * Math.PI) / 3,
      x = 0.489 * r * Math.cos(a),
      z = 0.489 * r * Math.sin(a)
    s.rod([x, h, z], [x, h + 0.026, z], 0.04, steel, 'paint', 6)
  }
  s.pipe(
    [
      [0.01, 0.142, r * 0.827],
      [-0.624, 0.081, r * 0.925],
      [-0.812, 0.033, r * 0.249],
      [-0.949, 0.03, -0.118],
      [-1.149, 0.033, 0.032],
    ],
    0.022,
    wire,
    'paint',
    5,
  )
}

export function lumber(s: Stage, w: number, d: number, h: number) {
  const random = sequence(w * 37 + h)
  const rows = Math.max(4, Math.round((h - 0.15) / 0.182))
  const cols = Math.max(2, Math.round(d / 0.288))
  const pitch = (h - 0.153) / rows
  for (const k of [-1, 0, 1]) s.box(k * w * 0.38, 0.077, 0, 0.174, 0.154, d, 0x916442, 'wood')
  s.box(0, (h + 0.146) / 2, 0, w - 0.122, h - 0.214, d - 0.135, 0xb78455, 'wood')
  for (let j = 0; j < rows; j++) {
    const y = 0.151 + pitch * (j + 0.5),
      offset = random() * 0.083 - 0.041
    for (const k of sides)
      s.box(
        offset,
        y,
        k * (d / 2 - 0.056),
        w - 0.063,
        pitch - 0.011,
        0.116,
        random() < 0.45 ? 0xfed190 : 0xffe6b7,
        'wood',
      )
  }
  for (let j = 1; j < cols - 1; j++)
    s.box(
      random() * 0.063 - 0.032,
      h - pitch * 0.5,
      ((j + 0.5) / cols - 0.5) * d,
      w - 0.054,
      pitch,
      d / cols - 0.011,
      0xffd69b,
      'wood',
    )
  for (const k of sides) {
    s.at([(k * w) / 2, 0, 0], k * half, () => {
      s.tile(0, (h + 0.15) / 2, 0.013, d, h - 0.144, 0xeac293, 'ends', cols / 6, rows / 12)
      // A few lengths protrude from each bundle. The faded mill marks
      // cross two or three ends, leaving most of the sawn grain exposed.
      for (let j = 1; j < rows - 1; j += 2) {
        const col = Math.floor(random() * cols)
        const u = ((col + 0.5) / cols - 0.5) * d,
          y = 0.151 + pitch * (j + 0.5)
        const over = 0.032 + random() * 0.066
        s.box(u, y, 0.009, d / cols - 0.014, pitch - 0.011, over, 0xc68353, 'wood')
        if (j % 4 === 1)
          s.box(u, y, 0.012 + over * 0.5, d / cols - 0.022, pitch * 0.344, 0.014, k > 0 ? 0x795043 : 0x625957)
      }
      const band = (h - 0.15) * 0.317
      s.box(d * 0.294, 0.15 + band, 0.027, 0.329, 0.222, 0.018, 0xdbc89e)
      for (let j = -1; j <= 1; j++)
        s.box(d * 0.289, 0.15 + band + j * 0.045, 0.039, 0.205 - j * 0.038, 0.022, 0.014, strap)
    })
  }
  for (const t of w > 5 ? [-0.387, -0.118, 0.237, 0.406] : [-0.341, 0.294]) {
    s.box(t * w, (h + 0.15) / 2, 0, 0.081, h - 0.129, d + 0.046, strap)
    for (const k of sides) {
      s.box(t * w, h * 0.72, k * (d / 2 + 0.035), 0.122, 0.134, 0.039, 0xb6996e)
      s.box(t * w, h * 0.72, k * (d / 2 + 0.059), 0.054, 0.082, 0.021, dark)
    }
  }
}

// Fit a tarpaulin around a rectangular pile, loosening the skirt and
// pinching under the two tie-downs. Generate matching folds on both sides.
export function tarp(s: Stage, w: number, d: number, h: number, tint = 0xebebcf) {
  pallet(s, w, d)
  const rise = h - 0.166
  const g = new T.BoxGeometry(w, rise, d, 18, 6, 8)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const f = y / rise + 0.5,
      nx = x / w,
      nz = z / d
    const edge = Math.max(Math.abs(nx), Math.abs(nz)) * 2
    const fold = Math.sin(38 * nx + f * 3.62 + 22 * nz) * 0.038 + Math.cos(17 * nz + 12 * nx) * 0.024
    const pinch = Math.max(0, 1 - 15 * Math.abs(Math.abs(nx) - 0.2778))
    const swell = fold * (1 - f * 0.475) - 0.062 * pinch - 0.137 * f ** 10
    p.setXYZ(
      i,
      x + nx * swell,
      y + (1 - f) ** 4 * fold + f ** 3 * ((1 - edge) * 0.137 - 0.11 * pinch + fold),
      z + nz * swell,
    )
  }
  g.computeVertexNormals()
  s.mesh(g.translate(0, 0.166 + rise / 2, 0), tint, 'canvas', false, undefined, true)
  for (const a of sides) {
    const x = a * w * 0.278
    s.box(x, h * 0.5, 0, 0.076, h - 0.064, d - 0.009, 0x504530)
    for (const k of sides) {
      s.box(x, h * 0.433, k * (d / 2 + 0.003), 0.109, 0.16, 0.066, 0xb8ac86)
      s.box(x, h * 0.433, k * (d / 2 + 0.042), 0.046, 0.092, 0.018, strap)
      s.rod([x, 0.189, k * d * 0.5], [x, h - 0.112, k * (d / 2 - 0.041)], 0.023, 0x291f19, 'paint', 6)
    }
  }
}

function shippingCrates(s: Stage, w: number, d: number, h: number) {
  pallet(s, w, d)
  const cols = Math.max(1, Math.round(w / 1.361)),
    rows = Math.max(1, Math.round((h - 0.176) / 1.25))
  const layers = Math.max(1, Math.round(d / 1.419))
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++)
      for (let t = 0; t < layers; t++) {
        const x = ((i + 0.5) / cols - 0.5) * w,
          z = ((t + 0.5) / layers - 0.5) * d
        const width = w / cols - 0.02,
          depth = d / layers - 0.018,
          rise = (h - 0.177) / rows - 0.009
        const yaw = Math.sin(i * 61 + j * 42 + t * 11) * 0.022
        s.at([x, 0.177 + j * (rise + 0.009), z], yaw, () => {
          const metal = (i + j + t) % 4 === 1
          s.mesh(
            new T.BoxGeometry(width, rise, depth).translate(0, rise * 0.5, 0),
            metal ? 0xa9b4ae : 0xf1d4b2,
            metal ? 'crate' : 'chest',
          )
          for (const a of sides) {
            s.box(
              0,
              rise / 2 + a * (rise / 2 - 0.056),
              0,
              width + 0.015,
              0.111,
              depth + 0.017,
              metal ? 0x494a52 : 0xaa764f,
              metal ? 'paint' : 'wood',
            )
            for (const k of sides)
              s.box(
                a * (width / 2 - 0.042),
                rise * 0.5,
                k * (depth / 2 - 0.042),
                0.101,
                rise,
                0.097,
                metal ? steel : 0x78502d,
              )
          }
          s.box(-width * 0.19, rise * 0.627, depth * 0.5 + 0.005, 0.254, 0.159, 0.011, 0xdcb994)
          for (let l = 0; l < 3; l++)
            s.box(
              -width * 0.19,
              rise * 0.627 + (l - 1) * 0.031,
              depth * 0.5 + 0.013,
              0.173 - l * 0.036,
              0.016,
              0.008,
              0x624637,
            )
        })
      }
}

export function load(s: Stage, b: Block) {
  along(
    s,
    b,
    (w, d, h) => {
      switch (b.model) {
        case 'forklift':
          forklift(s, w, d, h)
          break
        case 'lumber':
          lumber(s, w, d, h)
          break
        case 'covered':
          if (w > 4.5) {
            // Break the long loads into separately strapped pallets.
            const count = Math.ceil(w / 3.5)
            for (let i = 0; i < count; i++) {
              const x = ((i + 0.5) / count - 0.5) * w
              s.at([x, 0, 0], 0, () =>
                tarp(
                  s,
                  w / count - 0.047,
                  d,
                  h - (i % 2) * 0.082,
                  b.x < 0 ? (i % 2 ? 0xcfbea2 : 0xe9e8dc) : i % 2 ? 0x768eb1 : 0x98b7c7,
                ),
              )
            }
          } else tarp(s, w, d, h, b.x < 0 ? 0xe9e8dc : 0x98b7c7)
          break
        case 'coil':
          reel(s, w, d, h, b.x > 0 ? 0x875633 : 0x343939)
          break
        default:
          shippingCrates(s, w, d, h)
      }
    },
    b.z > 0,
  )
}

// The side of a pipe stack has a compact silhouette. Model the hollow
// ends individually with a recessed cap and a retaining collar.
export function pipeLoad(s: Stage, w: number, d: number, h: number) {
  const nx = Math.round(d / 0.6),
    ny = 4,
    r = Math.min(d / nx, h / ny) / 2 - 0.013
  s.box(0, h / 2, 0, w - 0.161, h - 0.261, d - 0.428, 0x1c1917, 'plate')
  for (let i = 0; i < ny; i++)
    for (let j = 0; j < nx; j++) {
      const y = (h * (i + 0.5)) / ny,
        z = d * ((j + 0.5) / nx - 0.5)
      const tint = (i + j) % 3 ? 0x99614a : 0x794735
      s.rod([-w * 0.5, y, z], [w * 0.5, y, z], r, tint, 'paint', 12)
      for (const t of sides) {
        s.rod([t * w * 0.5, y, z], [t * (w * 0.5 + 0.009), y, z], r * 0.803, 0x191615, 'paint', 12)
        if (i === 0 && j === 0) {
          s.at([t * w * 0.5, y, z], half * t, () => bolts(s, 0, 0, 0.004, r * 0.891, 8, 0.024))
        }
      }
    }
  for (const t of sides) {
    s.box(t * w * 0.293, h * 0.5, 0, 0.131, h + 0.029, d + 0.027, steel)
    s.box(t * w * 0.436, h * 0.5, 0, 0.121, h + 0.088, d + 0.067, 0x584236, 'wood')
  }
  shade(s, 0, 0, w * 1.44, d * 1.55)
}

// The lift has stopped with its load just clear of the pallet. Its mast,
// enclosed cab and double crate together fill a single piece of cover.
function forklift(s: Stage, w: number, d: number, h: number) {
  const ochre = 0xee9d23,
    black = 0x252326,
    trim = 0x6c5538
  const length = 2.406,
    cx = (length - w) / 2
  s.at([cx, 0, 0], 0, () => {
    s.cut(0, 0.512, 0, length - 0.059, 1.021, d - 0.241, 0.165, black)
    s.cut(0, 1.018, 0, length, 0.628, d - 0.088, 0.17, ochre, 'paint', 0.073)
    s.cut(-0.851, 1.393, 0, 0.63, 0.286, d - 0.125, 0.136, ochre)
    s.cut(0.249, 1.929, 0, 1.606, 1.411, d - 0.294, 0.137, 0x384044)
    s.cut(0.246, h - 0.187, 0, 1.941, 0.182, d - 0.087, 0.078, ochre)
    for (const a of sides) {
      s.at([0, 0, a * (d / 2 - 0.086)], a < 0 ? Math.PI : 0, () => {
        for (const k of sides) {
          const x = k * 0.701
          s.rod([x, 0.485, -0.366], [x, 0.485, 0.077], 0.479, 0x18181b, 'paint', 18)
          s.ring(x, 0.485, 0.068, 0.381, 0.076, 0x292425, false, 'paint', 18)
          s.rod([x, 0.485, 0.071], [x, 0.485, 0.131], 0.276, ochre, 'paint', 16)
          s.rod([x, 0.485, 0.131], [x, 0.485, 0.18], 0.113, trim, 'paint', 8)
          bolts(s, x, 0.485, 0.133, 0.192, 6, 0.031, steel)
          s.box(x, 1.109, 0.067, 0.833, 0.118, 0.127, black)
          for (let i = 0; i < 12; i++)
            s.at(
              [x, 0.485, -0.009],
              0,
              () => s.box(0, 0.477, 0, 0.071, 0.03, 0.201, 0x302b2b),
              (i * Math.PI) / 6,
            )
          shade(s, x, 0, 1.365, 0.739)
        }
        const u = a * 0.265
        s.box(u, 2.089, -0.049, 1.601, 1.542, 0.076, black)
        s.panel(u, 2.269, 0.001, 1.403, 1.029, 0xffefe8, 'windscreen')
        // The glazed door sits between the cab posts. The grab handle,
        // rubber gasket and two steps stand proud of the sheet metal.
        for (const t of sides) {
          s.box(u + t * 0.721, 2.174, 0.047, 0.079, 1.355, 0.074, 0x453e35)
          s.box(u, 2.266 + t * 0.518, 0.037, 1.415, 0.038, 0.045, black)
          s.box(u + t * 0.648 * a, 1.54, 0.025, 0.032, 0.411, 0.071, trim)
          s.box(u - 0.599 * a, 1.412 + 0.106 * t, 0.072, 0.092, 0.058, 0.066, black)
        }
        s.pipe(
          [
            [u - 0.554 * a, 1.583, 0.061],
            [u - 0.576 * a, 1.633, 0.148],
            [u - 0.575 * a, 1.916, 0.148],
            [u - 0.554 * a, 1.973, 0.055],
          ],
          0.019,
          0xbc9f70,
          'paint',
          6,
          9,
        )
        s.box(u - 0.306 * a, 2.282, 0.023, 0.047, 1.074, 0.035, black)
        s.box(u - 0.486 * a, 2.253, 0.017, 0.383, 0.033, 0.029, black)
        s.rod([u + 0.625 * a, 2.559, 0.037], [u + 0.672 * a, 2.389, 0.219], 0.018, black)
        s.box(u + 0.672 * a, 2.362, 0.208, 0.071, 0.186, 0.129, black)
        s.box(u - 0.613 * a, 1.567, 0.069, 0.071, 0.079, 0.048, trim)
        s.box(u, 1.539, 0.011, 1.422, 0.374, 0.042, ochre)
        s.box(u + 0.472 * a, 1.621, 0.061, 0.223, 0.053, 0.056, black)
        s.box(u, 2.845, 0.073, 1.86, 0.109, 0.12, black)
        s.panel(a * -0.857, 1.31, 0.062, 0.386, 0.211, 0xd3c6b5, 'vent')
        s.box(a * 0.97, 2.731, 0.104, 0.189, 0.136, 0.097, 0xffd38b, 'lamp')
        s.box(0, 0.751, 0.038, 0.406, 0.562, 0.097, black)
        for (const j of [0, 1]) {
          s.box(0, 0.489 + j * 0.329, 0.099, 0.424, 0.064, 0.211, steel)
          s.flat(0, 0.523 + j * 0.329, 0.123, 0.389, 0.159, 0xc6af8e, 'grate')
        }
        for (const v of [1.177, 1.393]) {
          s.box(-0.846 * a, v, 0.078, 0.382, 0.053, 0.058, black)
          s.rod([-0.606 * a, v, 0.068], [-0.606 * a, v, 0.105], 0.023, 0xa99b77, 'paint', 6)
        }
      })
    }
    s.at([-length / 2, 0, 0], -half, () => {
      s.panel(0, 1.121, 0.039, 1.168, 0.352, 0x878178, 'vent')
      s.box(0, 0.727, 0.019, d - 0.379, 0.214, 0.086, black)
      s.box(0, 0.766, 0.068, 1.19, 0.16, 0.018, 0xe9bd6e, 'hazard')
      for (const k of sides) {
        s.box(k * 0.774, 1.225, 0.036, 0.157, 0.177, 0.08, 0xa72819)
        s.rod([k * 0.592, 1.483, -0.318], [k * 0.592, 1.682, -0.318], 0.054, black)
      }
      s.rod([-0.706, 1.777, -0.315], [0.706, 1.777, -0.315], 0.204, 0xbcb7a8, 'paint', 14)
      for (const k of sides) {
        s.rod([k * 0.434, 1.777, -0.315], [k * 0.517, 1.777, -0.315], 0.219, black)
        s.rod([k * 0.702, 1.777, -0.315], [k * 0.774, 1.777, -0.315], 0.203, 0x958a75, 'paint', 14, 0.146)
        s.rod([k * 0.777, 1.777, -0.315], [k * 0.83, 1.777, -0.315], 0.062, trim)
        s.box(k * 0.778, 1.108, 0.074, 0.205, 0.067, 0.068, 0xffad39, 'lamp')
        s.box(k * 0.779, 1.349, 0.082, 0.281, 0.068, 0.107, black)
      }
      s.pipe(
        [
          [-0.828, 1.777, -0.313],
          [-0.915, 1.707, -0.273],
          [-0.93, 1.538, -0.138],
          [-0.771, 1.497, -0.234],
        ],
        0.024,
        0x332928,
        'paint',
        6,
        11,
      )
      s.box(0, 1.724, -0.109, 0.293, 0.136, 0.027, 0x784331, 'hazard')
      s.box(0, 2.232, -0.612, 1.68, 1.148, 0.106, black)
      s.panel(0, 2.251, -0.551, 1.532, 0.932, 0xf2eef2, 'windscreen')
      s.beam([0.412, 1.778, -0.511], [-0.208, 2.289, -0.511], 0.028, black)
      s.beam([-0.472, 2.226, -0.505], [0.096, 2.389, -0.505], 0.041, black)
    })
    s.rod([-0.362, h - 0.161, -0.69], [-0.362, h + 0.093, -0.69], 0.104, 0xf88c1f, 'beacon', 10)
    s.rod([-0.361, h - 0.154, -0.69], [-0.361, h - 0.031, -0.69], 0.132, black)
    for (const k of sides) {
      s.box(1.116, h / 2, k * 0.796, 0.183, h, 0.175, black)
      s.box(1.211, h / 2, k * 0.796, 0.039, h, 0.077, 0xaaa69d)
      s.rod([1.126, 0.528, k * 0.911], [1.126, h - 0.116, k * 0.911], 0.023, trim, 'paint', 6)
      for (let j = 0; j < 18; j++) s.box(1.126, 0.722 + 0.128 * j, k * 0.914, 0.068, 0.067, 0.031, steel)
      s.rod([1.126, h - 0.14, k * 0.844], [1.126, h - 0.14, k * 0.967], 0.103, trim, 'paint', 10)
      s.box(1.144, 0.732, k * 0.806, 0.384, 1.088, 0.268, steel)
      s.box(1.859, 0.197, k * 0.555, 1.606, 0.106, 0.172, trim)
    }
    s.box(1.13, h - 0.091, 0, 0.227, 0.169, 1.747, black)
  })
  const loadW = w - length - 0.105,
    rise = (h - 0.308) / 2
  s.at([w / 2 - loadW / 2, 0.253, 0], 0, () => {
    pallet(s, loadW, d)
    for (let i = 0; i < 2; i++) {
      const y = 0.18 + (rise - 0.078) * (i + 0.5)
      s.mesh(new T.BoxGeometry(loadW - 0.049, rise - 0.094, d - 0.047).translate(0, y, 0), 0xf8ddae, 'chest')
      for (const a of sides) {
        const u = a * loadW * 0.33
        s.box(u, y, 0, 0.073, rise - 0.083, d + 0.014, strap)
        for (const k of sides) {
          s.box(u, y - 0.212, k * (d / 2 + 0.031), 0.101, 0.117, 0.058, 0xab8854)
          s.box(0, y + a * (rise * 0.5 - 0.108), k * (d / 2 - 0.004), loadW, 0.094, 0.057, 0x9e7142, 'wood')
          s.rod(
            [a * loadW * 0.434, y + rise * 0.5 - 0.11, k * (d / 2 + 0.021)],
            [a * loadW * 0.434, y + rise * 0.5 - 0.11, k * (d / 2 + 0.038)],
            0.027,
            steel,
            'paint',
            6,
          )
        }
      }
      s.box(0, y, 0, loadW + 0.017, 0.048, d + 0.012, trim)
      if (i === 0) {
        s.box(0.117, y + 0.237, d / 2 + 0.012, 0.417, 0.284, 0.023, 0xc4b894)
        for (let j = 0; j < 5; j++)
          s.box(0.207, y + 0.239 + 0.036 * (j - 2), d / 2 + 0.03, j % 2 ? 0.144 : 0.171, 0.019, 0.014, strap)
        s.box(0.021, y + 0.253, d / 2 + 0.031, 0.121, 0.146, 0.012, 0x815b45)
      }
    }
  })
}
