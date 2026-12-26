import * as T from 'three'
import type { Block } from '../maps/plan.ts'
import { Stage, half, sides } from './stage.ts'
import { dark, gold, orange, steel, fixture, faces, shell, team } from './structure.ts'
import { shaft } from './shaft.ts'
import { louvers, scope, toolkit, sockets, spanner, mat, toolWall } from './workshop.ts'
import { along, bolts, mug, paper, railing, shade, shutter, switchBox, wheel } from './hardware.ts'

const enamel = 0xdb461b,
  rust = 0x98371b,
  copper = 0xc06d42,
  navy = 0x36404e
const cream = 0xffe1b7,
  brass = 0xb38d5a,
  smoke = 0x222933,
  grey = 0x93969b

// Inspection panels occupy the narrow returns between a corner pipe
// and the end of a cooling jacket.
function inspection(s: Stage) {
  s.box(0, 2.244, 0.011, 0.872, 2.263, 0.049, 0x902d15)
  s.box(0, 2.245, 0.052, 0.809, 2.153, 0.047, 0xd7491e)
  s.panel(0, 2.736, 0.084, 0.473, 0.467, 0xffe7c2, 'dial')
  s.panel(0, 1.649, 0.087, 0.483, 0.536, 0xb9b7b4, 'vent')
  for (const a of sides) {
    for (const k of sides)
      s.rod(
        [a * 0.336, 2.25 + k * 0.973, 0.087],
        [a * 0.336, 2.25 + k * 0.973, 0.117],
        0.037,
        brass,
        'paint',
        6,
      )
    s.box(
      a * 0.116,
      2.27,
      0.104,
      0.114,
      0.081,
      0.046,
      a === 1 ? 0xffcf46 : 0x30514a,
      a === 1 ? 'lamp' : 'paint',
    )
  }
}

function hoist(s: Stage, z: number) {
  const h = 6.818,
    rail = 15.54,
    run = s.plan.halfZ - 3.8
  for (const k of sides) {
    s.box(k * rail, h + 0.174, 0, 0.265, 0.259, run * 2, navy)
    for (let j = -4; j <= 4; j++) {
      const v = j * 6.27
      s.box(k * rail, 7.54, v, 0.137, 0.93, 0.183, steel)
      s.box(k * rail, 7.175, v, 0.42, 0.107, 0.313, navy)
    }
    s.box(k * rail, h + 0.045, z, 0.973, 0.297, 1.572, steel)
    s.box(0, h, z + 0.283 * k, rail * 2 + 0.034, 0.41, 0.211, 0xb76a1d)
    for (const a of sides) s.box(0, h + 0.214 * a, z + 0.283 * k, rail * 2 + 0.264, 0.076, 0.289, gold)
    for (let i = -8; i <= 8; i++) s.box(i * 1.86, h, z + 0.391 * k, 0.083, 0.395, 0.103, 0x8b4218)
  }
  // The hook hangs beside the tool trolley, above head height.
  const x = z > 0 ? 4.41 : -2.77
  s.cut(x, h - 0.461, z, 1.63, 0.526, 1.173, 0.085, 0x756245)
  s.box(x, h - 0.491, z, 1.461, 0.252, 1.202, 0xffdfaf, 'hazard')
  for (const k of sides) {
    s.rod([x + k * 0.303, h - 0.672, z], [x + k * 0.127, 4.724, z], 0.022, dark, 'paint', 6)
    s.box(x + k * 0.548, h - 0.769, z, 0.241, 0.077, 0.317, 0xffd28c, 'lamp')
  }
  s.box(x, 4.666, z, 0.431, 0.35, 0.253, 0xb1762a)
  s.pipe(
    [
      [x, 4.52, z],
      [x + 0.043, 4.385, z],
      [x + 0.173, 4.176, z],
      [x + 0.051, 4.039, z],
      [x - 0.144, 4.096, z],
      [x - 0.155, 4.219, z],
    ],
    0.041,
    steel,
  )
  s.pool(x, 5.48, z, 0xffb758, 3.952, 1.878)
}

function fan(s: Stage, x: number, y: number, z: number, r: number) {
  s.at([x, y, z], 0, () => {
    s.rod([0, 0, -0.03], [0, 0, 0.031], r * 1.113, smoke, 'paint', 24)
    s.rod([0, 0, 0.031], [0, 0, 0.048], r, 0x15191d, 'paint', 24)
    s.ring(0, 0, 0.039, r, 0.052 * r, grey, false, 'paint', 28)
    const speed = 1.21 + Math.abs(Math.sin(x * 1.57 + y * 4.853)) * 0.89
    for (let i = 0; i < 7; i++) {
      const vane = new T.PlaneGeometry(1, 1, 2, 4)
      const p = vane.attributes.position
      for (let j = 0; j < p.count; j++) {
        const u = p.getX(j),
          v = p.getY(j) + 0.5
        p.setXYZ(
          j,
          r * (0.205 * v * v + u * (0.167 + 0.156 * v)),
          r * (0.121 + 0.786 * v - u * 0.039),
          0.075 + u * 0.035,
        )
      }
      vane.computeVertexNormals()
      s.rotor(vane.rotateZ((i * Math.PI * 2) / 7), 0x8e918a, speed)
    }
    for (const k of [0.337, 0.545, 0.756, 0.896])
      s.ring(0, 0, 0.105, k * r, 0.014 * r, dark, false, 'paint', 24)
    for (let j = 0; j < 6; j++)
      s.at(
        [0, 0, 0.115],
        0,
        () => {
          s.box(0, r * 0.53, 0, r * 0.032, r * 0.86, 0.032, steel)
        },
        (j * Math.PI) / 3,
      )
    s.rod([0, 0, 0.057], [0, 0, 0.135], r * 0.221, grey, 'paint', 14)
    s.rod([0, 0, 0.135], [0, 0, 0.153], r * 0.126, navy, 'paint', 8)
    bolts(s, 0, 0, 0.044, 1.065 * r, 12, r * 0.036, 0xb6b2a7)
  })
}

