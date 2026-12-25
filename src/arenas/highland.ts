import * as T from 'three'
import type { Block } from '../maps/plan.ts'
import { Stage, half, sides, type XYZ } from './stage.ts'
import { faces, shell, steel } from './structure.ts'
import { fence, shade } from './hardware.ts'
import { plant, stone, debris } from './outdoors.ts'
import { sequence } from './weathering.ts'

// A low boundary overlooks the valley. Small stands of trees frame gaps in
// the ridgeline, with a rough shelf of earth extending past the fence.
export function ridge(s: Stage, b: Block) {
  const { w, d, z, x } = b
  const h = b.opening!.sill
  const random = sequence(x * 46 + z)
  shell(s, { ...b, top: h }, 0xbdbeb4)
  s.box(x, h - 0.056, z, w + 0.052, 0.146, d + 0.052, 0x747769)
  faces(
    s,
    b,
    l => {
      s.at([0, h, -0.147], 0, () => fence(s, l, 1.766, 0x595f55))
      s.box(0, -0.156, -4.418, l + 2.86, 0.26, 7.49, 0xcad2b1, 'duff')
      s.box(0, 0.123, 0.023, l, 0.176, 0.072, 0x5a5c4b, 'concrete')
      const n = Math.round(l / 4.46)
      for (let i = 0; i < n; i++) {
        const u = (i / n - 0.5) * l
        s.box(u, 0.565, 0.015, 0.249, h, 0.123, 0x88836e, 'concrete')
        if (i % 3 === 1) {
          s.box(u, 1.63, -0.177, 0.271, 3.26, 0.426, 0x6e6b63, 'concrete')
          s.box(u, 3.293, -0.177, 0.343, 0.168, 0.551, 0x5a574b)
          s.box(u, 2.688, 0.056, 0.308, 0.201, 0.126, 0x37332b)
          s.box(u, 2.692, 0.131, 0.225, 0.146, 0.025, 0xffda7c, 'lamp')
        }
        const density = 0.49 + 0.51 * Math.cos(u * 0.251 + 1.278 * (x < 0 ? 1 : -1) + z * 0.211)
        const v = u + (l / n) * 0.5
        for (let j = 0; j < 3; j++) {
          const px = v + (random() - 0.5) * 5,
            pz = -3.93 - random() * 5.781
          const size = 2.09 + random() * 5.41 + density * 6.74
          if (random() < 0.52 - density * 0.39) continue
          for (const a of [0, half]) {
            s.panel(
              px,
              size * 0.449 - 0.742,
              pz,
              size * (0.428 + random() * 0.16),
              size,
              j === 0 ? 0xa5bcbc : 0xc4dbdd,
              'pine',
              a + random() * 0.77,
            )
          }
        }
        if (density > 0.4)
          stone(s, v, 0.427, -4.461, 5.172 + random() * 4, 2.37 + random() * 7.4, 4.623, 0xbdbdb4)
        plant(s, v - 1.212, -2.227, 1.19 + random() * 1.938, 0, true)
        if (i > 0 && i < n - 1) {
          const offset = random() * 1.94 - 1
          debris(s, v, 0.107, 1.227 + random() * 0.764, offset * 0.61)
          for (let j = 0; j < 3; j++) {
            plant(s, v + offset + j * 0.327, 0.146 + random() * 0.246, 0.314 + random() * 0.4, 0, j === 0)
          }
        }
      }
    },
    true,
  )
}

