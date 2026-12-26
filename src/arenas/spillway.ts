import * as T from 'three'
import type { Block } from '../maps/plan.ts'
import { Stage, sides, half } from './stage.ts'
import { faces, fixture, shell, team, steel, gold, dark } from './structure.ts'
import { along, bolts, railing, shade, switchBox, wheel } from './hardware.ts'
import { sequence } from './weathering.ts'
import { flood } from './flow.ts'
import { returns, lifeRing, ladder, runoff } from './drainage.ts'
import { pines } from './exteriors.ts'
import { debris, plant as tuft, stone } from './outdoors.ts'

const rust = 0xaf522b,
  copper = 0xdb7744,
  oxide = 0x507270,
  sea = 0x9accbf
const iron = 0x273638

// Only two bays are spilling. A curved sheet follows the steel sill
// before dropping into the lower reservoir behind the basin wall.
function release(s: Stage, x: number, w: number) {
  s.box(x, 12.433, -6.877, 5.816, 5.497, 0.337, 0x303d42)
  // The raised intake slides up its two guides before the apron floods.
  s.mechanism('gate', () => {
    s.box(x, 14.86, -6.334, 5.24, 2.72, 0.264, 0x678e89)
    for (let i = 0; i < 5; i++) s.box(x, 13.595 + i * 0.587, -6.145, 5.27, 0.119, 0.166, steel)
    for (const a of sides) {
      s.box(x + a * 1.648, 14.884, -6.141, 0.176, 2.674, 0.215, oxide)
      s.beam([x, 13.73, -6.098], [x + a * 1.624, 16.061, -6.098], 0.164, 0x90aaa1)
    }
    s.box(x, 13.543, -6.028, 5.23, 0.222, 0.201, copper)
  })
  s.rod([x, 19.628, -6.387], [x, 20.143, -6.387], 0.233, 0xff500e, 'warning', 10)
  for (const a of sides) {
    s.box(x + a * 2.779, 12.131, -6.516, 0.189, 6.357, 0.361, steel)
    s.box(x + a * 2.667, 14.876, -6.523, 0.286, 0.458, 0.475, oxide)
  }
  s.box(x, 13.466, -6.327, 5.51, 0.15, 0.694, steel)
  s.box(x, 12.643, -6.479, w + 0.218, 0.172, 0.94, 0x707c76)
  const surface = new T.PlaneGeometry(1, 1, 12, 18)
  const { position: p, uv } = surface.attributes
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i) - 0.5,
      t = 1 - uv.getY(i)
    const spray = Math.sin(u * 16 + x + t * 6) * 0.082 + Math.cos(u * 19 - t * 3) * 0.124
    p.setXYZ(
      i,
      x + w * (u * (1 + 0.193 * t) + 0.064 * spray),
      13.56 - 10.62 * t * t,
      -6.651 + 4.165 * t + spray,
    )
  }
  surface.computeVertexNormals()
  // A bright top lip and a second, broken curtain behind the main fall.
  const veil = surface.clone()
  const v = veil.attributes.position
  for (let i = 0; i < v.count; i++) {
    const t = 1 - veil.attributes.uv.getY(i)
    v.setXYZ(
      i,
      x + (v.getX(i) - x) * (1.03 + 0.075 * t),
      v.getY(i) - 0.064,
      v.getZ(i) - 0.83 * t + 0.17 * Math.sin(v.getX(i) * 7 + t * 3),
    )
  }
  s.mesh(surface, 0xc6dae3, 'fall', false, undefined, true)
  s.mesh(veil, 0x7999a2, 'fall', false, undefined, true)
  // Paired hoists wind the gate cables onto a steel drum at the crest.
  for (const a of sides) {
    const u = x + a * 2.431
    s.box(u, 18.513, -6.339, 0.471, 1.489, 1.137, 0x734937)
    s.rod([u - a * 0.827, 18.943, -6.163], [u, 18.943, -6.163], 0.368, rust, 'paint', 10)
    s.rod([u - a * 0.443, 18.944, -6.167], [u - a * 0.159, 18.944, -6.167], 0.399, dark)
    s.rod([u - a * 0.271, 18.943, -5.783], [u - a * 0.271, 13.736, -6.205], 0.058, dark, 'paint', 5)
  }
  s.rod([x - 2, 18.943, -6.163], [x + 2, 18.943, -6.163], 0.136, steel)
  s.box(x, 19.494, -6.466, 5.986, 0.259, 1.819, 0x92512e)
}

function headhouse(s: Stage, x: number) {
  s.at([x, 0, -5.44], 0, () => {
    const center = x === 0
    s.box(0, 14.57, 0, 3.19, 13.49, 3.19, 0xc3c0b6, 'concrete')
    s.box(0, 21.34, 0, 3.45, 0.25, 3.51, steel)
    // Cantilevered control room at the middle pier with a service walk
    // running beneath its windows. The two end towers house the stairs.
    const w = center ? 6.721 : 3.837
    s.box(0, 18.009, 2.191, w, 0.304, 2.082, 0x727973)
    railing(s, 0, 18.148, 3.198, w, 0.918, 0x5d635e)
    for (const a of sides) {
      s.beam([1.173 * a, 16.234, 1.516], [a * (w * 0.5 - 0.318), 17.931, 3.071], 0.28, steel)
      s.box(a * 1.272, 12.736, 1.632, 0.164, 10.171, 0.154, 0x878980)
      s.rod([a * 1.19, 8, 1.758], [a * 1.19, 17.891, 1.758], 0.112, 0x927661)
      for (const y of [10, 13, 16]) s.box(a * 1.19, y, 1.724, 0.336, 0.207, 0.389, 0x666b67)
    }
    s.box(0, 15.276, 1.627, 1.686, 2.431, 0.147, 0x373c40)
    s.tile(0, 15.294, 1.712, 1.509, 2.213, 0x9c9a99, 'vent', 1, 2)
    for (let j = -2; j <= 2; j++) s.box(0, 15.29 + j * 0.416, 1.773, 1.614, 0.139, 0.228, 0x8b8884)
    if (center) {
      s.box(0, 19.641, 1.022, 6.336, 2.988, 2.56, 0x65685f, 'plate')
      for (let j = -2; j <= 2; j++) {
        s.panel(j * 1.208, 19.921, 2.318, 1.107, 1.592, 0xd6c5a6, 'amber')
        s.box(j * 1.208, 19.623, 2.372, 1.21, 0.08, 0.131, steel)
      }
      s.box(0, 21.216, 0.877, 6.866, 0.297, 3.542, 0x47372d)
      s.box(0, 18.681, 2.314, 6.297, 0.39, 0.201, 0xb87342)
      s.rod([0, 21.49, 0], [0, 24.612, 0], 0.056, steel)
      for (const y of [22.075, 23.349]) s.rod([-0.817, y, 0], [0.817, y, 0], 0.034, dark, 'paint', 5)
      s.rod([0, 24.6, 0], [0, 24.869, 0], 0.135, 0xff5734, 'beacon')
    } else {
      s.box(0, 19.72, 1.648, 0.984, 2.279, 0.129, dark)
      s.panel(0, 19.72, 1.737, 0.814, 2.031, 0x789aa7, 'glass')
      s.box(0, 20.911, 1.782, 1.348, 0.165, 0.561, rust)
    }
  })
}

