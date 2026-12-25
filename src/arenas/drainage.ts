import * as T from 'three'
import { Stage, half, sides, type XYZ } from './stage.ts'
import { dark, steel } from './structure.ts'
import { shade } from './hardware.ts'
import { debris, plant } from './outdoors.ts'
import { sequence } from './weathering.ts'

const orange = 0xd96b26,
  grey = 0x596b68,
  rust = 0x8d492f

// Low water still seeps through a few intake grilles. Both ribbons land
// at the centre of the same wet patch, just ahead of the trash rack.
export function runoff(s: Stage, y: number, r: number, side: number) {
  const offset = r * 0.093 * side
  for (const k of sides) {
    const strip = new T.PlaneGeometry(1, 1, 4, 10)
    const { position: p, uv } = strip.attributes
    const width = r * (k < 0 ? 0.105 : 0.062)
    for (let j = 0; j < p.count; j++) {
      const t = 1 - uv.getY(j),
        u = uv.getX(j) - 0.5
      p.setXYZ(
        j,
        offset + k * r * 0.052 + u * width * (1 + 0.413 * t) + side * t * 0.027,
        (y - r * 0.825) * (1 - t * t),
        0.117 + 0.455 * t + 0.044 * u * u,
      )
    }
    strip.computeVertexNormals()
    s.mesh(strip, k < 0 ? 0x94aeb8 : 0xb0d7dc, 'fall', false, undefined, true)
  }
  s.flat(offset, 0.025, 0.572, 2.29, 1.71, 0xffffff, 'ripples')
  // Drift collects in the lee of the grate, beneath the old waterline.
  const rand = sequence(y + r * 83 + side * 17)
  const u = -side * r * 0.652
  debris(s, u, 0.278, 1.84, side * 0.238)
  plant(s, u, 0.201, 0.34)
  for (let i = 0; i < 8; i++) {
    const x = u + (rand() - 0.5) * 0.711,
      h = 0.017 + rand() * 0.072,
      z = 0.184 + rand() * 0.218
    const a: XYZ = [x - side * 0.196, h, z],
      b: XYZ = [x + side * (0.149 + rand() * 0.53), 0.032, z + 0.219 * rand()]
    s.rod(a, b, 0.015 + rand() * 0.027, i % 2 ? 0x5c4b37 : 0x937046, 'wood', 5, 0.011)
    if (i % 3 === 0) s.rod(a, [x, h + 0.073, z + 0.143], 0.015, 0x795234, 'wood', 5, 0.005)
  }
}

// The return lines bridge a pair of concrete abutments. Flange collars,
// feet and the smaller pipe follow one route above the outside lane.
export function returns(s: Stage) {
  for (const k of sides)
    s.at([0, 0, 0], k < 0 ? Math.PI : 0, () => {
      const large = k > 0 ? 0xdb752d : 0x7baba0
      // The two elbows land on the centre housing and the bank abutment.
      const startX = 16.25,
        startZ = 11.42,
        endX = 21.76,
        endZ = 18.34
      const dx = endX - startX,
        dz = endZ - startZ,
        angle = Math.atan2(dx, dz)
      for (const i of [0, 1]) {
        const offset = i * 0.61,
          h = 5.917 - 0.066 * i,
          r = i === 0 ? 0.273 : 0.139
        const points: XYZ[] = [
          [startX - 0.174 + offset, 4.613, startZ - 0.605],
          [startX - 0.174 + offset, 5.401, startZ - 0.605],
          [startX - 0.134 + offset, 5.779, startZ - 0.328],
          [startX + offset, h, startZ],
          [endX + offset, h, endZ],
          [endX + 0.229 + offset, 5.778, endZ + 0.422],
          [endX + 0.291 + offset, 5.319, endZ + 0.608],
          [endX + 0.291 + offset, 4.382, endZ + 0.608],
        ]
        s.pipe(points, r, i ? grey : large, 'paint', 12, 31)
        for (const j of [0, 7]) {
          const [x, y, z] = points[j]
          s.rod([x, y, z], [x, y + 0.214, z], r + 0.127, steel, 'paint', 12)
          s.rod([x, y + 0.441, z], [x, y + 0.564, z], r + 0.079, rust, 'paint', 12)
        }
        for (const t of [0.081, 0.363, 0.645, 0.927]) {
          s.at([startX + offset + dx * t, h, startZ + dz * t], angle, () => {
            s.rod([0, 0, -0.083], [0, 0, 0.083], r + 0.066, dark, 'paint', 12)
            s.rod([0, 0, -0.036], [0, 0, 0.036], r + 0.077, 0xaba595, 'paint', 12)
            if (i === 0)
              for (let q = 0; q < 8; q++) {
                const x = Math.sin((q * Math.PI) / 4) * (r + 0.036),
                  y = Math.cos((q * Math.PI) / 4) * (r + 0.036)
                s.rod([x, y, -0.112], [x, y, 0.112], 0.024, 0xba803e, 'paint', 6)
              }
          })
        }
      }
      const beam = (t: number, y: number): XYZ => [
        startX + 0.013 + t * (dx + 0.713),
        y,
        startZ - 0.168 + t * (dz + 0.769),
      ]
      s.beam(beam(0, 5.452), beam(1, 5.452), 0.126, steel)
      s.beam(beam(0, 5.095), beam(1, 5.095), 0.118, steel)
      for (let j = 0; j < 17; j++) {
        const t = j / 17,
          u = (j + 1) / 17
        const a = j % 2 ? 5.095 : 5.452
        s.beam(beam(t, a), beam(u, 10.547 - a), 0.073, grey)
      }
      for (const t of [0, 0.5, 1]) {
        s.at(beam(t, 0), angle, () => {
          s.box(0, 5.564, 0, 1.34, 0.134, 0.258, grey)
          if (t !== 0.5) {
            s.box(0, 4.892, 0, 0.232, 0.953, 0.298, grey)
            s.box(0, 4.728 - 0.18 * t, 0, 0.671, 0.128, 0.625, steel)
          } else {
            s.box(0, 5.021, 0, 0.876, 0.143, 0.347, dark)
            s.box(0, 4.923, 0, 0.733, 0.071, 0.289, 0xffdfac, 'lamp')
            s.pool(0, 3.641, 0, 0xffad68, 4.886, 2.381)
          }
        })
      }
    })
}