function flange(s: Stage, y: number, r: number, h: number, tint: number, n: number) {
  s.rod([0, y - h * 0.5, 0], [0, y + h * 0.5, 0], r, tint, 'paint', 32)
  s.ring(0, y + h * 0.371, 0, r, 0.029, 0xffab62, true, 'paint', 32)
  for (let j = 0; j < n; j++) {
    const angle = ((j + 0.5) * 2 * Math.PI) / n
    const x = Math.cos(angle) * (r - 0.176),
      z = Math.sin(angle) * (r - 0.176)
    s.rod([x, y + h * 0.5, z], [x, y + h * 0.5 + 0.041, z], 0.122, smoke, 'paint', 10)
    s.rod([x, y + h * 0.5 + 0.042, z], [x, y + h * 0.5 + 0.133, z], 0.087, grey, 'paint', 6)
  }
}

// The rotor runs behind fixed cage bars in the gap between two collars.
// It uses the same clock and vertex motion as the extraction fans.
function spindle(s: Stage) {
  s.rod([0, 4.966, 0], [0, 5.141, 0], 2.117, steel, 'paint', 24)
  s.rod([0, 5.132, 0], [0, 5.572, 0], 1.807, 0x171520, 'paint', 32)
  for (let i = 0; i < 28; i++) {
    s.at([0, 5.351, 0], (i * Math.PI) / 14, () => {
      const vane = new T.BoxGeometry(0.157, 0.375, 0.212)
      s.rotor(vane.rotateZ(0.298).translate(0, 0, 1.929), i % 7 === 0 ? 0xd09752 : 0x8b7162, 1.246, [0, 1, 0])
      if (i % 2 === 0) {
        s.box(0, 0, 2.098, 0.091, 0.448, 0.098, smoke)
        s.box(0, 0.131, 2.137, 0.129, 0.094, 0.089, brass)
      }
    })
  }
  s.rod([0, 5.455, 0], [0, 7.491, 0], 1.906, 0xa8a8a1, 'siding', 24)
  s.rod([0, 7.31, 0], [0, 8, 0], 2.263, navy, 'paint', 24, 2.674)
  for (const y of [7.326, 7.878])
    s.rod([0, y - 0.044, 0], [0, y + 0.062, 0], y < 7.5 ? 2.39 : 2.789, 0x8d553a, 'paint', 32)
  for (let j = 0; j < 16; j++)
    s.at([0, 0, 0], (j * Math.PI) / 8, () => {
      s.beam([0, 7.354, 2.274], [0, 7.869, 2.669], 0.133, steel)
      s.box(0, 7.822, 2.615, 0.274, 0.111, 0.307, smoke)
      s.rod([0, 7.72, 2.639], [0, 7.774, 2.639], 0.073, grey, 'paint', 6)
    })
  for (const k of sides)
    s.at([0, 0, 0], k * half, () => {
      // Two insulated lines feed the heat exchangers behind the galleries.
      for (const a of sides) {
        const u = a * 0.511,
          r = a > 0 ? 0.259 : 0.173,
          color = a > 0 ? 0x854836 : 0x656873
        s.pipe(
          [
            [u, 7.557, 2.177],
            [u, 7.557, 17.217],
            [u, 7.541, 18.093],
            [u, 7.337, 18.567],
            [u, 6.84, 18.826],
            [u, 5.464, 18.826],
          ],
          r,
          color,
          'paint',
          10,
          20,
        )
        for (const z of [2.74, 5.54, 8.54, 11.471, 14.481, 17.52]) {
          s.rod([u, 7.567, z - 0.047], [u, 7.567, z + 0.047], r + 0.073, smoke, 'paint', 10)
          s.rod([u, 7.567, z + 0.044], [u, 7.567, z + 0.073], r + 0.058, 0xba9072, 'paint', 10)
        }
        for (const y of [5.571, 6.342])
          s.rod([u, y - 0.085, 18.826], [u, y + 0.074, 18.826], r + 0.098, steel, 'paint', 10)
        for (const z of [5.518, 8.509, 11.445, 14.465, 17.5])
          s.rod([a * 0.885, 7.197, z], [a * 0.885, 7.973, z], 0.023, steel, 'paint', 5)
      }
      for (const z of [5.518, 8.509, 11.445, 14.465, 17.5]) s.box(0, 7.183, z, 1.913, 0.092, 0.118, steel)
    })
}