// Railings and seams frame the high silhouette far beyond the playable
// basin. Only the upstream side has the full dam. The other is a plant.
function dam(s: Stage) {
  s.box(0, 9, -10, 80, 18, 6, 0xb9bcb9, 'concrete')
  for (let i = -4; i <= 4; i++) {
    const x = i * 8
    s.tile(x, 10.44, -6.982, 7.97, 15.1, 0xa2a39e, 'floodwall', 2)
    for (const a of sides) {
      s.beam([x + a * 3.44, 2, -4.58], [x + a * 3.44, 18.26, -6.81], 0.91, 0xa3abae, 1.34)
      s.box(x + a * 3.44, 18.178, -6.57, 1.142, 0.39, 1.65, steel)
    }
    if (i === -1 || i === 2) release(s, x, i < 0 ? 4.963 : 3.628)
    if (i % 3 === 0) headhouse(s, x)
    for (const y of [15.49, 16.948]) s.box(x, y, -6.89, 7.396, 0.156, 0.231, 0x71797c)
  }
  s.box(0, 17.96, -6.985, 80, 0.421, 0.803, 0x414a52)
  railing(s, 0, 18.14, -6.67, 79, 0.95, 0x47515f)
}
function plant(s: Stage) {
  s.box(0, 5.5, -7.84, 58, 11, 8.42, 0xb1b4b6, 'concrete')
  s.box(0, 11, -7.84, 58.51, 0.41, 9, steel)
  for (let i = -4; i <= 4; i++) {
    s.tile(i * 6, 9.09, -3.606, 5.546, 2.5, 0x87a6ac, 'glass', 2)
    s.box(i * 6, 7.728, -3.57, 5.827, 0.231, 0.422, 0x424a47)
    if (i > 0) continue
    const x = i * 3.7 - 4.2,
      y = 14.9 + (i % 2) * 1.29
    s.rod([x, 10.67, -6], [x, y, -6], 0.751, 0xcac2ad, 'paint', 12, 0.62)
    s.rod([x, y - 0.81, -6], [x, y - 0.36, -6], 0.68, rust, 'paint', 12)
    s.rod([x, y - 0.1, -6], [x, y + 0.188, -6], 0.711, steel, 'paint', 12)
  }
  for (const k of sides) {
    const x = k * 25.4
    s.box(x, 13.1, -6.9, 2.19, 4.27, 1.46, 0xc0c1af, 'concrete')
    for (let j = 0; j < 3; j++)
      s.rod([x + (j - 1) * 0.576, 14.94, -6.9], [x + (j - 1) * 0.576, 16, -6.9], 0.164, dark)
    if (k === 1) continue
    for (const v of [-0.6, 0, 0.6])
      s.pipe(
        [
          [x + v, 16, -6.9],
          [0, 13.21 + v * 0.52, -7.03],
          [-x + v, 16, -6.9],
        ],
        0.033,
        dark,
        'paint',
        5,
        13,
      )
  }
}

// Catch basins at the joint between the gravel and the lower slab.
// Overflow stains spread down the concrete, with silt on the uphill lip.
function catchBasins(s: Stage, k: number) {
  const random = sequence(k * 743)
  const z = k * 15
  const spacing = (2 * s.plan.halfX) / 19
  for (let j = -9; j <= 9; j++) {
    const x = j * spacing
    if (!j) continue
    s.box(x, 0.006, z, spacing - 0.022, 0.012, 0.152, 0x6c6861, 'concrete')
    s.flat(x, 0.016, z, 5.493, 1.622 + random() * 0.639, 0x433624, 'dirt', k * (0.142 - random() * 0.286))
    if (Math.abs(j) % 2 === 1) continue
    const u = x + 0.412 * k
    s.box(u, 0.014, z, 1.451, 0.026, 0.737, 0x464948)
    s.flat(u, 0.028, z, 1.323, 0.612, 0xc5b99e, 'grate')
    for (const a of sides) {
      s.box(u + a * 0.241, 0.031, z, 0.033, 0.016, 0.698, 0x614f3c)
      s.flat(u + a * 0.24, 0.016, z - k * 0.839, 0.766, 2.421, 0x353723, 'dirt', 0.161 * a)
    }
    s.flat(u + 0.366, 0.036, z + 0.258 * k, 1.613, 0.592, 0x948568, 'rubble', 0.142 * k)
  }
}