export function lifeRing(s: Stage, x: number, y: number) {
  s.at([x, y, 0.12], 0, () => {
    s.box(0, 0.291, -0.086, 0.382, 0.426, 0.061, 0x4d453d)
    s.box(0, 0.44, 0.019, 0.073, 0.131, 0.201, grey)
    s.ring(0, 0, 0, 0.424, 0.092, 0xeb491d, false, 'paint', 28)
    for (let i = 0; i < 4; i++) {
      const patch = new T.TorusGeometry(0.424, 0.096, 7, 6, 0.311)
      s.mesh(patch.rotateZ(half * i - 0.156), 0xfbf2df)
    }
    const loop: XYZ[] = []
    for (let i = 0; i <= 16; i++) {
      const a = (i * Math.PI) / 8,
        r = 0.513 + 0.045 * Math.sin(2 * a) ** 2
      loop.push([Math.cos(a) * r, Math.sin(a) * r - 0.028, 0.022])
    }
    s.pipe(loop, 0.016, 0xd9c9a4, 'paint', 5, 35)
    s.pipe(
      [
        [0, -0.424, 0],
        [0.21, -0.685, 0.041],
        [0.001, -0.894, 0.069],
        [-0.211, -0.696, 0.031],
        [-0.213, -0.483, 0.025],
      ],
      0.021,
      0xbcb295,
      'paint',
      5,
    )
    for (const a of sides) s.rod([0.316 * a, -0.246, -0.081], [0.316 * a, -0.246, 0.105], 0.029, steel)
  })
}

// A retractable ladder is stowed above head height, with guide brackets
// and rust streaks directly beneath its two mounting plates.
export function ladder(s: Stage, x: number, h: number) {
  for (const a of sides) {
    const u = x + a * 0.329
    s.pipe(
      [
        [u, 1.852, 0.176],
        [u, h - 0.298, 0.176],
        [u, h + 0.396, 0.176],
        [u, h + 0.635, -0.047],
        [u, h + 0.524, -0.337],
        [u, h - 0.073, -0.379],
      ],
      0.04,
      0x89918e,
      'paint',
      8,
      18,
    )
    for (const v of [1.986, h - 0.297]) {
      s.box(u, v, 0.097, 0.102, 0.156, 0.183, grey)
      s.panel(u, v - 0.624, 0.029, 0.593, 1.26, 0x633c21, 'leak')
    }
  }
  for (let i = 0; i < (h - 1.952) / 0.298; i++) {
    const v = 1.931 + i * 0.298
    s.rod([x - 0.329, v, 0.176], [x + 0.329, v, 0.176], 0.028, i < 2 ? orange : steel)
  }
  shade(s, x, 0.071, 1.234, 0.656)
}