// Spindle, cooling jacket and inspection ports sit inside the stepped
// set of solids shared with the simulation.
export function turbine(s: Stage) {
  shaft(s)
  hoist(s, 16.87)
  for (const a of sides) {
    // Removable covers for the instrument lines run to the ends of the
    // core. A row of fasteners marks where each plate can be lifted.
    const z = 15.675 * a
    for (let j = -5; j <= 5; j++) {
      const x = j * 1.834
      s.box(x, 0.006, z, 1.825, 0.012, 0.229, 0x5c5862, 'plate')
      s.box(x, 0.009, z - 0.105, 1.825, 0.009, 0.021, 0x383840)
      for (const t of sides)
        s.rod([x + t * 0.821, 0.013, z], [x + t * 0.821, 0.023, z], 0.033, 0x9b9284, 'paint', 6)
    }
    s.box(0, 0.006, a * 15.806, 20.16, 0.012, 0.034, 0x4d515c)
    for (const t of sides) {
      const u = t * 6.894
      s.flat(u, 0.007, 14.955 * a, 1.712, 1.193, 0x211d2c, 'scuff', a * t * 0.417)
      s.flat(t * 3.17, 0.008, 19.18 * a, 0.176, 3.748, 0x382828, 'tread', 0.156 * a)
      // A covered instrument duct turns towards the switchgear at the
      // corner of the machine. The access lids sit flush with the floor.
      const conduit = t * 5.986
      s.box(conduit, 0.005, a * 11.012, 0.282, 0.012, 9.089, smoke)
      for (let i = 0; i < 6; i++) {
        const v = a * (7.22 + i * 1.516)
        s.box(conduit, 0.012, v, 0.219, 0.007, 1.497, 0x666573, 'plate')
        s.box(conduit, 0.017, v + 0.66 * a, 0.113, 0.006, 0.034, navy)
      }
      s.at([conduit, 0, a * 5.984], t === a ? 0 : half, () => {
        s.box(0, 0.009, 0, 1.124, 0.02, 1.075, smoke)
        // The hatch covers the adjacent panel fasteners. Keep its top
        // above their heads and the vent clear of the lid.
        s.box(0, 0.017, 0, 1.028, 0.012, 0.976, 0x737282, 'plate')
        s.flat(0, 0.027, 0, 0.647, 0.543, 0x44414a, 'grate')
        for (const k of sides) {
          s.box(0, 0.022, k * 0.368, 0.271, 0.012, 0.058, smoke)
          for (const j of sides)
            s.rod([k * 0.438, 0.017, j * 0.401], [k * 0.438, 0.037, j * 0.401], 0.037, brass, 'paint', 6)
        }
      })
    }
    s.box(0, 0.006, a * 5.598, 8.981, 0.012, 0.077, 0xbe8c4b, 'concrete')
    s.box(a * 5.598, 0.006, 0, 0.077, 0.012, 8.981, 0xbe8c4b, 'concrete')
    for (const k of sides) {
      s.beam([a * 5.589, 0.007, k * 4.46], [a * 4.466, 0.007, k * 5.59], 0.058, 0xb18e4d, 0.061)
      s.flat(a * 4.996, 0.005, k * 2.35, 0.89, 1.704, 0x13141c, 'scuff', k * 0.177)
    }
  }
  s.cut(0, 0.323, 0, 8, 0.646, 8, 0.297, smoke, 'plate')
  s.cut(0, 1.915, 0, 7.934, 2.593, 7.934, 0.454, enamel, 'paint', 0.059)
  s.cut(0, 3.246, 0, 7.947, 0.551, 7.947, 0.461, 0xfbe0b5)
  s.cut(0, 3.663, 0, 7.922, 0.293, 7.922, 0.461, enamel)
  // Sloping orange shoulder. Inset the upper edge of the extruded shell.
  const slope = new T.BoxGeometry(7.904, 0.526, 7.904, 5, 1, 5)
  const p = slope.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = p.getY(i) > 0 ? 0.76 : 1
    const corner = Math.abs(p.getX(i)) + Math.abs(p.getZ(i)) > 7.83 ? 0.881 : 1
    p.setX(i, p.getX(i) * a * corner)
    p.setZ(i, p.getZ(i) * a * corner)
  }
  slope.computeVertexNormals()
  s.mesh(slope.translate(0, 4.062, 0), 0xe65726)
  s.rod([0, 4.301, 0], [0, 4.427, 0], 3.012, rust, 'paint', 32)
  flange(s, 4.495, 2.956, 0.187, orange, 24)
  s.rod([0, 4.585, 0], [0, 4.822, 0], 2.543, rust, 'paint', 32)
  flange(s, 4.899, 2.667, 0.185, enamel, 22)
  spindle(s)
  for (const y of [5.055, 5.544, 7.14]) {
    s.rod([0, y, 0], [0, y + 0.114, 0], 2.134, smoke, 'paint', 32)
    s.ring(0, y + 0.093, 0, 2.116, 0.045, copper, true, 'paint', 32)
  }

  for (let i = 0; i < 4; i++)
    s.at([0, 0, 0], i * half, () => {
      // The four projecting arms share a bolted plinth. Adjacent arms
      // alternate between fan covers and access hatches.
      s.cut(0, 0.306, 4.522, 4.212, 0.608, 1.758, 0.172, smoke, 'plate')
      s.cut(0, 2.16, 4.519, 4.156, 3.144, 1.751, 0.19, i % 2 ? enamel : orange, 'paint', 0.081)
      s.cut(0, 3.816, 4.517, 4.126, 0.318, 1.691, 0.174, rust, 'paint', 0.039)
      s.cut(0, 4.011, 4.507, 4.181, 0.163, 1.739, 0.177, orange, 'paint', 0.04)
      s.flat(0, 4.096, 4.422, 2.746, 1.013, 0xc2b5a4, 'grate')
      s.box(0, 0.742, 5.394, 3.697, 0.087, 0.082, 0xa33613)
      for (const a of sides) {
        s.box(a * 1.876, 2.176, 5.371, 0.113, 2.892, 0.142, 0xae3510)
        s.box(a * 1.874, 2.19, 5.453, 0.056, 2.671, 0.022, 0xee6628)
        for (let j = 0; j < 5; j++)
          s.rod(
            [a * 1.88, 1.02 + j * 0.561, 5.465],
            [a * 1.88, 1.02 + j * 0.561, 5.52],
            0.038,
            steel,
            'paint',
            6,
          )
        s.box(a * 3.505, 2.124, 3.968, 0.159, 3.054, 0.136, rust)
        louvers(s, a * 2.811, 1.824, 3.978, 1.018, 1.844)
        s.box(a * 2.811, 2.842, 4.013, 1.232, 0.091, 0.107, 0x722712)
        s.box(a * 2.811, 1.824, 3.969, 1.113, 1.94, 0.019, smoke)
        s.rod([a * 1.701, 4.089, 4.481], [a * 1.701, 4.221, 4.481], 0.107, 0x63301d, 'paint', 6)
        s.at([a * 2.075, 0, 4.626], a * half, () => inspection(s))
        for (const t of [1.464, 2.81]) {
          s.rod([a * t, 0.306, 3.947], [a * t, 0.306, 4.061], 0.073, grey, 'paint', 6)
          s.rod([a * t * 0.578, 0.306, 5.394], [a * t * 0.578, 0.306, 5.452], 0.072, grey, 'paint', 6)
        }
      }
      if (i % 2) {
        for (const a of sides) fan(s, a * 0.873, 2.184, 5.408, 0.743)
        s.box(0, 3.257, 5.386, 3.829, 0.317, 0.059, cream, 'concrete')
        s.box(0, 1.034, 5.434, 2.611, 0.111, 0.095, rust)
      } else {
        s.cut(0, 2.072, 5.412, 3.196, 2.193, 0.149, 0.082, 0x7a250d)
        louvers(s, 0, 2.061, 5.483, 3.003, 1.97)
        for (const k of sides) {
          s.rod([k * 1.683, 1.758, 5.473], [k * 1.683, 2.492, 5.473], 0.038, brass)
          for (const j of [1.767, 2.487]) s.rod([k * 1.683, j, 5.388], [k * 1.683, j, 5.507], 0.045, grey)
        }
        fixture(s, 0, 3.544, 5.379, 1.368, 0xffdf94)
      }
      // A vertical service pipe shields the remaining corner of the square
      // footprint, with a return bend to the collar above.
      s.rod([3.763, 0.04, 3.763], [3.763, 3.771, 3.763], 0.254, 0x7d3728, 'paint', 12)
      for (const y of [0.671, 2.803, 3.527])
        s.rod([3.763, y, 3.763], [3.763, y + 0.144, 3.763], 0.297, steel, 'paint', 12)
      s.pipe(
        [
          [3.763, 3.76, 3.763],
          [3.731, 3.947, 3.731],
          [3.358, 4.03, 3.358],
          [3.149, 3.851, 3.149],
        ],
        0.254,
        0x7d3728,
        'paint',
        12,
      )

      s.at([0, 0, 0], half / 2, () => {
        const y = 6.699
        s.rod([0, 4.916, 1.981], [0, 5.172, 1.981], 0.584, steel, 'paint', 16)
        s.pipe(
          [
            [0, 5.099, 1.981],
            [0, 5.847, 1.981],
            [0, y - 0.216, 1.931],
            [0, y + 0.17, 1.693],
            [0, y + 0.306, 1.19],
          ],
          0.401,
          copper,
          'paint',
          14,
        )
        for (const level of [5.286, 6.139])
          s.rod([0, level, 1.981], [0, level + 0.122, 1.981], 0.452, navy, 'paint', 16)
        s.pool(0, 4.757, 3.584, 0xff813c, 2.481, 1.667)
        s.pool(0, 6.682, 3.254, 0xffc57e, 3.176, 2.232)
        s.rod([0, 5.153, 2.291], [0, 5.153, 2.424], 0.183, navy, 'paint', 10)
        s.panel(0, 5.153, 2.43, 0.269, 0.269, 0xe1dbd1, 'dial')
      })
      s.box(0, 6.183, 1.905, 1.097, 1.181, 0.161, smoke)
      s.panel(0, 6.135, 1.992, 1.055, 1.076, 0xffae6a, 'vent')
      s.box(0, 6.651, 2.02, 0.946, 0.044, 0.061, 0xffab53, 'lamp')
      s.panel(0, 6.633, 2.076, 1.94, 0.837, 0xff8137, 'glow')
      s.pool(0, 6.337, 2.456, 0xfba568, 2.838, 2.921)
      for (const k of sides) {
        s.rod([k * 0.799, 5.066, 1.81], [k * 0.799, 7.496, 1.81], 0.09, brass)
        s.box(k * 0.797, 6.126, 1.82, 0.247, 0.176, 0.244, smoke)
        s.rod([k * 1.277, 5.51, 1.446], [k * 1.277, 7.413, 1.446], 0.08, copper)
      }
    })
}