export function spillway(s: Stage) {
  const { halfX: X, halfZ: Z } = s.plan
  returns(s)
  flood(s)
  // A trench drain bisects the basin. Removable grate sections sit in
  // paired rusted channels and become a smaller pipe under the sluices.
  s.box(0, 0.006, 0, 2 * X, 0.012, 1.13, 0x8f8a80, 'grate')
  for (const k of sides) {
    catchBasins(s, k)
    s.box(0, 0.009, k * 0.615, X * 2, 0.017, 0.123, 0x65554f)
    s.box(0, 0.014, k * 0.575, X * 2, 0.009, 0.036, 0x2f3033)
    for (let j = -Math.floor(X / 2); j <= X / 2; j++) {
      const u = j * 2
      s.rod([u, 0.017, k * 0.628], [u, 0.024, k * 0.628], 0.038, 0xa1978a, 'paint', 6)
      if (k < 0) s.box(u, 0.014, 0, 0.055, 0.01, 1.13, 0x342928)
    }
    pines(s, 0, k * Z, X + 2)
    const r = sequence(k * 8371)
    for (let j = 0; j <= (2 * X) / 3; j++) {
      const x = -X + 3 * j + r() * 0.69
      const height = 5.6 + 1.85 * Math.sin(x * 0.246 + k * 3) + r() * 1.95
      stone(s, x, 1.87, k * (Z + 5.21), 6.6 + r() * 3.82, 2 * height, 6.79, 0xa6aca9)
      if (j % 3 === 1) stone(s, x - 1.17, 1.6, k * (Z + 3.652), 4.82, 7.851, 4.354, 0xb3b6b4)
      if (r() < 0.61) tuft(s, x, k * (Z + 0.502), 0.64 + r() * 0.77, 4.767, true)
      for (let n = 0; n < 2; n++) {
        const u = x + r() - 0.5,
          v = k * (Z - 0.132 - r() * 0.224)
        if (Math.abs(u) > X - 0.487) continue
        if (n === 0) debris(s, u, v, 1.43 + r() * 0.68, r() * 0.53)
        if (r() > 0.26) tuft(s, u, v, 0.231 + r() * 0.338)
      }
    }
    for (const a of sides) {
      const x = 18.87 * k,
        z = a * 10.82
      tuft(s, x + 0.46 * k, z + 0.641 * a, 0.431)
      debris(s, x + 0.224 * k, z + 0.448 * a, 1.837, a)
    }
    s.at([k * X, 0, 0], -k * half, () => (k > 0 ? dam(s) : plant(s)))
  }
}

// Screw gate with clear guides, twin threaded rams, adjustable rollers and
// a lifting beam. Gate leaves are individual steel channels.
function sluice(s: Stage, w: number, h: number, tint: number) {
  const r = w * 0.356,
    step = (h - 0.442) / 6
  s.box(0, h * 0.5, 0.04, w, h, 0.078, 0x1e292b)
  // Each lower leaf passes in front of the fixed upper slats. The
  // slotted trash rack behind it remains a solid backstop for players.
  for (let j = -11; j <= 11; j++) s.box(j * 0.218, 0.874, 0.076, 0.047, 1.707, 0.057, 0x516563)
  for (let i = 0; i < 6; i++) {
    const y = (i + 0.5) * step + 0.082
    const panel = () => {
      s.box(0, y, 0.093, w - 0.421, step - 0.033, 0.083, sea, 'patina')
      s.box(0, y + step * 0.351, 0.169, w - 0.282, 0.087, 0.103, oxide)
      s.box(0, y - step * 0.459, 0.139, w - 0.29, 0.065, 0.051, 0x354a4b)
      for (const k of sides) {
        s.rod([k * r, y, 0.21], [k * r, y, 0.245], 0.048, 0xb59870, 'paint', 6)
        s.rod([k * w * 0.434, y, 0.21], [k * w * 0.434, y, 0.244], 0.037, 0x866f51, 'paint', 6)
      }
    }
    if (i < 3) s.mechanism('gate', () => s.at([0, 0, 0.154], 0, panel))
    else panel()
  }
  for (const k of sides) {
    s.box(k * (w / 2 - 0.08), h * 0.5, 0.119, 0.22, h, 0.225, tint)
    s.box(k * w * 0.433, h * 0.467, 0.165, 0.103, h * 0.904, 0.121, 0x68827f)
    s.box(k * r, h * 0.4, 0.16, 0.153, h * 0.761, 0.138, 0x435351)
    s.rod([k * r, h * 0.731, 0.184], [k * r, h + 0.323, 0.184], 0.073, 0xc0b497)
    s.box(k * r, h + 0.042, 0.156, 0.381, 0.345, 0.362, iron)
    s.rod([k * r, h + 0.205, 0.163], [k * r, h + 0.447, 0.163], 0.162, tint)
    s.box(k * r, h * 0.758, 0.171, 0.355, 0.229, 0.197, steel)
    // Bearing blocks and grease fittings bring the threaded lift clear
    // of the face of the upper channels.
    for (let i = 0; i < 7; i++) {
      const y = h - 0.228 - i * 0.106
      s.rod([k * r, y, 0.184], [k * r, y + 0.024, 0.184], 0.096, 0xbca776, 'paint', 8)
    }
    s.rod([k * r, h + 0.044, 0.241], [k * r, h + 0.044, 0.395], 0.139, 0x222f34, 'paint', 16)
    s.rod([k * r, h + 0.044, 0.396], [k * r, h + 0.044, 0.431], 0.061, 0xcc9e5b, 'paint', 8)
    s.pipe(
      [
        [k * r, h + 0.318, 0.124],
        [k * r * 0.947, h + 0.677, 0.195],
        [k * 0.923, h + 0.529, 0.102],
        [k * 0.443, h + 0.087, 0.075],
      ],
      0.033,
      iron,
      'paint',
      6,
    )
  }
  s.box(0, h - 0.198, 0.151, w + 0.267, 0.341, 0.235, iron)
  s.box(0, h - 0.107, 0.2, w + 0.325, 0.086, 0.31, oxide)
  s.box(0, 0.043, 0.172, w, 0.086, 0.078, dark)
  for (const k of sides) {
    s.box(k * 2.557, h - 0.279, 0.356, 0.411, 0.465, 0.201, iron)
    s.rod([k * 2.557, h - 0.279, 0.458], [k * 2.557, h - 0.279, 0.586], 0.166, 0xff550e, 'warning', 16)
  }
  fixture(s, 0, h - 0.183, 0.266, 1.54)
  s.box(0, h + 0.026, 0.08, 1.357, 0.258, 0.213, iron)
  s.box(0, h + 0.045, 0.194, 0.672, 0.153, 0.043, 0x763b22)
  for (const a of [-1, 0, 1])
    s.rod(
      [a * 0.194, h + 0.042, 0.207],
      [a * 0.194, h + 0.042, 0.237],
      0.054,
      a === 1 ? 0xffac5a : 0x443b2b,
      a === 1 ? 'lamp' : 'paint',
      10,
    )
  s.mechanism('gate', () =>
    s.at([0, 0, 0.154], 0, () => {
      s.box(0, 0.141, 0.202, w - 0.372, 0.177, 0.104, copper)
      s.box(0, 0.211, 0.224, w - 0.37, 0.06, 0.134, steel)
      for (const a of sides) {
        const u = a * w * 0.296
        s.box(u, 0.548, 0.203, 0.359, 0.347, 0.054, 0x324949)
        s.rod([u, 0.561, 0.223], [u, 0.561, 0.273], 0.116, 0x8e6652, 'paint', 14)
        s.rod([u, 0.561, 0.271], [u, 0.561, 0.296], 0.057, 0x9b957b, 'paint', 6)
      }
    }),
  )
}

