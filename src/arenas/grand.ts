import * as T from 'three'
import type { Block } from '../maps/plan.ts'
import { balcony, rim } from '../maps/grand.ts'
import { Stage, sides, half, type XYZ } from './stage.ts'
import { shell, faces, dark, team } from './structure.ts'
import { palm, paving, sheet } from './detail.ts'
import { sequence } from './weathering.ts'
import { walnut, ivory, emerald, wine, gilding, kitchen, lounge, counter, reception } from './hotel.ts'

const black = 0x292327,
  crystal = 0xffe3a4
const tarnish = 0xbd804d,
  teal = 0x155956
function chandelier(s: Stage, x: number, z: number, y: number, size = 1) {
  s.at([x, y, z], 0, () => {
    const r = size * 1.416
    s.rod([0, 0, 0], [0, 10 - y, 0], 0.055, gilding, 'brass', 10)
    s.rod([0, 9.78 - y, 0], [0, 10 - y, 0], 0.258, tarnish, 'brass', 14, 0.598)
    s.rod([0, -0.713 * size, 0], [0, 1.141 * size, 0], 0.25 * size, gilding, 'brass', 16, 0.096 * size)
    for (let n = 0; n < 3; n++) {
      const w = r * (1 - n * 0.284),
        h = -n * 0.451 * size,
        count = 20 - n * 5
      s.ring(0, h, 0, w, 0.072 * size, gilding, true, 'brass', 32)
      s.ring(0, h + 0.374 * size, 0, w, 0.036 * size, tarnish, true, 'brass', 32)
      for (let j = 0; j < count; j++)
        s.at([0, h, 0], (2 * Math.PI * j) / count, () => {
          s.rod([0, 0.034 * size, w], [0, 0.366 * size, w], 0.12 * size, crystal, 'lamp', 6, 0.141 * size)
          if (j % 5 === 0) {
            s.rod([0, 0, w], [0, 0.251 * size, 0], 0.036, gilding, 'paint')
            if (!n) s.rod([0, 0.316 * size, w], [0, 2.126 * size, 0], 0.022, gilding)
          }
          s.rod(
            [0, 0, w],
            [0, -0.396 * size, w],
            0.068 * size,
            j % 2 ? 0xf8ba5f : crystal,
            j % 2 ? 'brass' : 'lamp',
            4,
            0.014 * size,
          )
        })
    }
    s.mesh(
      new T.OctahedronGeometry(0.21 * size).scale(1, 1.86, 1).translate(0, -1.355 * size, 0),
      0xffcd74,
      'lamp',
    )
    for (const k of [0, half, Math.PI, -half])
      s.panel(0, -0.141 * size, 0, 6.6 * size, 4.7 * size, 0xffb54e, 'glow', k)
    s.pool(0, -0.721, 0, 0xffac41, 5.87, 1.35)
  })
}