// Use one position-dependent displacement for every face sharing a vertex.
// The granite breaks into facets without splitting its edges or invading a lane.
export function outcrop(s: Stage, b: Block) {
  const { w, d, x, z, top: h } = b
  const r = sequence(4 * x - z * 19)
  if (d > 6.9 && Math.abs(z) + d / 2 >= s.plan.halfZ - 0.04) {
    // A narrow spur continues down the slope beyond the visible fence.
    for (let i = 0; i < 3; i++) {
      const v = Math.sign(z) * (s.plan.halfZ + 2.535 + i * 0.79)
      stone(s, x + (i - 1) * 1.978, h * 0.364, v, 5.181 + i, 1.24 * h + r() * 2.764, 5.026, 0xb2b1a7)
    }
  }
  const rock = new T.BoxGeometry(w, h, d, Math.ceil(w / 0.837), Math.ceil(h / 1.094), Math.ceil(d / 0.882))
  // Shear the cap with a different break angle on each outcrop. Keep
  // irregularities near feet and eye level small against the plan.
  const phase = r() * 6.28
  const rim = (u: number, t: number) =>
    Math.cos(u * 1.547 + t * 0.731 + phase) * 0.225 + Math.sin(t * 1.89 + u * 0.47 + x) * 0.223
  const drop = (u: number, t: number) =>
    0.46 * (u / w - t / d) * Math.cos(phase) - 0.783 * Math.abs((u * t) / (w * d)) * 4
  const p = rock.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = p.getY(i),
      t = p.getZ(i),
      q = v / h + 0.5
    const wrinkle = Math.sin(u * 15.446 + v * 2.647 + t * 7.08 + x) * 0.052 + Math.sin(4.62 * v - t) * 0.049
    const edge = Math.abs(((u / w) * t) / d) * 4
    const chip = 0.039 + q ** 3 * (0.289 + rim(u, t) * 0.42) + edge * 0.156 + wrinkle
    p.setXYZ(
      i,
      u - (chip * u * 2) / w,
      v + Math.cos(6.746 * u + 5.285 * t + v) * (0.117 + q * 0.18) + q ** 4 * (drop(u, t) + rim(u, t)),
      t - ((chip + 0.042) * t * 2) / d,
    )
  }
  const g = rock.toNonIndexed()
  g.computeVertexNormals()
  s.mesh(g.translate(x, h / 2 - 0.034, z), 0xd6d4c5, 'granite')
  // Falloff and chips at the base of a wall leave a distinct apron.
  // Small ledges and plants follow the fractures in the larger mass.
  faces(s, b, (l, side, across) => {
    const atFence = across
      ? Math.abs(z) + d / 2 >= s.plan.halfZ - 0.06
      : Math.abs(x) + w / 2 >= s.plan.halfX - 0.06
    if ((across ? z : x) * side > 0 && atFence) return
    for (let j = 0; j <= Math.floor(l / 1.74); j++) {
      const u = (r() - 0.5) * (l - 0.49),
        y = h * (0.24 + r() * 0.622)
      s.flat(u, 0.006, 0.438, 1.776, 1.492, 0xafad85, 'dirt', r() * 2.721)
      plant(s, u, 0.059, 0.257 + r() * 0.498, 0, r() < 0.65)
      stone(s, u, 0.119, -0.134, 0.753 + r() * 0.766, 0.267 + r() * 0.626, 0.656, 0xb9b9ae)
      shade(s, u, 0.056, 1.392, 0.964)
      stone(s, u, y, -0.151, 0.852 + r() * 1.432, 0.75 + r() * 0.326, 0.582, 0xbbb4a2)
      if (r() < 0.6) plant(s, u, -0.047, 0.356 + r() * 0.597, y + 0.279, true)
    }
  })
  for (let j = 0; j < Math.ceil((w + d) / 1.639); j++) {
    const a = (r() - 0.5) * w * 0.77,
      v = (r() - 0.5) * d * 0.77
    const w1 = Math.min(w * 0.9, 1.79 + r() * 1.642),
      d1 = Math.min(d * 0.865, 1.9 + r() * 0.945)
    stone(
      s,
      x + a * 0.7,
      h + drop(a, v) + rim(a, v) - 0.352,
      z + v * 0.7,
      w1,
      0.989 + r() * 1.619,
      d1,
      0xc5c3b7,
    )
  }
  for (let j = 0; j < 3; j++) {
    const a = (r() - 0.5) * w * 0.75,
      v = (r() - 0.5) * d * 0.737
    const shrubHeight = 0.437 + r() * 1.112
    plant(s, x + a, z + v, shrubHeight, h + drop(a, v) + rim(a, v) - 0.148, true)
    if (h > 6 && w >= 5 && j !== 0) {
      const size = 4.167 + r() * 3.687
      for (const yaw of [0, half])
        s.panel(x + a, h + size * 0.415, z + v, size * 0.486, size, 0xb0c3c2, 'pine', yaw + 0.213)
    }
  }
}