function outlet(s: Stage, x: number, y: number, r: number, flow = 0) {
  if (flow) s.at([x, 0, 0], 0, () => runoff(s, y, r, flow))
  s.at([x, y, 0.033], 0, () => {
    s.rod([0, 0, 0], [0, 0, 0.08], r * 1.117, 0x777164, 'concrete', 28)
    s.rod([0, 0, 0.084], [0, 0, 0.107], r * 0.952, 0x070b0f, 'paint', 28)
    s.ring(0, 0, 0.086, r * 0.755, 0.021, 0x2e3536, false, 'paint', 24)
    for (let j = -5; j <= 5; j++) {
      const u = (r * j) / 6,
        v = Math.sqrt(r * r - u * u)
      s.rod([u, -v, 0.148], [u, v, 0.148], 0.034, 0x4b4d47, 'paint', 6)
    }
    s.box(0, 0, 0.16, 1.908 * r, 0.105, 0.057, 0x676157)
    s.ring(0, 0, 0.119, r, 0.059 * r, 0x895039, false, 'paint', 28)
    bolts(s, 0, 0, 0.105 + r * 0.059, r, 14, 0.048, 0xb89768)
    s.panel(0, -r * 1.187, 0.021, r * 1.173, r * 0.382, 0x425330, 'leak')
  })
}

// Around the pipe elbow, the large flange and the pressure gauge are
// mounted high. At body height only the shallow side of the pipe shows.
function riser(s: Stage, x: number, h: number, r = 0.25) {
  s.at([x, 0, 0], 0, () => {
    const y = h - 0.612,
      z = 0.234 - r * 1.137
    s.rod([0, 0, z], [0, y, z], r, copper, 'paint', 14)
    s.pipe(
      [
        [0, y - 0.07, z],
        [0, y + 0.162, z + 0.061],
        [0, y + 0.377, 0.153],
        [0, y + 0.576, 0.155],
        [0, y + 0.654, -0.23],
      ],
      r,
      copper,
      'paint',
      12,
    )
    s.rod([0, y + 0.647, -r], [0, y + 0.647, 0.083], r * 1.394, 0x85452f, 'paint', 16)
    bolts(s, 0, y + 0.647, 0.081, r * 1.236, 10, 0.036, 0xa78962)
    for (const t of [0.094, y * 0.413, y - 0.182]) {
      s.rod([0, t, z], [0, t + 0.151, z], r * 1.203, iron, 'paint', 12)
      s.rod([0, t + 0.066, z], [0, t + 0.093, z], r * 1.231, 0xac9c7b, 'paint', 12)
    }
    s.panel(0, y - 0.152, 0.012, r * 4.6, 1.85, 0x69371e, 'leak')
    s.box(0, 0.036, 0, r * 2.88, 0.072, 0.595, 0x595b53)
    shade(s, 0, 0.038, r * 5.5, r * 4.2)
  })
}

function staff(s: Stage, x: number) {
  s.box(x, 1.787, 0.045, 0.248, 3.574, 0.036, 0xe9e0b8)
  for (let i = 0; i < 35; i++) {
    const l = i % 5 === 0 ? 0.204 : 0.115
    s.box(x - 0.113 + l * 0.5, 0.087 + i * 0.099, 0.067, l, 0.048, 0.012, i % 10 < 5 ? 0x353732 : 0xb1352c)
  }
}