// Diamond-pattern clerestories and a long leaded skylight provide cool
// light above the baths. The warm pendants sit below the trusses.
function ceiling(s: Stage) {
  s.box(0, 10.1, 0, 69, 0.2, 49, 0x9e715b, 'plaster', true)
  for (let i = -4; i <= 4; i++) {
    for (const k of sides) {
      s.box(i * 8, 9.74, k * 15.65, 0.4, 0.52, 17.68, walnut, 'wood')
      s.box(i * 8, 9.444, k * 15.65, 0.25, 0.073, 17.68, tarnish)
    }
  }
  for (const z of [-20, -15, -9, 9, 15, 20]) {
    s.box(0, 9.64, z, 69, 0.43, 0.44, walnut, 'wood')
    s.box(0, 9.384, z, 69, 0.092, 0.341, tarnish)
  }
  for (const k of sides) {
    s.box(24.98 * k, 9.779, 0, 0.51, 0.389, 49, walnut, 'wood')
    s.box(29 * k, 9.8, 0, 10.8, 0.267, 0.458, walnut)
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 3.1
    s.box(x, 9.94, 0, 3.086, 0.078, 12.751, 0x94cfd8, 'glass')
    s.box(x + 1.55, 9.76, 0, 0.084, 0.297, 12.827, black)
    for (const z of [-5, -2.5, 0, 2.5, 5]) {
      s.box(x, 9.831, z + 1.24, 3.094, 0.157, 0.082, black)
      for (const k of sides)
        s.beam([x - 1.55, 9.854, z + 1.248 * k], [x + 1.55, 9.854, z - 1.248 * k], 0.065, tarnish)
    }
  }
  for (const k of sides) {
    s.box(0, 9.55, k * 6.595, 28.5, 0.772, 0.554, emerald, 'marble')
    s.box(0, 9.162, k * 6.595, 28.86, 0.092, 0.639, gilding, 'brass')
    s.box(14.108 * k, 9.583, 0, 0.437, 0.81, 12.92, walnut)
  }
  const arc = (t: number, x: number): XYZ => [
    x,
    7.52 + 1.533 * Math.sin(t * Math.PI),
    6.621 * Math.cos(t * Math.PI),
  ]
  for (const x of [-15.55, -11.883, -5.007, 5.007, 11.883, 15.55]) {
    const path = Array.from({ length: 23 }, (_, j) => arc(j / 22, x))
    s.pipe(path, 0.111, gilding, 'brass', 8, 28)
    for (let j = 0; j < 13; j++) {
      const [u, v, w] = arc(j / 12, x)
      s.rod([u, v, w], [u, 9.825, w], 0.035, walnut)
    }
  }
  chandelier(s, 0, 0, 6.77, 1.22)
  for (const k of sides) {
    chandelier(s, 8 * k, 0, 6.13, 0.87)
    chandelier(s, 25 * k, 0, 5.38, 0.83)
    chandelier(s, 7.25 * k, 20.37, 5.812, 0.835)
    s.pool(0, 3.3, 4 * k, 0x74defa, 7.116, 1.86)
  }
}

function wallLight(s: Stage, u: number, h: number) {
  s.box(u, h, 0.154, 0.272, 0.89, 0.112, walnut, 'wood')
  s.rod([u, h - 0.083, 0.183], [u, h + 0.533, 0.183], 0.13, crystal, 'lamp', 8, 0.224)
  for (const y of [-0.093, 0.541])
    s.rod([u, h + y - 0.033, 0.183], [u, h + y + 0.034, 0.183], y < 0 ? 0.163 : 0.241, tarnish, 'brass', 12)
  s.panel(u, h + 0.23, 0.419, 2.194, 2.377, 0xffbd64, 'glow')
  s.pool(u, h + 0.14, 0.71, 0xffab42, 3.84, 3.02)
}

function casement(s: Stage, u: number, h: number, w: number, height: number) {
  s.at([u, h, 0.118], 0, () => {
    s.box(0, 0, 0, w + 0.236, height + 0.232, 0.183, walnut, 'wood')
    s.box(0, 0, 0.109, w + 0.103, height + 0.116, 0.084, gilding, 'brass')
    s.tile(0, 0, 0.159, w, height, 0xa8c6d6, 'fanlight')
    for (const k of sides) {
      // Heavy, pinched velvet drapes, hem and brass tie-back.
      const fold = (v: number) => 0.33 - Math.sin(v * 3.762) * 0.089 + 0.124 * v
      sheet(
        s,
        15,
        6,
        (a, v) => [
          w * k * (0.507 - (1 - a) * fold(1 - v) * 0.612),
          (v - 0.5) * (height + 0.346),
          0.264 + 0.076 * Math.sin(22 * a),
        ],
        wine,
        'paint',
        true,
      )
      s.box(k * w * 0.443, -height * 0.081, 0.333, w * 0.153, 0.086, 0.055, gilding, 'brass')
    }
    s.box(0, -height * 0.5 - 0.154, 0.124, w + 0.419, 0.141, 0.453, ivory, 'marble')
    s.pool(0, 0, 0.986, 0x6cacfe, 4.551, 1.49)
  })
}