function cabinet(s: Stage, w: number, d: number, h: number, accent: number) {
  const n = Math.max(1, Math.round(w / 1.142)),
    unit = w / n
  s.box(0, h * 0.494, 0, w - 0.023, h - 0.111, d - 0.063, smoke)
  s.box(0, 0.096, 0, w, 0.192, d, dark)
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * unit - w * 0.5
    s.cut(x, h * 0.511, 0, unit - 0.031, h - 0.193, d - 0.023, 0.038, i % 2 === 0 ? 0x627078 : 0x797f7c)
    s.at([x, 0, 0], 0, () => {
      s.panel(
        0,
        h * 0.671,
        d * 0.5 + 0.006,
        unit - 0.161,
        h * 0.424,
        0xffecd0,
        i % 2 === 0 ? 'controls' : 'breaker',
      )
      s.panel(0, h * 0.241, d * 0.5 + 0.016, unit * 0.589, h * 0.166, 0xb1aca0, 'vent')
      s.box(unit * 0.411, h * 0.35, d * 0.5 + 0.042, 0.036, 0.24, 0.096, 0x393533)
      s.box(0, h - 0.223, d * 0.5 + 0.015, unit - 0.098, 0.087, 0.046, accent)
      s.box(0, h * 0.475, -d * 0.5, unit - 0.156, h - 0.617, 0.063, 0x727975)
      s.panel(0, h * 0.714, -d * 0.5 - 0.04, unit - 0.257, h * 0.179, 0xbebfba, 'vent', Math.PI)
      for (const k of sides) s.box(k * unit * 0.298, h * 0.227, -d * 0.5 - 0.064, 0.074, 0.214, 0.088, brass)
      for (let j = 0; j < 3; j++)
        s.box(
          (j - 1) * unit * 0.135,
          h * 0.392,
          d * 0.5 + 0.041,
          0.064,
          0.068,
          0.042,
          (i + j) % 3 === 0 ? 0x347862 : j === 2 ? 0xfa9b26 : 0x2b2e2b,
          j === 2 ? 'lamp' : 'paint',
        )
    })
  }
  s.box(0, h - 0.058, 0, w, 0.123, d, steel)
  for (const a of sides)
    s.at([(a * w) / 2, 0, 0], a * half, () => {
      s.panel(0, h * 0.672, 0.002, d * 0.614, 0.472, 0xc3bdac, 'vent')
      s.box(0, 0.31, 0.027, d, 0.136, 0.055, 0xe29e40, 'concrete')
      s.rod([-0.31, 0, 0.031], [-0.31, h - 0.311, 0.031], 0.042, navy)
    })
}