function retaining(s: Stage, b: Block) {
  const { d, w, x, z, top: h } = b
  const bank = z !== 0
  const height = b.opening?.sill ?? h
  shell(s, { ...b, top: height }, 0xdad6c9, 'floodwall')
  s.box(x, height - 0.135, z, w + 0.052, 0.286, d + 0.052, 0xb5b3a7, 'concrete')
  faces(
    s,
    b,
    l => {
      const count = bank ? 15 : 9
      for (let i = 0; i < count; i++) {
        const u = l * ((i + 0.5) / count - 0.5)
        if (i > 0) {
          s.box(u - l / (2 * count), height * 0.49, 0.032, 0.124, height - 0.2, 0.084, 0x858178, 'concrete')
          s.panel(u - l / (2 * count) + 0.144, height * 0.693, 0.016, 1.28, height * 0.526, 0x68341b, 'leak')
        }
        if (bank) {
          s.box(u, 2.095, 0.013, l / count - 0.005, 0.269, 0.018, 0xc27534, 'concrete')
          if (i % 3 === 1) {
            outlet(s, u, 1.762, 1.286, i === Math.floor(count / 2) ? Math.sign(z) : 0)
            if (i === Math.floor(count / 2)) staff(s, u + 1.822)
          }
        }
      }
      if (bank) {
        railing(s, 0, height, -0.41, l - 0.269, 1.098, 0x615d59)
        for (const k of sides) {
          lifeRing(s, k < 0 ? -7.715 : 28.27, 1.633)
          ladder(s, k < 0 ? -27.24 : 6.461, height)
          s.at([k * 19.12, 0, 0.067], 0, () => switchBox(s, 0, 1.56, 0.034, 0.786, 0.873))
        }
        for (const a of sides) {
          riser(s, a * 11.594, 3.717, 0.311)
          for (const y of [3.84, 4.156]) {
            s.rod([a * 11.68, y, 0.068], [a * (s.plan.halfX - 0.022), y, 0.068], 0.128, rust)
            for (const u of [13, 18, 23, 28, 33, 38, 40])
              s.rod([a * u, y, 0.068], [a * (u + 0.103), y, 0.068], 0.176, 0x7f7060)
          }
        }
      } else {
        for (const a of sides) {
          for (const u of [11.42, 20.12]) s.at([a * u, 0, 0], 0, () => sluice(s, 6.281, 5.771, oxide))
          ladder(s, a * 15.68, h)
          lifeRing(s, a * 24.65, 1.55)
          riser(s, a * 5.55, 5.943, 0.396)
          staff(s, a * 7.16)
        }
        outlet(s, 0, 2.58, 2.183)
        for (const a of sides) fixture(s, 3.67 * a, 4.718, 0.07, 1.52)
        railing(s, 0, h, -0.4, l - 0.1, 1.047, 0x697070)
      }
    },
    true,
  )
}

function crest(s: Stage, b: Block) {
  // Low concrete wall with cast lifting eyes, ferrules and the remnants
  // of a stripe used to judge the height of water in the basin.
  const { x, z, w, d, top: h } = b
  shell(s, { ...b, top: h - 0.083 }, 0xede5d4, 'floodwall')
  s.cut(x, h - 0.067, z, w + 0.018, 0.131, d + 0.018, 0.062, 0xd0c8b7, 'concrete')
  along(s, b, (l, depth) => {
    for (const a of sides) {
      s.box(0, 0.791, a * depth * 0.5, l, 0.116, 0.016, 0xd49338, 'concrete')
      s.ring(a * l * 0.345, h - 0.024, 0, 0.073, 0.016, 0x7c5436, false, 'paint', 12)
      for (const k of sides)
        s.rod(
          [k * l * 0.323, 0.511, a * depth * 0.5],
          [k * l * 0.323, 0.511, a * (depth * 0.5 + 0.015)],
          0.044,
          0x4a463e,
        )
    }
  })
}

function portable(s: Stage, w: number, d: number, h: number, reverse: boolean) {
  const color = reverse ? 0xd0a843 : 0x75a89b
  s.cut(0, 0.163, 0, w, 0.325, d, 0.12, iron)
  s.cut(0, h * 0.585, 0, w - 0.167, h - 0.318, d - 0.174, 0.059, color)
  s.cut(0, h - 0.063, 0, w - 0.076, 0.131, d - 0.098, 0.097, 0x464b43)
  for (const k of sides) {
    s.at([0, 0, k * d * 0.5], k < 0 ? Math.PI : 0, () => {
      s.panel(-w * 0.174, h * 0.581, -0.081, w * 0.448, 0.48, 0xb0a38f, 'vent')
      s.box(w * 0.181, h * 0.591, -0.079, w * 0.277, h * 0.456, 0.054, 0x48463d)
      s.panel(w * 0.181, h * 0.591, -0.047, w * 0.25, h * 0.405, 0xf7e3c5, k === 1 ? 'controls' : 'breaker')
      for (const a of sides) s.box(a * (w / 2 - 0.125), h * 0.5, -0.04, 0.101, h - 0.178, 0.087, steel)
      s.box(0, 0.238, 0.006, w - 0.268, 0.092, 0.016, 0x958461)
    })
    s.at([(k * w) / 2, 0, 0], k * half, () => {
      s.panel(0, h * 0.575, -0.078, d * 0.684, h * 0.466, 0xd4cbc3, 'vent')
      s.box(0, h * 0.327, -0.018, d * 0.813, 0.069, 0.112, 0x625942)
    })
    for (const a of sides) {
      s.box(k * w * 0.316, h - 0.01, a * d * 0.323, 0.212, 0.069, 0.212, 0xa37d50)
    }
  }
  s.flat(0, h + 0.004, 0, w * 0.572, d * 0.762, 0xc3bbaa, 'grate')
  s.pipe(
    [
      [-w * 0.2, 0.239, d * 0.5],
      [-w * 0.24, 0.046, d * 0.5 + 0.165],
      [-0.06, 0.031, d * 0.5 + 0.456],
      [w * 0.273, 0.029, d * 0.5 + 0.29],
      [w * 0.36, 0.091, d * 0.5],
    ],
    0.037,
    0x373128,
  )
}