function lift(s: Stage, u: number, color: number, closed = false) {
  s.at([u, 0, 0.074], 0, () => {
    s.box(0, 1.921, 0.024, 3.05, 3.83, 0.101, black)
    for (const k of sides) {
      s.box(k * 0.631, 1.68, 0.085, 1.229, 3.338, 0.068, 0xa57850, 'brass')
      s.box(k * 0.63, 1.68, 0.136, 0.966, 3.071, 0.057, 0x815735, 'brass')
      for (const a of sides)
        s.beam([k * 0.632, 2.979, 0.179], [k * 0.632 + 0.389 * a, 1.638, 0.179], 0.047, gilding)
      for (const a of sides)
        s.beam([k * 0.632, 0.172, 0.179], [k * 0.632 + 0.389 * a, 1.638, 0.179], 0.047, gilding)
      s.box(k * 1.367, 1.721, 0.147, 0.147, 3.47, 0.127, gilding, 'brass')
    }
    s.box(0, 3.72, 0.105, 3.16, 0.145, 0.186, color)
    if (closed) {
      // Abandoned service lift. The work order, old boards and fallen
      // plaster are attached to the wall, clear of the nearby flag.
      s.box(0, 3.494, 0.105, 1.069, 0.117, 0.201, black)
      for (const k of sides) {
        s.at(
          [0, 1.53 + k * 0.118, 0.322 + k * 0.044],
          0,
          () => {
            s.box(0, 0, 0, 3.334, 0.211, 0.074, k === 1 ? 0x82502e : 0xa17955, 'wood')
            for (const side of sides)
              for (const h of [-0.053, 0.053])
                s.rod([1.422 * side, h, 0.034], [1.422 * side, h, 0.057], 0.018, 0x392f23, 'paint', 6)
          },
          k * 0.479,
        )
      }
      s.at(
        [0.59, 1.802, 0.407],
        0,
        () => {
          s.panel(0, 0, 0, 0.274, 0.383, 0xfad9b3, 'forms')
          s.box(0, 0.163, 0.008, 0.126, 0.042, 0.013, 0xb69c7b)
        },
        -0.116,
      )
      s.panel(0.487, 2.785, 0.215, 1.243, 1.129, 0x392419, 'leak')
      s.flat(0, 0.028, 0.95, 2.37, 1.261, 0x473527, 'dirt')
      const rand = sequence(673)
      for (let i = 0; i < 23; i++) {
        const w = rand() * 0.118 + 0.019
        s.mesh(
          new T.DodecahedronGeometry(w)
            .scale(1.514, 0.444, 1)
            .rotateY(i * 2.16)
            .translate((rand() - 0.5) * 2.761, w * 0.323, 0.372 + rand() * 0.876),
          i % 3 ? 0xbfb59e : 0x5d4e44,
        )
      }
    } else {
      s.box(0, 3.494, 0.105, 1.069, 0.117, 0.201, 0xffe2a1, 'lamp')
      s.pool(0, 3.496, 0.913, 0xffcf77, 2.92, 1.48)
    }
    s.box(1.642, 1.39, 0.076, 0.179, 0.623, 0.089, tarnish)
    for (const k of sides)
      s.box(
        1.642,
        1.39 + k * 0.081,
        0.134,
        0.088,
        0.079,
        0.038,
        closed ? dark : crystal,
        closed ? 'paint' : 'lamp',
      )
  })
}