function transformer(s: Stage, w: number, d: number, h: number) {
  s.box(0, 0.126, 0, w, 0.25, d, smoke)
  s.cut(0, h * 0.471, 0, w - 0.211, h - 0.566, d - 0.17, 0.146, 0x596445)
  s.cut(0, h - 0.414, 0, w - 0.032, 0.103, d - 0.037, 0.087, 0x53624b)
  s.cut(0, h - 0.528, 0, w, 0.093, d, 0.071, smoke)
  for (const a of sides) {
    for (let j = 0; j < 10; j++) {
      const u = (j / 9 - 0.5) * w * 0.77
      s.box(u, h * 0.445, a * (d * 0.5 - 0.074), 0.061, h - 0.962, 0.221, 0x4d5b40)
      s.box(u, h * 0.445, a * (d * 0.5 + 0.037), 0.048, h - 0.996, 0.018, 0x809074)
    }
    s.at([a * w * 0.5, 0, 0], a * half, () => {
      s.rod([0, 0.23, -0.085], [0, h - 0.47, -0.085], 0.166, 0x404a44, 'paint', 10)
      switchBox(s, 0.104, 1.194, 0.087, 0.578, 0.66, 'dial')
      s.box(0, 0.34, -0.087, d - 0.16, 0.12, 0.23, steel)
    })
    for (const i of [-1, 0, 1]) {
      const x = i * w * 0.29,
        z = a * d * 0.332
      s.rod([x, h - 0.391, z], [x, h - 0.087, z], 0.067, cream)
      for (let j = 0; j < 3; j++)
        s.rod([x, h - 0.348 + j * 0.086, z], [x, h - 0.311 + j * 0.086, z], 0.106, 0xb89e77)
      s.pipe(
        [
          [x, h - 0.11, z],
          [x, h + 0.029, z * 0.72],
          [x, h - 0.076, 0],
        ],
        0.031,
        smoke,
        'paint',
        6,
      )
    }
  }
}

function rack(s: Stage, w: number, d: number, h: number) {
  const n = Math.floor(w / 0.427)
  s.box(0, 0.112, 0, w, 0.224, d, navy)
  s.box(0, h * 0.457, 0, w - 0.231, h * 0.821, d - 0.531, smoke)
  s.box(0, h - 0.084, 0, w, 0.169, d, 0x464d50)
  for (const a of sides) {
    s.at([0, 0, a * (d * 0.5 - 0.209)], a < 0 ? Math.PI : 0, () => {
      for (let j = 0; j < n; j++) {
        const x = ((j + 0.5) / n - 0.5) * w,
          r = (0.431 * w) / n
        const color = j % 3 === 1 ? 0x9c4927 : 0x36717a
        s.rod([x, 0.23, 0], [x, h - 0.638, 0], r, color, 'paint', 12)
        s.rod([x, h - 0.638, 0], [x, h - 0.487, 0], r, color, 'paint', 12, 0.078)
        s.rod([x, h - 0.49, 0], [x, h - 0.292, 0], 0.052, brass)
        s.rod([x, h - 0.864, 0], [x, h - 0.755, 0], r + 0.003, cream, 'paint', 12)
        s.ring(x, h - 0.311, 0, 0.083, 0.014, 0xba4225, true, 'paint', 10)
      }
      for (const u of [0.444, 1.452]) s.box(0, u, 0.212, w, 0.096, 0.065, navy)
      s.pipe(
        [
          [-w * 0.46, 1.261, 0.228],
          [0, 0.968, 0.248],
          [w * 0.46, 1.261, 0.228],
        ],
        0.023,
        steel,
        'paint',
        6,
      )
    })
    s.at([a * w * 0.5, 0, 0], a * half, () => {
      s.box(0, h * 0.5, -0.049, d, h, 0.063, steel, 'plate')
      for (const k of sides) s.box(k * (d / 2 - 0.041), h * 0.5, -0.022, 0.097, h, 0.111, gold)
      s.panel(0, h * 0.71, 0.024, d * 0.427, 0.407, 0xbbd1cc, 'vent')
    })
  }
}