function motor(s: Stage, w: number, d: number, h: number) {
  const r = h * 0.334,
    y = h * 0.587
  s.cut(0, 0.159, 0, w, 0.317, d, 0.071, 0x766758, 'plate')
  s.cut(0, y - 0.058, 0, w - 0.162, h - 0.425, d - 0.353, 0.078, 0x36413f)
  for (const k of sides) {
    s.at([k * w * 0.215, 0, 0], 0, () => {
      s.rod([0, y, -d * 0.464], [0, y, d * 0.455], r, sea, 'patina', 16)
      for (let j = 0; j < 9; j++) {
        s.rod([0, y, -0.514 + j * 0.117], [0, y, -0.486 + j * 0.117], r + 0.049, 0x688583, 'paint', 12)
      }
      for (const side of sides)
        s.at([0, y, side * (d / 2 - 0.147)], side === 1 ? 0 : Math.PI, () => {
          s.rod([0, 0, -0.142], [0, 0, 0.078], r * 1.074, iron, 'paint', 16)
          s.rod([0, 0, 0.081], [0, 0, 0.091], r * 0.809, 0x887869, 'paint', 16)
          s.rod([0, 0, 0.088], [0, 0, 0.153], r * 0.504, oxide, 'paint', 12)
          bolts(s, 0, 0, 0.081, r * 0.912, 8, 0.032, 0xb7ab91)
          if (side < 0 || k < 0) wheel(s, 0, 0, 0.222, r * 0.434, 0xd44422, 4)
          else s.panel(0, 0, 0.155, r * 0.747, r * 0.747, 0xffffff, 'dial')
        })
    })
  }
  s.cut(0, h - 0.138, 0, 0.421, 0.235, d * 0.813, 0.063, copper)
  s.flat(0, h - 0.017, 0, 0.412, d * 0.582, 0xffdbb5, 'vent')
}

// A temporary pump on the gravel bank has a second delivery line running
// to a small sump. Keep the hoses flat where the path runs over them.
function sump(s: Stage) {
  s.flat(2.387, 0.007, -0.457, 1.13, 1.027, 0x544f4c, 'grate')
  for (const a of sides) {
    s.box(2.387 + a * 0.59, 0.014, -0.457, 0.066, 0.028, 1.159, 0x675b46)
    s.box(2.387, 0.014, -0.457 + a * 0.541, 1.129, 0.028, 0.062, 0x675b46)
  }
  s.rod([1.118, 0.408, -0.221], [1.31, 0.408, -0.221], 0.107, steel)
  s.rod([1.273, 0.408, -0.221], [1.342, 0.408, -0.221], 0.127, 0xb59548)
  s.pipe(
    [
      [1.304, 0.411, -0.221],
      [1.53, 0.358, -0.04],
      [1.645, 0.067, 0.495],
      [2.15, 0.048, 0.85],
      [2.773, 0.048, 0.43],
      [2.677, 0.05, -0.275],
      [2.385, 0.058, -0.593],
    ],
    0.052,
    0x252729,
  )
  s.rod([2.347, 0.055, -0.61], [2.455, 0.055, -0.521], 0.079, 0xbb9f6e)
  s.flat(2.268, 0.004, 0.39, 3.016, 2.13, 0x292820, 'scuff', -0.37)
  for (const k of sides) {
    const r = k === 1 ? 0.39 : 0.314
    s.ring(0.126, 1.221, -0.1, r, 0.032, 0x293031, true)
  }
  s.pipe(
    [
      [0.075, 1.239, -0.504],
      [-0.368, 1.209, -0.548],
      [-0.744, 1.204, -0.257],
      [-0.599, 1.21, 0.36],
      [-0.82, 1.21, 0.586],
    ],
    0.033,
    0x343734,
  )
}

export function basinCover(s: Stage, b: Block) {
  if (b.bottom > 0) return parapet(s, b)
  if (b.model === 'barrier') return crest(s, b)
  along(
    s,
    b,
    (w, d, h) => {
      if (b.model === 'pump' || b.model === 'sump') portable(s, w, d, h, b.z < 0)
      else motor(s, w, d, h)
      if (b.model === 'sump') sump(s)
    },
    b.z > 0,
  )
}
function parapet(s: Stage, b: Block) {
  along(s, b, (l, d, h) => {
    s.box(0, 0.239, 0, l, 0.478, d, oxide, 'patina')
    s.box(0, 0.082, 0, l + 0.024, 0.164, d + 0.056, iron)
    s.box(0, 0.489, 0, l + 0.036, 0.073, d + 0.031, 0x91a398)
    railing(s, 0, 0.454, 0, l - 0.133, h - 0.498)
    for (const a of sides) s.box(0, 0.341, (a * d) / 2, l - 0.089, 0.053, 0.035, 0x634634)
  })
}

function plumbing(s: Stage, w: number, h: number) {
  const a = w * 0.248
  for (const k of sides) {
    riser(s, k * a, h - 0.711, 0.17)
    s.rod([k * a, 1.383, 0.08], [k * a, 1.383, 0.23], 0.162, iron)
    wheel(s, k * a, 1.383, 0.269, 0.231, k > 0 ? 0xbd381d : 0xc47822)
    s.box(k * a, 2.027, 0.164, 0.431, 0.432, 0.162, iron)
    s.panel(k * a, 2.027, 0.251, 0.406, 0.406, 0xfff6df, 'dial')
    s.ring(k * a, 2.027, 0.256, 0.195, 0.021, 0x9c8d79, false, 'paint', 20)
    s.box(k * a, 1.718, 0.132, 0.406, 0.113, 0.211, 0x534131)
  }
  switchBox(s, 0, 1.635, 0.066, 0.641, 0.788)
  for (const u of [-0.101, 0.101]) s.rod([u, 0, 0.047], [u, 1.431, 0.047], 0.044, steel)
  fixture(s, 0, h - 0.432, 0.016, 1.29)
}