function pier(s: Stage, b: Block) {
  const { x, z, w, top: h } = b
  s.cut(x, h * 0.5, z, w, h, w, 0.156, ivory, 'marble')
  for (const [i, l, t, c] of [
    [0.423, 1.091, 0.832, teal],
    [0.859, 1.137, 0.113, gilding],
    [h - 0.31, 1.23, 0.615, teal],
    [h - 0.69, 1.152, 0.162, gilding],
  ])
    s.cut(x, i, z, l * w, t, l * w, 0.102, c, c === gilding ? 'brass' : 'marble')
  if (h > 4)
    faces(s, b, () => {
      for (const k of sides) s.box(k * 0.419, (h - 0.2) / 2, 0.019, 0.095, h - 2.16, 0.063, tarnish, 'brass')
      s.box(0, 3.488, 0.04, 0.648, 3.678, 0.056, emerald, 'marble')
      wallLight(s, 0, 3.54)
    })
}

function suiteWalls(s: Stage, b: Block) {
  const edge = b.kind === 'edge'
  shell(s, b, 0xe8d5bc, 'marble')
  faces(
    s,
    b,
    (width, side, across) => {
      const kit = b.z < -15 && Math.abs(b.x) < 18.1 && (b.z < -20 || side < 0)
      const corner = width < 2
      // Leave the room behind the check-in counter for the key wall.
      if (edge && b.z > 0 && across) {
        for (const k of sides) {
          for (const x of [10, 18, 26]) casement(s, x * k, 5.338, 4.198, 4.58)
          wallLight(s, 7.819 * k, 2.499)
        }
        return
      }
      if (kit) {
        s.tile(0, 3.25, 0.014, width, 6.5, 0x9cb1b4, 'ceramic', width / 2.22, 3)
        for (const y of [1.225, 3.793]) s.box(0, y, 0.045, width, 0.206, 0.047, 0x184449)
        return
      }
      const c = b.x < 0 ? 0x174c53 : 0x722a35
      s.box(0, 0.719, 0.034, width, 1.414, 0.073, walnut, 'wood')
      s.box(0, 0.143, 0.068, width, 0.279, 0.092, 0x36201e, 'wood')
      s.box(0, 1.426, 0.089, width, 0.125, 0.126, tarnish, 'brass')
      s.box(0, 9.047, 0.062, width, 0.657, 0.146, c, 'marble')
      s.box(0, 8.689, 0.111, width, 0.104, 0.172, gilding, 'brass')
      const n = Math.max(1, Math.round(width / 1.49))
      for (let j = 0; j < n; j++) {
        const u = ((j + 0.5 - n / 2) * width) / n
        s.box(u, 0.77, 0.083, width / n - 0.174, 0.804, 0.046, 0x4e3128, 'wood')
        s.box(u, 0.77, 0.103, width / n - 0.286, 0.696, 0.046, walnut, 'wood')
      }
      if (corner) return
      if (edge && !across) {
        for (const k of sides) {
          for (const z of [3.99, 11.69, 20.41]) {
            casement(s, k * z, 5.441, 4.802, 5.237)
            wallLight(s, k * (z - 3.12), 2.371)
          }
        }
      } else if (width > 3.75) {
        const near = b.x === 0 || Math.abs(b.x) < 20.4
        if (near) casement(s, 0, 6.599, Math.min(5.42, width * 0.601), 3.179)
        if (!across && b.z === 0) {
          lift(s, 0, team(Math.sign(b.x)), b.x === 28 && side < 0)
          for (const k of sides) wallLight(s, k * 2.647, 2.297)
        } else if (width > 6) {
          for (const k of sides) wallLight(s, k * width * 0.356, 2.741)
          if (!near) lift(s, 0, c)
          else {
            s.box(0, 2.944, 0.126, 2.176, 2.284, 0.14, gilding, 'brass')
            s.panel(
              0,
              2.944,
              0.205,
              2.021,
              2.137,
              0xfff9ec,
              b.x === 0 ? 'peacock' : b.x < 0 ? 'resort' : 'lake',
            )
          }
        }
      }
    },
    edge,
  )
}