function bench(s: Stage, w: number, d: number, h: number, electrical: boolean) {
  for (const k of sides)
    for (const a of sides)
      s.rod(
        [k * (w / 2 - 0.244), 0.112, a * d * 0.324 - 0.054],
        [k * (w / 2 - 0.244), 0.112, a * d * 0.324 + 0.054],
        0.112,
        smoke,
        'paint',
        10,
      )
  s.cut(0, h * 0.541, 0, w - 0.106, h - 0.246, d - 0.083, 0.078, 0x983029)
  s.cut(0, h - 0.058, 0, w, 0.122, d, 0.057, 0x79746c)
  for (const k of sides) {
    s.at([0, 0, k * d * 0.5], k > 0 ? 0 : Math.PI, () => {
      for (const j of [-1, 0, 1]) {
        s.box(j * 0.998, h * 0.518, -0.011, 0.944, h - 0.383, 0.054, 0x762826)
        for (let i = 0; i < 4; i++) {
          if (!electrical && j === 1 && i === 2 && k === 1) continue
          s.box(j * 0.998, 0.312 + i * 0.154, 0.024, 0.913, 0.133, 0.05, 0xba3b24)
          s.box(j * 0.998, 0.34 + i * 0.154, 0.073, 0.623, 0.03, 0.049, 0xc8b69d)
        }
      }
    })
  }
  if (electrical) {
    s.at([-0.947, h, -0.082], -0.075, () => scope(s))
    paper(s, 0.231, h, -0.067, -0.282)
    spanner(s, 1.059, h, -0.36, 0.481)
  } else {
    s.at([-0.991, h, -0.034], 0.106, () => toolkit(s))
    sockets(s)
    spanner(s, -0.314, h, 0.271, -0.37)
    spanner(s, -0.177, h, -0.173, 0.318)
    paper(s, 0.207, h + 0.022, 0.018, -0.282)
  }
  mug(s, 0.512, h, -0.201, 0xced8c4)
  for (let i = 0; i < 2; i++) s.ring(0.998, h + 0.024 + i * 0.044, 0.043, 0.245, 0.022, dark, true)
  s.pipe(
    [
      [0.952, h + 0.094, 0.26],
      [0.619, h + 0.044, 0.335],
      [0.073, h + 0.035, 0.472],
      [-0.037, h + 0.042, 0.623],
      [-0.079, h - 0.038, 0.752],
      [-0.091, h - 0.311, 0.822],
      [-0.123, 0.061, 0.866],
      [0.317, 0.028, 1.191],
      [0.652, 0.026, 0.887],
    ],
    0.022,
    dark,
    'paint',
    6,
    36,
  )
  s.rod([0.649, 0.029, 0.882], [0.674, 0.029, 0.771], 0.032, 0xb9ae92)
}

export function machine(s: Stage, b: Block) {
  along(
    s,
    b,
    (w, d, h) => {
      switch (b.model) {
        case 'bottles':
          rack(s, w, d, h)
          break
        case 'bench':
          bench(s, w, d, h, b.z > 0)
          break
        case 'transformer':
          transformer(s, w, d, h)
          break
        default:
          cabinet(s, w, d, h, b.z > 0 ? gold : enamel)
      }
      shade(s, 0, 0, w * 1.54, d * 1.7)
      s.flat(w * 0.432, 0.006, d * 0.438, 1.116, 0.977, 0x1d1f1b, 'scuff', 0.867)
    },
    b.w > b.d ? b.z > 0 : b.x > 0,
  )
}

function pressureLine(s: Stage, x: number, h: number, y: number, tint: number) {
  s.rod([x, 0, 0.057], [x, h, 0.057], 0.141, tint, 'paint', 12)
  for (const u of [0.171, h - 0.16, y + 0.584]) {
    s.rod([x, u - 0.084, 0.057], [x, u + 0.084, 0.057], 0.198, steel, 'paint', 12)
    s.rod([x, u - 0.017, 0.057], [x, u + 0.019, 0.057], 0.202, brass, 'paint', 12)
  }
  s.rod([x, y, 0.081], [x, y, 0.211], 0.173, smoke, 'paint', 12)
  wheel(s, x, y, 0.242, 0.234, 0xb7421e, 5)
}

// Fit working hardware to the painted backplate. Switch positions and
// active lamps vary from panel to panel along the wall.
function meters(s: Stage, u: number, w: number, index: number) {
  s.panel(u, 1.842, 0.177, w, 1.434, 0xfff1d3, 'controls')
  for (const j of [-1, 0, 1]) {
    const x = u + w * (j * 0.248 + 0.005),
      on = (j + index) % 3 !== 0
    s.box(x, 1.88, 0.184, w * 0.094, 0.109, 0.034, 0x22231f)
    s.mesh(
      new T.BoxGeometry(w * 0.047, 0.096, 0.044).rotateX(on ? 0.498 : -0.498).translate(x, 1.885, 0.217),
      on ? 0xb8bcad : 0x666351,
    )
    s.rod([x, 2.065, 0.176], [x, 2.065, 0.217], w * 0.025, on ? 0xffb64b : 0x927441, on ? 'lamp' : 'paint', 8)
  }
  for (const a of sides) {
    const x = u + w * 0.433
    s.rod([x, 1.837 + a * 0.32, 0.185], [x, 1.837 + a * 0.32 + 0.221, 0.185], 0.021, 0x78604c)
  }
}

function bankOfMeters(s: Stage, l: number, h: number, accent: number) {
  const count = Math.max(2, Math.floor(l / 1.136))
  mat(s, l)
  s.box(0, 1.467, 0.069, l, 2.933, 0.118, 0x393d35)
  for (let i = 0; i < count; i++) {
    const w = l / count,
      u = ((i + 0.5) / count - 0.5) * l
    s.box(u, 1.48, 0.129, w - 0.063, 2.734, 0.083, 0x5d674d)
    if (i % 4 === 1) s.panel(u, 1.842, 0.177, w - 0.146, 1.434, 0xfdeac4, 'breaker')
    else meters(s, u, w - 0.146, i)
    s.panel(u, 0.671, 0.177, w - 0.282, 0.464, 0xdcdcd1, 'vent')
    s.box(u, 2.701, 0.187, w - 0.159, 0.079, 0.038, accent)
    for (const a of sides) {
      const x = u + a * 0.091
      s.pipe(
        [
          [x, 2.832, 0.079],
          [x, 3.109, 0.037],
          [x + a * 0.049, 3.31, 0.031],
          [x + a * 0.049, h, 0.033],
        ],
        0.034,
        steel,
        'paint',
        6,
        6,
      )
    }
  }
  s.box(0, 2.936, 0.147, l + 0.044, 0.112, 0.214, smoke)
  fixture(s, 0, 3.166, 0.141, 1.571)
}