export function basinWall(s: Stage, b: Block) {
  const { x, z, w, d, top: h, kind } = b
  if (kind === 'edge') return retaining(s, b)
  shell(s, b, 0xe9e4d5, 'floodwall')
  s.cut(x, h - 0.126, z, w + 0.072, 0.261, d + 0.072, 0.115, 0xb7b5a9, 'concrete')
  const lock = z === 0
  const long = Math.max(w, d)
  faces(s, b, (l, k, across) => {
    const inward = (across ? z : x) * k < 0
    if (lock && l === long && inward && h >= 5) {
      // Keep the threaded gate the same width and use the extra concrete
      // for the ladder, water staff and service fittings.
      sluice(s, 5.72, h - 0.427, team(x))
      ladder(s, -l * 0.387, h)
      staff(s, l * 0.376)
      lifeRing(s, l * 0.444, 1.43)
      return
    }
    if (l === long && long >= 4 && !across && !inward) {
      if (x * z > 0 || (z === 0 && x < 0)) plumbing(s, l, h)
      else {
        outlet(s, 0, h * 0.436, Math.min(l, h, 3.96) * 0.362, z !== 0 && l > 6 ? k : 0)
        if (l > 5) staff(s, -l * 0.393)
      }
    } else if (l === long && z !== 0 && l >= 5 && across && inward) {
      if (z < 0) outlet(s, 0, h * 0.417, 1.481, k)
      else plumbing(s, l, h)
    } else {
      if (h > 3 && !across && x * z < 0 && inward && l >= 3.9) {
        s.panel(0, h * 0.511, 0.067, 1.52, 1.83, 0xe5ebd6, 'vent')
        s.box(0, h * 0.511, 0.023, 1.641, 1.962, 0.075, iron)
        fixture(s, 0, h - 0.415, 0.011, 1.24)
      } else {
        const color = lock ? team(x) : 0xc68032
        s.box(0, 1.727, 0.008, l, 0.295, 0.019, color, 'concrete')
        if (l < 3.3) {
          if (z === 0 || l < 2.65)
            for (const a of sides) {
              const u = a * (l / 2 - 0.163)
              s.box(u, 0.966, 0.041, 0.221, 1.512, 0.087, 0x464b47)
              s.box(u, 1.74, 0.034, 0.245, 0.112, 0.107, oxide)
              if (z === 0 || x * z > 0) s.box(u, 0.951, 0.089, 0.192, 1.338, 0.018, 0xffdec0, 'hazard')
              else for (const v of [0.446, 1.272]) s.box(u, v, 0.09, 0.216, 0.177, 0.023, 0xffbd51)
              for (const v of [0.265, 1.652]) s.rod([u, v, 0.054], [u, v, 0.13], 0.041, 0x88755c, 'paint', 6)
            }
          if (!inward && l > 1.8 && h >= 3.94) {
            s.box(0, h - 0.655, 0.024, l * 0.753, 0.687, 0.084, 0x454842)
            s.tile(0, h - 0.655, 0.072, l * 0.697, 0.598, 0x9b8e70, 'vent')
          }
          if (inward || x * z > 0) s.panel(l * 0.19, h * 0.683, 0.022, l * 0.59, h * 0.423, 0x753415, 'leak')
        } else {
          s.box(l * 0.277, h / 2, 0.012, 0.08, h - 0.025, 0.026, 0x747068, 'concrete')
          if (inward && l >= 5) {
            staff(s, -l * 0.327)
            if (z * x > 0 && h > 4.26) ladder(s, l * 0.097, h)
            else if (h > 4.2) lifeRing(s, 0.128, 1.627)
          }
        }
      }
    }
  })
  if (!lock && h > 4.3) {
    // Cast caps interrupt the flat cap line on the taller gate housings.
    for (const a of sides) {
      const u = x + (w > d ? a * w * 0.37 : 0),
        v = z + (d > w ? a * d * 0.39 : 0)
      s.box(u, h + 0.069, v, 0.511, 0.143, 0.488, 0x65675f, 'concrete')
      s.at([u, h + 0.176, v], d > w ? half : 0, () =>
        s.ring(0, 0, 0, 0.142, 0.031, 0x66544b, false, 'paint', 16),
      )
    }
  }
  if (z !== 0 && long >= 5) {
    const lidW = Math.min(w - 0.33, 2.485),
      lidD = Math.min(d - 0.431, 2.96)
    s.cut(x, h + 0.076, z, lidW, 0.136, lidD, 0.118, 0x526061)
    s.flat(x, h + 0.151, z, lidW - 0.19, lidD - 0.264, 0xa3b6b1, 'grate')
    for (const a of sides) s.box(x + a * lidW * 0.286, h + 0.162, z, 0.055, 0.047, lidD, steel)
  }
  if (lock && h > 4.7) {
    for (const a of sides) {
      s.rod([x, h, z + a * 1.831], [x, h + 0.8, z + a * 1.831], 0.241, iron, 'paint', 12)
      s.rod([x, h + 0.672, z + a * 1.831], [x, h + 0.843, z + a * 1.831], 0.333, copper, 'paint', 12)
    }
    s.box(x, h + 0.129, z, 0.841, 0.272, 4.629, 0x65716e, 'patina')
  }
}

function pier(s: Stage, b: Block) {
  const { w, d, x, z, top: h } = b
  s.box(x, 0.398, z, w, 0.796, d, 0xd6cbb7, 'floodwall')
  s.box(x, 0.845, z, w + 0.049, 0.124, d + 0.027, iron)
  s.box(x, h - 0.137, z, w, 0.274, d, iron)
  // The dark backing closes the truss visually just as it is in collision.
  s.box(x, h * 0.601, z, w - 0.124, h - 0.823, d - 0.23, 0x26332e, 'plate')
  s.at([x, 0, z], half, () => {
    for (const k of sides) {
      s.at([0, 0, k * w * 0.5], k > 0 ? 0 : Math.PI, () => {
        s.box(0, 1.822, -0.047, d - 0.141, 1.908, 0.058, 0x6b8981, 'patina')
        for (const t of sides) {
          s.beam([t * (d / 2 - 0.134), 0.881, 0], [t * (d / 2 - 0.145), 2.787, 0], 0.146, oxide, 0.135)
          s.beam(
            [t * (d / 2 - 0.284), 0.898, 0.007],
            [-t * (d / 2 - 0.193), 2.766, 0.007],
            0.144,
            t > 0 ? 0x547774 : 0x405554,
            0.076,
          )
        }
        s.box(0, 0.997, 0.017, d, 0.144, 0.08, 0x78908b)
        for (const a of sides)
          for (const j of [0.975, 2.755]) {
            s.rod(
              [a * (d / 2 - 0.158), j, 0.073],
              [a * (d / 2 - 0.158), j, 0.112],
              0.047,
              0xb09b80,
              'paint',
              6,
            )
          }
      })
    }
  })
}