function portal(s: Stage, b: Block) {
  shell(s, b, 0xe2c9a6, 'marble')
  const span = Math.max(b.w, b.d)
  const across = b.w > b.d
  s.at([b.x, b.bottom, b.z], across ? 0 : half, () => {
    for (const k of sides) {
      const v = k * (across ? b.d : b.w) * 0.5
      s.box(0, 0.111, v, span, 0.222, 0.239, walnut, 'wood')
      s.box(0, 0.269, v, span, 0.085, 0.173, gilding, 'brass')
      if (!across || k * b.z < 0) {
        s.at([0, 0, v], k < 0 ? Math.PI : 0, () => {
          s.box(0, 1.072, 0.058, span * 0.694, 1.176, 0.122, gilding, 'brass')
          s.tile(0, 1.072, 0.128, span * 0.671, 1.061, 0x7ca1a7, 'fanlight', 2, 1)
        })
      }
    }
    for (const k of sides) {
      const x = k * (span / 2 - 0.069)
      s.box(x, -b.bottom / 2, 0, 0.138, b.bottom, across ? 1.13 : 1.58, walnut, 'wood')
      s.box(x - k * 0.047, -b.bottom / 2, 0, 0.073, b.bottom, across ? 1.165 : 1.619, gilding, 'brass')
    }
  })
}

function rails(s: Stage, b: Block) {
  const { x, z, bottom: y, w, d } = b
  s.at([x, y, z], 0, () => {
    s.cut(0, 0.441, 0, w, 0.879, d, 0.055, emerald, 'marble')
    s.cut(0, 0.914, 0, w + 0.06, 0.149, d + 0.053, 0.039, gilding, 'brass')
    const n = Math.round(w / 0.627)
    for (const k of sides) {
      s.at([0, 0.433, d * 0.5 * k], k > 0 ? 0 : Math.PI, () => {
        for (let j = 0; j < n; j++)
          s.at([((j + 0.5 - n * 0.5) * w) / n, 0, 0], 0, () => {
            for (const side of sides) {
              s.beam([0, 0.367, 0.019], [0.256 * side, 0, 0.019], 0.031, gilding)
              s.beam([0.256 * side, 0, 0.019], [0, -0.367, 0.019], 0.031, gilding)
            }
            s.rod([0, 0, 0.013], [0, 0, 0.061], 0.082, ivory, 'brass', 8)
          })
      })
    }
  })
}

function gallery(s: Stage, b: Block) {
  const { x, z, w, d, top: h } = b
  if (b.up) {
    shell(s, b, 0xce9a62, 'marble')
    s.at([x, 0, z], b.up === 'W' ? -half : half, () => {
      const l = Math.hypot(w, h),
        theta = Math.atan2(h, w)
      const runner = new T.BoxGeometry(d * 0.765, 0.038, l, 5, 1, 23)
      s.mesh(runner.rotateX(-theta).translate(0, h * 0.5 + 0.017, 0), 0xffdddd, 'carpet')
      for (let j = 1; j <= 24; j++) {
        const u = j / 25,
          w = d * 0.813
        s.box(0, h * u + 0.054, 10 * u - 5, w, 0.051, 0.055, tarnish, 'brass')
      }
      for (const k of sides) {
        for (const u of [0.371, 0.484]) {
          const g = new T.BoxGeometry(0.097, 0.061, l)
          s.mesh(g.rotateX(-theta).translate(k * d * u, h / 2 + 0.033, 0), gilding, 'brass')
        }
        for (let j = 0; j < 5; j++) {
          const t = (j + 0.5) / 5
          s.box(k * (d * 0.5 + 0.016), h * t - 0.197, (t - 0.5) * 10, 0.062, 0.184, 0.33, 0xffce7f, 'lamp')
          s.pool(k * (d * 0.5 + 0.17), h * t - 0.22, (t - 0.5) * 10, 0xff9e41, 1.739, 1.116)
        }
      }
    })
  } else {
    shell(s, b, walnut, 'wood')
    paving(s, 0, z, w, d * 0.765, 'carpet', 0xffffef, h + 0.02)
    for (const k of sides) {
      s.box(0, h + 0.032, z + k * d * 0.371, w, 0.044, 0.092, gilding, 'brass')
      s.box(0, h - 0.147, z + k * d * 0.5, w, 0.287, 0.083, emerald, 'marble')
      s.box(0, h - 0.288, z + k * (d * 0.5 + 0.047), w, 0.073, 0.103, gilding, 'brass')
    }
    for (const u of [-5, 0, 5]) {
      s.box(u, h - 0.388, z, 1.443, 0.068, 0.718, walnut)
      s.box(u, h - 0.445, z, 1.306, 0.056, 0.629, 0xffd898, 'lamp')
      s.pool(u, h - 1.36, z, 0xffcf7d, 3.298, 2.84)
    }
  }
}