function hallWall(s: Stage, b: Block) {
  const { top: h } = b
  const axial = b.x !== 0
  shell(s, b, 0xb8b5c2)
  faces(
    s,
    b,
    l => {
      const bays = 2 * Math.round(l / 12.75),
        pitch = l / bays
      s.box(0, 0.237, 0.018, l, 0.474, 0.044, steel)
      for (let i = 0; i < bays; i++) {
        const u = l * ((i + 0.5) / bays - 0.5)
        s.box(u, h - 1.525, 0.056, pitch - 0.547, 2.166, 0.112, smoke)
        s.tile(u, h - 1.531, 0.119, pitch - 0.774, 1.981, i % 3 ? 0x969bff : 0x6b78d1, 'glass', 3)
        const centre = Math.abs(i + 0.5 - bays / 2)
        if (centre < 1) s.panel(u, h - 1.371, 0.175, pitch, 5.811, 0x465dec, 'glow')
        for (const k of sides)
          s.box(u + (k * (pitch - 0.774)) / 6, h - 1.531, 0.152, 0.091, 2.031, 0.089, smoke)
        s.box(u, h - 2.611, 0.107, pitch - 0.391, 0.143, 0.198, steel)
        s.box(u + pitch * 0.5, h * 0.5, 0.039, 0.351, h, 0.162, 0x82858f, 'concrete')
        s.pool(u, h - 1.59, 1.924, 0x3c5bff, 4.844, 2.321)
        if (Math.abs(u) > (axial ? 24 : 12)) continue
        if (axial && centre < 1) {
          shutter(s, u, 0, 0.062, 5.129, 3.734, 0x6a707c)
          fixture(s, u, 4.118, 0.139, 1.681, 0x94bcff)
        } else if (i % 2 === 0) {
          s.at([u, 0, 0], 0, () => bankOfMeters(s, pitch * 0.672, 4.865, 0xce9627))
        } else {
          s.at([u, 0, 0], 0, () => {
            for (const a of sides) pressureLine(s, 1.547 * a, 5.199, 1.472, a < 0 ? 0xb87246 : 0x745140)
            fan(s, 0, 2.188, 0.046, 1.035)
            fixture(s, 0, 3.728, 0.108, 1.316, 0xc8ddff)
          })
        }
      }
      for (const y of [4.813, 5.183]) {
        s.rod([-l / 2, y, 0.091], [l / 2, y, 0.091], 0.124, copper, 'paint', 12)
        for (let u = -l / 2 + 0.474; u < l / 2; u += 3.431)
          s.rod([u, y, 0.091], [u + 0.105, y, 0.091], 0.157, navy)
      }
    },
    true,
  )
}

export function plantWall(s: Stage, b: Block) {
  if (b.kind === 'edge') return hallWall(s, b)
  const { w, d, x, z, top: h } = b
  const occupied = h === 8
  shell(s, b, occupied ? 0x978e85 : 0xb9b6b0)
  s.box(x, 0.267, z, w + 0.043, 0.534, d + 0.043, navy)
  s.box(x, h - 0.114, z, w + 0.057, 0.229, d + 0.057, steel)
  faces(s, b, (l, k, across) => {
    const outward = (across ? z : x) * k > 0
    if (occupied) {
      if (outward || l < 2.65) return
      s.box(0, 4.542, 0.035, l, 0.23, 0.123, 0x726b65)
      if (l >= 4) {
        s.tile(0, 6.23, 0.042, l - 0.356, 1.79, 0x7b6b5c, 'brick', Math.ceil(l / 2.85), 1)
        if (Math.abs(z) < 21 && x * z > 0) {
          toolWall(s, 0)
          fixture(s, 0, 3.044, 0.114, 1.874)
          mat(s, 3.174)
          s.panel(-0.856, 3.83, 0.035, 1.524, 1.109, 0x492513, 'leak')
        } else if (z > 0) bankOfMeters(s, l - 0.738, 4.642, copper)
        else {
          const doors = Math.ceil(l / 6.8)
          for (let i = 0; i < doors; i++)
            shutter(s, l * ((i + 0.5) / doors - 0.5), 0, 0.023, l / doors - 0.528, 3.88, 0x748287)
        }
      } else {
        pressureLine(s, -0.593, 4.677, 1.131, copper)
        pressureLine(s, 0.047, 4.677, 1.513, 0x94432b)
        switchBox(s, 0.866, 1.782, 0.068, 0.748, 0.822)
        fixture(s, 0.469, 3.662, 0.124, 1.281)
      }
      return
    }
    if (l < 3.24) {
      s.box(0, 0.283, 0.037, l - 0.036, 0.18, 0.035, 0xe9c781, 'hazard')
      s.box(0, h - 0.39, 0.019, l, 0.163, 0.046, z === 0 ? team(x) : orange)
      if (l > 1.54) {
        s.panel(0, 1.938, 0.041, l * 0.766, 1.099, 0xbac4c0, 'vent')
        s.box(0, 1.323, 0.051, l * 0.83, 0.061, 0.102, smoke)
      }
      return
    }
    const middle = x === 0 || z === 0
    const accent = z === 0 ? team(x) : z < 0 ? copper : gold
    if (middle && (z === 0 ? x * k > 0 : z * k < 0)) {
      bankOfMeters(s, l - 0.624, h - 0.101, accent)
      if (h > 4.228) s.tile(0, h - 0.763, 0.097, l - 0.648, 0.716, 0xc7d0da, 'vent', 2)
    } else if ((!outward || h < 4.221) && (z * x <= 0 || x === 0)) {
      const r = Math.min(0.97, l * 0.238)
      fan(s, 0, 1.933, 0.054, r)
      for (const a of sides) pressureLine(s, (l * 0.5 - 0.401) * a, h - 0.172, 1.358, copper)
      s.box(0, h - 0.412, 0.017, l, 0.219, 0.083, accent)
    } else {
      s.box(0, h * 0.464, 0.022, l - 0.331, h * 0.795, 0.081, 0x797b81, 'plate')
      switchBox(s, 0.578, 1.534, 0.099, 1.171, 1.382, 'controls', 0x475e56)
      s.rod([-0.55, 0.44, 0.141], [-0.55, h - 0.483, 0.141], 0.054, copper)
      s.rod([-0.724, 0.44, 0.141], [-0.724, h - 0.483, 0.141], 0.038, brass)
      s.box(-0.64, h - 0.463, 0.106, 0.413, 0.301, 0.22, smoke)
      s.pipe(
        [
          [-0.731, 0.486, 0.14],
          [-0.76, 0.248, 0.129],
          [-0.559, 0.178, 0.134],
          [-0.074, 0.377, 0.139],
          [0.287, 0.914, 0.104],
        ],
        0.033,
        smoke,
      )
      s.panel(0.524, h - 0.948, 0.116, 1.378, 0.766, 0xccc8bd, 'vent')
    }
  })
  if (h < 7 && Math.abs(z) > 4 && d > w) {
    for (const a of sides) {
      const u = x + a * w * 0.213
      s.rod([u, h, z], [u, 7.872, z], 0.24, navy, 'paint', 12)
      for (const at of [h, 6.044, 7.586]) s.rod([u, at, z], [u, at + 0.126, z], 0.302, copper, 'paint', 12)
    }
  }
}