// Paired curved tire marks follow the turn off the concrete apron. The two
// edges are offset along a curve normal so the wheel spacing stays constant.
function tracks(s: Stage, points: XYZ[]) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const length = curve.getLength()
  const steps = Math.ceil(length / 0.643)
  for (const k of sides) {
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        p = curve.getPointAt(t),
        dir = curve.getTangentAt(t)
      const j = positions.length / 3
      const span = 0.203 * Math.min(1, i / 4, (steps - i) / 5)
      for (const a of sides) {
        const u = k * 0.734 + a * span
        positions.push(p.x + dir.z * u, 0.005, p.z - dir.x * u)
        uv.push(a < 0 ? 0 : 1, (t * length) / 1.4)
      }
      if (i > 0) indices.push(j - 2, j, j - 1, j - 1, j, j + 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  s.mesh(g, 0x604733, 'tread', false, undefined, true)
}

export function roads(s: Stage) {
  for (const k of sides) {
    s.at([0, 0, 0], k < 0 ? Math.PI : 0, () => {
      planks(s)
      tracks(s, [
        [42.92, 0, 1.88],
        [36.18, 0, 2.748],
        [31.147, 0, 3.425],
      ])
      tracks(s, [
        [25.79, 0, 2.835],
        [22.36, 0, 5.009],
        [17.633, 0, 5.666],
        [12.39, 0, 6.821],
        [11.234, 0, 9.65],
        [8.825, 0, 11.653],
        [6.874, 0, 17.535],
        [4.929, 0, 22.539],
        [0.936, 0, 25.008],
      ])
      tracks(s, [
        [3.564, 0, -25.451],
        [6.321, 0, -20.388],
        [9.111, 0, -15.426],
        [12.326, 0, -11.23],
        [18.512, 0, -10.541],
        [22.358, 0, -12.811],
        [23.124, 0, -20.127],
      ])
      for (let i = 0; i < 10; i++) {
        const x = 25.71 + i * 1.817
        s.box(x, 0.006, 4.947, 1.062, 0.012, 0.091, 0xbfb29a, 'concrete')
        s.box(x, 0.006, -5.007, 1.062, 0.012, 0.091, 0xafa48b, 'concrete')
      }
      // A steel culvert drains the apron below the ramp.
      s.box(24.393, 0.011, 0, 0.52, 0.022, 11.92, 0x767d78, 'grate')
      for (const a of sides) s.box(24.393 + a * 0.274, 0.014, 0, 0.062, 0.023, 11.961, steel)
      for (let i = -3; i <= 3; i++) s.box(24.393, 0.023, i * 1.683, 0.586, 0.015, 0.062, steel)
    })
  }
}

// Round stock for the mountain workshop. The lower set of chocks holds
// the load, with the middle course staggered between two full courses.
export function logs(s: Stage, b: Block) {
  const r = sequence(3753)
  const { x, z, w, d, top: h } = b
  const count = 8,
    pitch = (d - 0.076) / count,
    step = (h - 0.147) / 3
  s.at([x, 0, z], 0, () => {
    for (const a of sides) {
      s.box(a * 0.994, 0.084, 0, 0.218, 0.168, d + 0.084, 0x8e6545, 'wood')
      for (const k of sides)
        s.beam(
          [a * 0.995, 0.097, k * (d / 2 + 0.013)],
          [a * 0.995, 0.56, (k * d) / 2],
          0.124,
          0x796956,
          0.118,
        )
    }
    shade(s, 0, 0, w + 0.845, d + 0.913)
    for (let j = 0; j < 3; j++) {
      const n = count - (j % 2)
      for (let i = 0; i < n; i++) {
        const y = 0.166 + step * (j + 0.5),
          v = (i - (n - 1) / 2) * pitch,
          radius = pitch * (0.478 + r() * 0.045)
        const l = w - r() * 0.093,
          u = r() * 0.137 - 0.068
        const g = new T.CylinderGeometry(radius * 0.928, radius, l, 11, 1, true).rotateZ(-half)
        s.mesh(g.translate(u, y, v), [0x906748, 0x774734, 0x935738, 0x7d4e35][(j * 3 + i) % 4], 'wood')
        for (const k of sides)
          s.at([u + (k * l) / 2, y, v], half * k, () => {
            s.rod([0, 0, -0.081], [0, 0, 0.005], radius * 0.999, 0x593722, 'paint', 11)
            s.rod([0, 0, 0.005], [0, 0, 0.009], radius * 0.867, r() < 0.4 ? 0xe1b578 : 0xcba476, 'paint', 11)
            for (const t of [0.36, 0.68]) {
              const ring = new T.RingGeometry(radius * t - 0.007, radius * t, 11)
              s.mesh(ring.translate(0.011, 0.008, 0.013), 0xa57748)
            }
            if (r() > 0.51) {
              const a = r() * 6.283
              s.beam(
                [0.017, 0.021, 0.016],
                [0.141 * Math.cos(a), 0.141 * Math.sin(a), 0.016],
                0.008,
                0x734b2c,
              )
            }
          })
      }
    }
    for (const a of sides) {
      s.box(a * 0.93, h + 0.008, 0, 0.077, 0.028, d - 0.186, 0x43453c)
      for (const k of sides)
        s.beam(
          [a * 0.93, h + 0.009, k * (d / 2 - 0.094)],
          [a * 0.93, h - 0.109, k * (d / 2 - 0.022)],
          0.071,
          0x43453c,
          0.036,
        )
      for (const k of sides) {
        s.box(a * 0.93, h * 0.5, k * (d * 0.5 - 0.021), 0.072, h - 0.192, 0.054, 0x444443)
        s.box(a * 0.93, 0.511, k * d * 0.5, 0.124, 0.186, 0.061, 0xa88c66)
        s.box(a * 0.93, 0.517, k * (d * 0.5 + 0.033), 0.076, 0.128, 0.021, 0x4b483e)
      }
      // A few shavings and split pieces have fallen onto the planking.
      for (let j = 0; j < 23; j++) {
        const u = a * (w / 2 + 0.026 + r() * 0.833),
          v = (r() - 0.5) * d
        s.at([u, 0.022 + r() * 0.012, v], r() * 3.15, () => {
          s.box(
            0,
            0,
            0,
            0.048 + r() * 0.204,
            0.019 + r() * 0.026,
            0.023 + r() * 0.056,
            r() < 0.6 ? 0xf6cc86 : 0x8d5a31,
            'wood',
          )
        })
      }
    }
  })
}

function planks(s: Stage) {
  const rand = sequence(827)
  const floor = s.plan.floors.find(f => f.surface === 'wood' && f.x > 0)!
  const count = Math.round(floor.w / 0.543),
    pitch = floor.w / count
  // Break the straight line where the timber apron meets bare gravel.
  for (const a of sides) {
    const v = floor.z + (a * floor.d) / 2
    for (let j = 0; j < count; j++) {
      const x = floor.x - floor.w / 2 + (j + 0.5) * pitch
      const ext = 0.116 + rand() * 0.33
      s.box(x, 0.008, v, pitch - 0.016, 0.017, ext, rand() < 0.45 ? 0x916c4f : 0xad8462, 'wood')
      s.rod([x, 0.013, v], [x, 0.027, v], 0.032, 0x574339, 'paint', 6)
      if (rand() < 0.37) s.flat(x, 0.022, v + 0.118 * a, 2.03, 0.961, 0x502f19, 'dirt', rand() * 0.246)
    }
    for (let j = 1; j < 7; j++) {
      const x = floor.x + floor.w * (j / 7 - 0.5)
      if (a > 0) s.box(x, 0.006, floor.z, 0.035, 0.014, floor.d - 0.006, 0x5f4a39)
      for (const t of sides)
        s.rod(
          [x + t * 0.074, 0.012, v - a * 0.414],
          [x + t * 0.074, 0.024, v - a * 0.414],
          0.034,
          0x5e5745,
          'paint',
          6,
        )
    }
  }
  for (let j = 0; j < 21; j++) {
    const x = 26.091 + j * 0.396
    if (j % 2 === 0) plant(s, x, 25.245, 0.35 + rand() * 0.193, 0, j % 6 === 0)
    s.flat(x, 0.006, 25.259, 1.49, 0.79, 0x4d3723, 'dirt', rand())
  }
}