function baths(s: Stage, b: Block) {
  const { x, z, w, d, top: h } = b
  const long = b.w > b.d
  if (b.up) {
    const inner = Math.abs(b.x) < 10
    shell(s, b, 0xfbf6dc, inner ? 'mosaic' : 'inlay')
    s.at([x, 0, z], { N: Math.PI, S: 0, E: half, W: -half }[b.up], () => {
      for (let i = 0; i < 10; i++) {
        const t = (i + 0.5) / 10
        s.box(0, t * h + 0.014, 4 * t - 2, 4, 0.069, 0.087, inner ? 0x154871 : teal)
      }
      for (const k of sides) {
        const g = new T.BoxGeometry(0.137, 0.055, Math.hypot(h, 4))
        s.mesh(g.rotateX(-Math.atan2(h, 4)).translate(1.846 * k, h / 2 + 0.035, 0), ivory, 'marble')
      }
    })
    return
  }
  shell(s, b, 0xf9f8dc, 'mosaic')
  paving(s, x, z, w, d, 'inlay', 0xffeee2, h + 0.011)
  s.at([x, 0, z], long ? (z < 0 ? 0 : Math.PI) : x > 0 ? -half : half, () => {
    const length = long ? w : d,
      width = long ? d : w
    for (const k of sides) {
      const center = (length * 0.5 + 2) * 0.5 * k
      s.box(center, h - 0.061, width * 0.5, length * 0.5 - 2, 0.198, 0.217, ivory, 'marble')
      s.box(center, h - 0.276, width * 0.5, length * 0.5 - 2, 0.188, 0.046, 0x15567c, 'mosaic')
      s.box(center, h - 0.428, width * 0.5, length * 0.5 - 2, 0.072, 0.041, 0x15567c)
    }
    for (const k of sides) {
      s.rod([3.56 * k, 0.581, width * 0.5], [3.56 * k, 0.581, width * 0.5 + 0.041], 0.223, dark, 'metal', 16)
      s.rod(
        [3.56 * k, 0.581, width * 0.5 + 0.044],
        [3.56 * k, 0.581, width * 0.5 + 0.055],
        0.147,
        0x89e9ff,
        'lamp',
        16,
      )
      s.panel(3.56 * k, 0.581, width * 0.5 + 0.061, 1.12, 0.988, 0x65cbea, 'glow')
      s.pool(3.56 * k, 0.571, width * 0.5 + 0.486, 0x52c9ff, 2.77, 2.71)
    }
    if (!long) {
      for (const u of [-4.17, 4.17]) {
        for (const k of sides)
          s.pipe(
            [
              [u + 0.376 * k, h + 0.02, width * 0.5 - 0.474],
              [u + 0.376 * k, h + 0.545, width * 0.5 - 0.301],
              [u + 0.376 * k, h + 0.576, width * 0.5 + 0.09],
              [u + 0.376 * k, h + 0.029, width * 0.5 + 0.266],
              [u + 0.376 * k, 0.133, width * 0.5 + 0.266],
            ],
            0.047,
            0xd9e8f1,
            'metal',
          )
        for (let j = 0; j < 4; j++)
          s.rod(
            [u - 0.352, 0.249 + j * 0.337, width * 0.5 + 0.266],
            [u + 0.352, 0.249 + j * 0.337, width * 0.5 + 0.266],
            0.052,
            0xa9afa7,
            'metal',
          )
      }
    }
  })
}