// Upper and lower walkways share structural dimensions. The lower light
// fixtures clear a standing player, including the jump under the gallery.
export function gallery(s: Stage, b: Block) {
  if (b.kind === 'cover') {
    along(s, b, (w, d, h) => {
      s.box(0, 0.219, 0, w, 0.441, d, steel, 'plate')
      s.box(0, 0.471, 0, w, 0.078, d + 0.021, 0x878578)
      railing(s, 0, 0.411, 0, w - 0.172, h - 0.458, 0xdc9d31)
      for (const k of sides) s.box(0, 0.113, k * d * 0.5, w, 0.133, 0.027, 0xf2d186, 'hazard')
    })
  } else if (!b.bottom) {
    shell(s, b, 0xc8c2b9)
    s.box(b.x, 0.228, b.z, b.w + 0.035, 0.456, b.d + 0.032, 0xfed280, 'hazard')
    s.box(b.x, b.top - 0.184, b.z, b.w + 0.065, 0.351, b.d + 0.064, navy)
    for (const k of sides) {
      const x = b.x + k * (b.w * 0.5 - 0.183)
      s.box(x, b.top / 2, b.z, 0.201, b.top, b.d + 0.092, steel)
    }
  } else {
    const { x, z, w, d, bottom, top } = b
    shell(s, b, 0xd5ddf1, 'grate')
    const count = Math.floor((d / 2 - 1.35) / 1.5)
    const span = (d / 2 - 1.55) / count
    for (const k of sides) {
      s.box(x + k * w * 0.5, top - 0.158, z, 0.123, 0.331, d, steel)
      s.box(x + k * (w / 2 - 0.103), top + 0.006, z, 0.129, 0.012, d, 0xbb8532)
      // The tray is recessed in the slab, with the bundled cables and
      // its saddles just visible from the passage below.
      const u = x + k * (w / 2 - 0.326)
      s.box(u, bottom + 0.009, z, 0.378, 0.071, d, smoke)
      for (const j of [-1, 0, 1])
        s.rod(
          [u + 0.091 * j, bottom - 0.037, z - d / 2],
          [u + 0.091 * j, bottom - 0.037, z + d / 2],
          0.035,
          j === 0 ? 0xa95729 : 0x4c5364,
          'paint',
          6,
        )
      for (let j = -count; j <= count; j++) s.box(u, bottom - 0.084, z + span * j, 0.382, 0.038, 0.079, grey)
    }
    for (let j = -count; j <= count; j++) {
      const v = z + j * span
      s.box(x, top + 0.005, v, w - 0.241, 0.012, 0.069, steel)
      if (j < count) {
        const g = new T.BoxGeometry(0.062, 0.014, Math.hypot(w - 0.434, span))
        g.rotateY((j % 2 ? 1 : -1) * Math.atan2(w - 0.434, span)).translate(x, top + 0.012, v + span / 2)
        s.mesh(g, 0x9098a2)
      }
      s.box(x, bottom + 0.039, v, w, 0.097, 0.119, navy)
      if (j % 2 === 0) {
        s.box(x, bottom - 0.023, v, 1.866, 0.092, 0.31, smoke)
        s.box(x, bottom - 0.079, v, 1.646, 0.025, 0.221, 0xc3defe, 'lamp')
        s.mesh(
          new T.PlaneGeometry(4.35, 2.22).rotateX(half).translate(x, bottom - 0.098, v),
          0xbbdaff,
          'glow',
          false,
          undefined,
          true,
        )
        s.pool(x, bottom - 0.554, v, 0xd9eaff, 3.453, 2.475)
      }
    }
  }
}