export function basinPlatform(s: Stage, b: Block) {
  const { x, z, w, d, top: h, bottom, up } = b
  if (!bottom && !up) return pier(s, b)
  shell(s, b, 0x8f928a, up ? 'plate' : 'metal')
  if (up) {
    // Both sides of the ramp are plated, with a battered concrete footing,
    // an inclined stringer and shallow anti-slip bars across the slope.
    s.at([x, 0, z], up === 'S' ? 0 : Math.PI, () => {
      for (const k of sides) {
        const u = k * w * 0.5
        s.beam([u, 0.013, -d * 0.5], [u, h - 0.057, d * 0.5], 0.121, oxide, 0.189)
        s.beam([u - k * 0.126, 0.01, -d * 0.5], [u - k * 0.126, h + 0.01, d * 0.5], 0.11, gold, 0.024)
        s.box(u, 0.117, 0.338, 0.097, 0.233, d - 0.676, iron)
        for (let j = 1; j <= 5; j++) {
          const y = (j / 6) * h - 0.117,
            v = d * (j / 6 - 0.5)
          s.box(u, y / 2, v, 0.123, y, 0.121, 0x3f5e61)
          s.rod([u, y - 0.288, v], [u + 0.097 * k, y - 0.288, v], 0.05, 0xbc9e75, 'paint', 6)
        }
      }
      const bars = Math.round(d / 0.407)
      for (let i = 1; i < bars; i++)
        s.box(0, (h * i) / bars + 0.006, d * (i / bars - 0.5), w - 0.428, 0.029, 0.058, 0x76746c)
      s.box(0, 0.021, -d * 0.5, w, 0.034, 0.102, steel)
    })
    return
  }
  // Girder webs, splices and flanges are offset from the actual bridge,
  // keeping the full running width clear.
  const dh = h - bottom
  // Break the long run of diamond plate into replaceable sections.
  // Runoff exits through pairs of slot drains beside the kick plates.
  for (let i = -2; i <= 2; i++) {
    const v = z + (i * (d - 0.254)) / 4
    s.box(x, h + 0.005, v, w - 0.502, 0.011, 0.152, iron)
    for (const k of sides) {
      s.box(x, h + 0.012, v + k * 0.047, w - 0.505, 0.013, 0.046, 0x788581)
      for (const t of sides) {
        const u = x + k * (w / 2 - 0.584)
        s.rod([u, h + 0.011, v + t * 0.047], [u, h + 0.031, v + t * 0.047], 0.037, 0xb4a484, 'paint', 6)
      }
      if (i === 2) continue
      const u = x + k * (w / 2 - 0.719),
        drain = v + (d - 0.254) / 8
      s.box(u, h + 0.005, drain, 0.387, 0.012, 1.082, iron)
      s.flat(u, h + 0.013, drain, 0.335, 1.031, 0x889894, 'grate')
      s.flat(u - k * 0.179, h + 0.007, drain + 0.09 * k, 1.393, 2.141, 0x392717, 'dirt', k * 0.243)
    }
  }
  for (const k of sides) {
    s.at([x + (k * w) / 2, bottom, z], half * k, () => {
      s.tile(0, dh / 2, 0.011, d, dh + 0.038, 0x7b9993, 'patina', Math.round(d / 2.6), 0.31)
      for (const a of [0, dh]) s.box(0, a, 0.038, d, 0.061, 0.128, 0x435960)
      for (let j = -8; j <= 8; j++) {
        const u = (j * d) / 17
        s.box(u, dh / 2, 0.062, 0.088, dh, 0.121, 0x42605e)
        for (const a of sides)
          s.rod([u, 0.18 + a * 0.102, 0.114], [u, 0.18 + a * 0.102, 0.142], 0.029, 0x978674, 'paint', 6)
      }
      for (const t of sides) {
        const u = t * 11.325
        s.box(u, -0.056, 0.064, 0.478, 0.766, 0.091, 0x93a29d, 'patina')
        for (const a of sides)
          for (let i = 0; i < 4; i++)
            s.rod(
              [u + a * 0.132, 0.181 - 0.159 * i, 0.109],
              [u + a * 0.132, 0.181 - 0.159 * i, 0.139],
              0.043,
              0x796f62,
              'paint',
              6,
            )
      }
    })
    s.box(x + k * (w / 2 - 0.147), h + 0.006, z, 0.124, 0.012, d, 0xce8629)
    s.box(x + k * (w / 2 - 0.405), bottom - 0.019, z, 0.226, 0.046, d, 0x344849)
    if (k === 1)
      for (let u = -6; u <= 6; u++) {
        const v = z + (u * d) / 14
        s.box(x, bottom - 0.028, v, w - 0.075, 0.067, 0.124, iron)
      }
    s.box(k * 1.62, bottom - 0.055, 0, 0.137, 0.082, d, oxide)
    s.rod([k * 2.286, bottom - 0.068, -d / 2], [k * 2.286, bottom - 0.068, d / 2], 0.043, rust)
    const y = bottom - 0.087
    for (const v of [d / 7, (2 * d) / 7]) {
      s.box(0, y, k * v, 1.775, 0.109, 0.314, iron)
      s.box(0, y - 0.069, k * v, 1.478, 0.041, 0.19, 0xffefbe, 'lamp')
      s.mesh(
        new T.PlaneGeometry(4, 2.5).rotateX(half).translate(0, y - 0.104, k * v),
        0xffda94,
        'glow',
        false,
        undefined,
        true,
      )
      s.pool(0, y - 0.571, k * v, 0xffd897, 3.872, 1.74)
    }
  }
}