function poolFloor(s: Stage) {
  paving(s, 0, 0, 19, 11, 'mosaic', 0xf3fff9, 0.012)
  for (const k of sides) {
    s.box(0, 0.009, k * 3.47, 16.74, 0.024, 0.218, 0x143c5a)
    for (const a of sides) {
      s.box(a * 8.322, 0.013, k * 3.47, 0.236, 0.031, 1.583, 0x143c5a)
      s.flat(4.32 * a, 0.018, 4.48 * k, 0.51, 0.49, ivory, 'grate')
    }
  }
  const rand = sequence(22)
  for (let j = 0; j < 42; j++) {
    const x = rand() * 17 - 8.5,
      z = rand() * 9.8 - 4.9
    if (Math.abs(x) < 2 || Math.abs(z) < 2) continue
    s.flat(x, 0.032, z, 1 + rand() * 2.1, 0.793 + rand() * 1.41, 0x9e8565, 'dirt', rand() * 6)
    for (let i = 0; i < 4; i++)
      s.at([x + rand() * 0.65, 0.035, z + rand() * 0.31], rand() * 6, () =>
        s.box(0, 0, 0, 0.065 + rand() * 0.092, 0.025, 0.109, rand() < 0.5 ? 0xd6c8ae : 0x4f8887),
      )
  }
}

function planters(s: Stage) {
  for (const k of sides)
    for (const j of sides) {
      for (const [x, z] of [
        [18.856, 8.621],
        [20.971, 12.38],
        [16.379, 4.655],
        [10.572, 16.257],
      ]) {
        const u = x * k,
          v = z * j
        if (z > 16 && j === -1) continue
        s.rod([u, 0, v], [u, 0.73, v], 0.222, teal, 'marble', 12, 0.366)
        s.ring(u, 0.743, v, 0.336, 0.047, gilding, true, 'brass', 12)
        palm(s, u, v, 0.87, Math.round(u * 61 + v * 7), 0.357, 0.71)
      }
    }
}

function debris(s: Stage) {
  // Dried leaves at the planters and windblown pages by reception.
  const rand = sequence(142)
  for (const [x, z] of [
    [18.84, 8.6],
    [-16.38, -4.65],
    [-10.57, 16.25],
    [16.38, 4.65],
    [10.57, 16.25],
    [-18.86, -8.62],
  ]) {
    s.flat(x, 0.014, z, 1.78, 1.48, 0x322729, 'shade')
    for (let i = 0; i < 14; i++) {
      const dx = rand() * 2.27 - 1.53,
        dz = rand() * 1.98 - 0.94
      if (Math.abs(z + dz) > 9.4 && Math.abs(z + dz) < 14.6 && Math.abs(x + dx) < 18) continue
      s.mesh(
        new T.OctahedronGeometry(0.111)
          .scale(0.4, 0.068, rand() + 0.65)
          .rotateY(i * 2.275)
          .translate(x + dx, 0.019, z + dz),
        [0x61382b, 0x9d6935, 0x7b7431][i % 3],
      )
    }
  }
  for (const [x, z] of [
    [-2.165, 19.633],
    [7.543, 21.576],
    [-8.014, 16.131],
    [14.623, 20.6],
  ]) {
    for (let i = 0; i < 6; i++)
      s.flat(
        x + (rand() - 0.5) * 2.83,
        0.017 + i * 0.002,
        z + (rand() - 0.5) * 1.551,
        0.235,
        0.344,
        i % 3 ? 0xc6b798 : 0x947952,
        'forms',
        rand() * 6.28,
      )
    s.flat(x, 0.011, z, 2.146, 1.125, 0x4b201c, 'dirt', rand())
  }
  // A dislodged life ring and a length of rope in the dry end of the pool.
  s.at([-6.56, 0, 4.174], 0.473, () => {
    s.ring(0, 0.125, 0, 0.356, 0.093, 0xe15a29, true, 'paint', 28)
    for (let i = 0; i < 4; i++)
      s.at([0, 0, 0], i * half, () => {
        s.rod([-0.049, 0.125, 0.351], [0.049, 0.125, 0.351], 0.098, ivory)
      })
    s.flat(0, 0.028, 0, 1.536, 1.392, 0x3d3230, 'shade')
    s.pipe(
      [
        [0.44, 0.094, 0],
        [0.636, 0.042, -0.251],
        [0.937, 0.042, -0.344],
        [1.337, 0.042, -0.247],
        [1.9, 0.042, -0.672],
        [2.049, 0.042, -0.601],
        [2.243, 0.042, -0.183],
      ],
      0.021,
      0xb09b6e,
      'paint',
      4,
      6,
    )
  })
}

export function grand(s: Stage) {
  for (let i = -4; i <= 4; i++)
    for (const z of [-20, -12, -6, 0, 6, 12, 20]) s.lamp(i * 8, z === -20 ? 4.56 : 6.5, z)
  for (const k of sides) {
    s.lamp(0, 4.828, 18.5 * k)
    s.lamp(16 * k, 5.367, 18.5)
    s.lamp(30.7 * k, 4.517, 0)
    s.lamp(0, 2.49, 11.38 * k)
    paving(s, k * 27.59, 0, 13.82, 49, 'carpet', 0xe6ac9d)
    for (const x of [21.12, 26.1, 27.09, 34.01]) s.box(k * x, 0.007, 0, 0.109, 0.018, 49, tarnish, 'brass')
  }
  paving(s, 0, 0, 41.36, 30.7, 'inlay')
  paving(s, 0, 19.925, 41.36, 9.15, 'carpet', 0xeec69b)
  paving(s, 0, -19.925, 41.36, 9.15, 'metal', 0xc0ced0)
  ceiling(s)
  poolFloor(s)
  reception(s)
  planters(s)
  debris(s)
  // The kitchen has its own lowered service ceiling.
  s.box(0, 6.629, -19.986, 39.26, 0.44, 9.016, 0x828c91, 'metal')
  for (let x = -16; x <= 16; x += 4) {
    s.box(x, 6.34, -20.603, 2.216, 0.16, 0.636, dark)
    s.box(x, 6.238, -20.603, 2.106, 0.082, 0.521, 0xdfffff, 'lamp')
    s.pool(x, 3.321, -20.603, 0xbee3ff, 5.26, 2.259)
    s.rod([x, 6.071, -24.47], [x, 6.071, -15.798], 0.132, 0x546372)
  }
  for (const k of sides) s.box(6 * k, 5.352, -23.4, 2.75, 2.146, 1.239, 0xb2bdc1, 'zinc')
  for (const b of s.plan.blocks) {
    if (b.model === 'pier') pier(s, b)
    else if (b.model === 'portal') portal(s, b)
    else if (b.model === 'balustrade') rails(s, b)
    else if (b.model === 'bar') counter(s, b)
    else if (b.model === 'lounger') lounge(s, b)
    else if (b.model === 'coldstore' || b.model === 'island') kitchen(s, b)
    else if (b.up || b.kind === 'deck') {
      if (b.top === balcony) gallery(s, b)
      else if (b.top === rim) baths(s, b)
    } else suiteWalls(s, b)
  }
}
