import * as T from 'three'
import type { Block } from '../maps/plan.ts'
import { Stage, half, sides, type XYZ } from './stage.ts'
import { arch, palm, paving, sheet } from './detail.ts'
import { sequence } from './weathering.ts'
import { perimeter } from './front.ts'
import { faces, shell } from './structure.ts'
import { ledges } from '../insertions.ts'

const honey = 0xffdea3,
  limestone = 0xfff6d4,
  old = 0xe5ba8e,
  bronze = 0xb67632,
  gold = 0xffcb5e,
  jade = 0x188981
const stone = 'sandstone'
const square = (n: number) => n * n

// A ribbed lotus capital with a turquoise collar and a square impost.
function pillar(s: Stage, h: number, r: number) {
  const base = r * 1.16
  s.cut(0, 0.22, 0, base * 2, 0.44, base * 2, 0.12, old, stone)
  const shaft = new T.CylinderGeometry(r * 0.76, r * 0.89, h - 1.4, 20, 5)
  for (let i = 0; i < shaft.attributes.uv.count; i++)
    shaft.attributes.uv.setX(i, shaft.attributes.uv.getX(i) * 1.65)
  s.mesh(shaft.translate(0, (h - 0.52) * 0.5, 0), 0xffdcc8, stone, false, undefined, true)
  for (let i = 0; i < 12; i++)
    s.at([0, 0, 0], (Math.PI * i) / 6, () => {
      s.rod([0, 0.82, 0.85 * r], [0, h - 1.2, 0.72 * r], 0.058 * r, 0xffe1a7, 'concrete', 5)
    })
  for (const [y, a, b, depth, color] of [
    [0.45, 1.08, 1.08, 0.16, limestone],
    [0.61, 1.07, 0.91, 0.18, honey],
    [0.79, 0.93, 0.93, 0.09, bronze],
    [h - 1.34, 0.82, 0.82, 0.28, jade],
    [h - 1.06, 0.91, 0.91, 0.12, gold],
    [h - 0.94, 0.86, 1.16, 0.45, old],
    [h - 0.49, 1.18, 1.18, 0.12, bronze],
  ])
    s.rod([0, y, 0], [0, y + depth, 0], r * a, color, 'paint', 16, r * b)
  s.cut(0, h - 0.18, 0, 2.56 * r, 0.36, 2.56 * r, 0.13, limestone, stone)
}

// Chipped masonry with a dark mortar core behind the joints.
function rubbleWall(s: Stage, b: Block) {
  const rand = sequence(1300 + Math.round(12 * b.x + 17 * b.z))
  const across = b.w > b.d,
    l = Math.max(b.w, b.d),
    d = Math.min(b.w, b.d)
  s.at([b.x, b.bottom, b.z], across ? 0 : half, () => {
    const h = b.top - b.bottom,
      rows = Math.max(1, Math.round(h / 0.83))
    s.box(0, (h - 0.16) * 0.5, 0, l - 0.17, h - 0.16, d - 0.17, 0xb58a58, stone)
    for (let i = 0; i < rows; i++) {
      let x = -l / 2
      while (x < l / 2 - 0.03) {
        const left = l / 2 - x
        const len =
          left < 2.65 ? left : Math.min(left - 0.75, (i % 2 && x === -l / 2 ? 0.83 : 1.52) + rand() * 0.55)
        const last = i === rows - 1
        const rh = h / rows - (last ? 0.044 + rand() * 0.13 : 0.012)
        s.at([x + len / 2, (i * h) / rows + rh / 2, 0], (rand() - 0.5) * 0.027, () => {
          s.cut(
            0,
            0,
            0,
            len - 0.02,
            rh,
            d - 0.02 - rand() * 0.048,
            0.05 + rand() * 0.096,
            rand() < 0.3 ? 0xd2a886 : 0xf2d9be,
            stone,
            0.049,
          )
        })
        x += len
      }
    }
    if (h > 2.5) {
      for (const side of sides)
        s.at([0, 0, (side * d) / 2], side > 0 ? 0 : Math.PI, () => {
          const width = Math.min(l * 0.64, 1.86)
          s.box(0, h * 0.61, -0.04, width + 0.12, 1.68, 0.22, bronze)
          s.tile(0, h * 0.61, 0.075, width, 1.56, 0xffdfb5, 'solar')
        })
    }
  })
}

function needle(s: Stage, b: Block) {
  const { x, z, top: h } = b
  const w = Math.min(b.w, b.d)
  const base = w * 0.48,
    peak = h - 0.55 * w
  s.cut(x, 0.29, z, w, 0.58, w, 0.085, honey, stone)
  s.cut(x, 0.78, z, w * 0.94, 0.4, w * 0.94, 0.085, old, stone)
  const g = new T.BoxGeometry(0.905 * w, peak - 0.96, 0.905 * w, 3, 8, 3)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const k = 1 - 0.25 * (p.getY(i) / (peak - 0.96) + 0.5)
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k)
  }
  g.computeVertexNormals()
  s.mesh(g.translate(x, (peak + 0.96) / 2, z), 0xffedd7, stone)
  s.mesh(
    new T.ConeGeometry(0.53 * w, h - peak, 4).rotateY(Math.PI / 4).translate(x, (h + peak) / 2, z),
    gold,
    'brass',
  )
  for (const [y, r, t, c] of [
    [1, 0.93, 0.18, bronze],
    [peak - 0.53, 0.78, 0.37, jade],
    [peak - 0.3, 0.8, 0.09, gold],
    [peak - 0.09, 0.83, 0.13, limestone],
  ]) {
    s.cut(x, y, z, w * r, t, w * r, 0.05, c, 'paint')
  }
  for (let i = 0; i < 4; i++)
    s.at([x, 0, z], i * half, () => {
      const length = peak - 1.7
      if (length < 1.5) return
      const lean = Math.atan((0.113 * w) / (peak - 0.96))
      s.at([0, 1, base * 0.947], 0, () => {
        const layout = (dx: number, dy: number, dz: number, w: number, h: number, d: number, c: number) => {
          const relief = new T.BoxGeometry(w, h, d).translate(dx, dy, dz).rotateX(-lean)
          s.mesh(relief, c, 'paint')
        }
        layout(0, length * 0.5, 0.018, base * 0.78, length, 0.04, 0x0e6d68)
        for (const side of sides) layout(side * base * 0.399, length * 0.5, 0.04, 0.042, length, 0.055, gold)
        const n = Math.floor(length / 0.7)
        for (let j = 0; j < n; j++) {
          const h = ((j + 0.5) * length) / n
          const diamond = new T.BoxGeometry(0.21, 0.21, 0.052)
            .rotateZ(Math.PI / 4)
            .translate(0, h, 0.058)
            .rotateX(-lean)
          s.mesh(diamond, 0xf7be5c, 'brass')
          for (const side of sides) layout(0, h + 0.211 * side, 0.062, 0.27, 0.035, 0.025, 0xffdf80)
        }
      })
    })
}

function sanctuary(s: Stage, b: Block) {
  const { x, z, w, d, bottom: y, top } = b
  if (b.kind === 'deck') {
    shell(s, b, 0xfff4d7, stone)
    faces(s, b, length => {
      s.box(0, top - 0.24, 0.004, length - 0.06, 0.31, 0.071, jade)
      s.box(0, top - 0.43, 0.009, length - 0.09, 0.057, 0.062, gold)
      s.box(0, top - 0.05, -0.016, length - 0.035, 0.14, 0.131, limestone, 'granite')
    })
    if (w > 20) {
      s.at([-4.5, top, 25], 0, () => {
        for (const [r, t, c] of [
          [4.24, 0.068, bronze],
          [4.04, 0.026, jade],
          [1.44, 0.07, jade],
          [1.61, 0.035, gold],
        ])
          s.ring(0, 0.012, 0, r, t, c, true, 'paint', 64)
        for (let i = 0; i < 24; i++)
          s.at([0, 0, 0], (Math.PI * i) / 12, () => {
            const l = i % 2 ? 1.76 : 1.19
            s.mesh(
              new T.ConeGeometry(0.13, l, 4).rotateX(half).translate(0, -0.02, 1.73 + l * 0.5),
              i % 2 ? bronze : jade,
            )
          })
      })
      for (const u of [-16.5, 7.5]) {
        s.flat(u, top + 0.009, 23.1, 3.6, 6.8, 0xeee6d8, 'carpet')
        s.flat(u, top + 0.012, 32.75, 3.6, 6.55, 0xf6feeb, 'carpet', Math.PI)
      }
    } else {
      for (const side of sides) s.box(x + side * (w / 2 - 0.51), top + 0.009, z, 0.2, 0.019, d - 0.23, jade)
      s.flat(x, top + 0.011, z, 2.55, 2.55, 0xfce8ba, 'solar')
    }
    return
  }
  if (b.up) {
    shell(s, b, 0xfff8da, stone)
    s.at([x, 0, z], b.up === 'N' ? Math.PI : 0, () => {
      const n = 18
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n
        s.box(
          0,
          u * top - 0.049,
          d * (u - 0.5),
          w - 0.21,
          0.19,
          d / n + 0.006,
          i % 6 ? 0xffe7b8 : 0xf5c682,
          stone,
        )
        s.box(
          0,
          u * top + 0.021,
          d * (u - 0.5) - d / n / 2,
          w - 0.22,
          0.052,
          0.043,
          i % 6 ? 0xdeab6e : bronze,
        )
      }
      for (const side of sides) {
        s.beam(
          [side * (w * 0.5 - 0.14), 0.03, -d * 0.5],
          [side * (w * 0.5 - 0.14), top + 0.03, d * 0.5],
          0.28,
          limestone,
          0.18,
        )
        s.beam(
          [side * (w * 0.5 - 0.16), 0.126, -d * 0.5],
          [side * (w * 0.5 - 0.16), top + 0.126, d * 0.5],
          0.078,
          jade,
          0.046,
        )
      }
    })
    return
  }
  const h = top - y
  s.cut(x, y + h * 0.47, z, w * 0.94, h * 0.92, d * 0.94, 0.1, limestone, stone)
  s.cut(x, top - 0.12, z, w, 0.24, d, 0.075, old, 'granite')
  s.cut(x, top - 0.29, z, w * 0.98, 0.12, d * 0.98, 0.04, jade)
  faces(s, b, l => {
    if (l < 1.5) return
    const n = Math.floor(l / 0.75)
    for (let j = 0; j < n; j++) s.panel(((j + 0.5) / n - 0.5) * l, h * 0.38, 0.008, 0.5, 0.5, honey, 'solar')
  })
}
// The ring hangs from four independent fabric panels. Their catenary and
// central opening leave a pool of direct sunlight on the sanctuary floor.
function canopy(s: Stage) {
  const pin = (i: number): XYZ => [
    Math.cos(i * half + Math.PI / 4) * 7.64,
    i % 2 ? 7.58 : 8.1,
    Math.sin(i * half + Math.PI / 4) * 7.64,
  ]
  for (let i = 0; i < 4; i++) {
    const a = pin(i),
      b = pin(i + 1)
    s.rod(a, [a[0] * 0.285, 7.73, a[2] * 0.285], 0.04, bronze)
    const position = (u: number, v: number): XYZ => {
      const theta = (i + u) * half + Math.PI / 4
      const edge = (axis: number) => a[axis] * (1 - u) + b[axis] * u
      const scallop = Math.sin(Math.PI * u)
      const y =
        edge(1) * (1 - v) +
        7.72 * v -
        scallop * (1 - v) * 0.72 -
        Math.sin(v * Math.PI) * (0.83 + 0.25 * scallop)
      return [
        edge(0) * (1 - v) + Math.cos(theta) * v * 2.25,
        y + 0.095 * Math.sin(22 * u + v * 0.68),
        edge(2) * (1 - v) + Math.sin(theta) * v * 2.25,
      ]
    }
    sheet(s, 32, 7, position, 0xf3efe1, 'wing', true)
    const rim = Array.from({ length: 17 }, (_, j) => position(j / 16, 0))
    s.pipe(rim, 0.052, gold, 'paint', 6, 34)
    for (let j = 1; j < 16; j++) {
      const [x, y, z] = rim[j]
      s.rod([x, y, z], [x + 0.03, y - 0.13 - 0.12 * (j % 2), z], 0.03, gold, 'paint', 5, 0.071)
    }
  }
  s.ring(0, 7.76, 0, 2.22, 0.145, gold, true, 'brass', 48)
  s.ring(0, 7.73, 0, 1.78, 0.059, bronze, true, 'paint', 48)
  for (let i = 0; i < 32; i++)
    s.at([0, 7.76, 0], (i * Math.PI) / 16, () => {
      s.rod([0, 0, 2.12], [0, -0.055, 1.46 + (i % 2) * 0.28], 0.138, gold, 'brass', 4, 0.029)
    })
}

function banner(s: Stage, h: number, width: number) {
  const drop = width * 1.68
  s.rod([-width * 0.61, h, 0.14], [width * 0.61, h, 0.14], 0.048, bronze)
  sheet(
    s,
    14,
    8,
    (u, v) => [
      (u - 0.5) * width,
      h - drop * (1 - v),
      0.16 + 0.066 * Math.sin(13 * u + v * 2) + 0.23 * square(1 - v),
    ],
    0xffffed,
    'wing',
    true,
  )
}

// The aqueduct has a flat lintel at the actual impact height and a broken
// second course above it. The narrow shaded walk runs underneath.
function arcade(s: Stage, b: Block) {
  s.at([b.x, b.bottom, b.z], 0, () => {
    const w = b.w
    s.box(0, 1.12, 0, w, 2.24, b.d, old, stone, true)
    for (const k of sides) {
      s.at([0, 0, k * 1.05], k === 1 ? 0 : Math.PI, () => {
        s.box(0, 0.13, 0, w, 0.26, 0.28, honey, stone)
        s.box(0, 1.91, 0, w, 0.36, 0.26, limestone, stone)
        s.box(0, 1.65, 0.012, w, 0.15, 0.23, jade)
        s.tile(0, 0.97, 0.019, w - 0.1, 1.2, 0xffeac0, 'inlay', 8)
        for (const x of [-4.4, 4.4]) s.at([x, 0, 0.22], 0, () => banner(s, 1.86, 1.12))
      })
    }
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 3.46
      s.cut(x, 3.18, 0, 0.86, 2, 0.98, 0.09, honey, stone)
      if (i !== 3) s.at([x + 1.73, 0, 0], 0, () => arch(s, 4.14, 2.67, 1.55, 0.42, 0.99, limestone, stone, 9))
    }
    s.cut(0, 6.25, 0, w + 0.59, 0.53, 1.33, 0.08, honey, stone)
    for (const side of sides) s.box(0, 6.75, 0.56 * side, w + 0.59, 0.48, 0.24, old, stone)
  })
}

function rim(s: Stage) {
  const rand = sequence(719)
  perimeter(s, (w, index, edge, mid) => {
    const back = mid.z === 38.5
    const face = mid.x > 12 && mid.z < 9 && !edge && w > 5
    if (edge) {
      const y = back ? 2.25 : 0
      s.box(0, y + 0.625, -0.28, w, 1.25, 0.56, old, stone)
      s.cut(0, y + 1.236, -0.283, w - 0.03, 0.215, 0.66, 0.05, honey, stone)
      const n = Math.floor(w / 5)
      for (let j = 0; j < n; j++) {
        const u = ((j + 0.5) / n - 0.5) * w
        if (back || j % 2) {
          s.at([u, y, -0.82], 0, () => pillar(s, back ? 7.25 : 4.7, 0.71))
          if (back && j % 2 === 1) s.at([u, y, 0.01], 0, () => banner(s, 6.42, 1.71))
        } else palm(s, u, -1.4, 7 + rand() * 4, 120 + index + j * 6, 0.9)
      }
      if (back) {
        s.cut(0, 9.91, -0.84, w + 0.32, 0.87, 2, 0.16, limestone, stone)
        s.box(0, 9.88, 0.19, w, 0.21, 0.09, jade)
      }
      return
    }
    if (face || mid.z > 29 || w < 4.1) {
      // Recessed funerary doors and blind niches are set into the cliff.
      s.box(0, 6, -0.48, w, 12, 0.95, 0xe9ba8e, stone, true)
      const h = mid.z > 29 ? 8.6 : 7.89
      s.box(0, 0.56, 0, w - 0.02, 1.12, 0.22, old, stone)
      s.cut(0, h, -0.05, w - 0.03, 0.76, 0.73, 0.14, honey, stone)
      s.box(0, h - 0.51, 0.22, w - 0.04, 0.19, 0.21, jade)
      for (let i = 0, n = Math.max(1, Math.floor(w / 5.6)); i < n; i++) {
        const pitch = w / n
        s.at([pitch * (i + 0.5) - w * 0.5, 0, 0], 0, () => {
          const door = Math.min(3.45, pitch * 0.65)
          s.cut(0, 3.27, 0.07, door, 6.54, 0.13, 0.06, 0x7c4b35, stone)
          s.box(0, 3, 0.146, door * 0.8, 5.96, 0.035, 0x603722, 'wood')
          for (const k of sides) {
            s.cut((k * door) / 2, 3.33, 0.15, 0.36, 6.66, 0.36, 0.067, limestone, stone)
            s.box(0.29 * k * door, 2.8, 0.186, 0.064, 5.6, 0.058, bronze, 'brass')
            for (const y of [1.1, 2, 3.7, 5.22])
              s.box(0.22 * k * door, y, 0.201, 0.38 * door, 0.117, 0.063, bronze)
            s.ring(0.088 * door * k, 2.25, 0.258, 0.147, 0.032, gold, false, 'brass', 12)
          }
          s.cut(0, 6.38, 0.21, door + 0.89, 0.68, 0.43, 0.063, honey, stone)
          s.tile(0, 6.39, 0.439, door + 0.38, 0.45, 0xffedc6, 'inlay', 3)
          s.panel(0, 4.51, 0.237, 1.27, 1.27, 0xffdda0, 'solar')
        })
      }
    } else {
      // Eroded, leaning strata meet exactly at their shared edges. Vary the
      // profile above head height while keeping the foot of the cut solid.
      const n = Math.max(5, Math.ceil(w / 0.94)),
        layers = 7
      const phase = rand() * 8.9
      const geometry = new T.PlaneGeometry(w, 1, n, layers * 3)
      const pos = geometry.attributes.position,
        uv = geometry.attributes.uv
      for (let k = 0; k < pos.count; k++) {
        const u = uv.getX(k),
          steps = Math.round(uv.getY(k) * layers * 3)
        const j = Math.floor(steps / 3),
          l = steps % 3
        const f = (j + [0, 0.14, 0.88][l]) / layers,
          x = u * w
        const end = Math.min(1, x, w - x)
        const wave = Math.sin(x * 0.88 + phase + f * 0.9) + Math.sin(x * 0.47 + phase + f * 1.45) * 0.91
        const y = f * (13.1 + end * wave * 0.82) + Math.sin(x * 0.36 + phase) * Math.sin(f * Math.PI) * 0.95
        const ledge = l === 0 ? -0.085 : l === 1 ? 0.127 : 0.053
        const bump = 0.025 + ledge + end * (wave * 0.083 + 0.04 * rand()) * (0.51 + Math.min(1, y * 0.24))
        const v = Math.min(1, Math.max(0, y / 9))
        pos.setXYZ(k, x - w * 0.5 + end * (rand() - 0.5) * 0.45, y, bump + v * v * end * (0.55 * wave - 0.69))
        uv.setXY(k, x / 3.8, y / 2.45)
      }
      geometry.computeVertexNormals()
      s.mesh(geometry, index % 3 ? 0xf6ad71 : 0xee995d, 'granite', false, undefined, true)
      s.box(0, 6, -1.79, w, 12, 3.36, 0xd9844d, 'granite')
      for (let i = 0; i < w / 4.65; i++) {
        const x = ((i + 0.5) * w) / Math.ceil(w / 4.65) - w * 0.5
        s.mesh(
          new T.DodecahedronGeometry(1)
            .rotateY(rand() * 4.3)
            .scale(1.95 + rand() * 1.4, 1.82 + rand() * 3.7, 1.71)
            .translate(x, 11.75, -1.56),
          0xf6b77c,
          'granite',
        )
        const h = 0.74 + rand() * 1.74
        s.mesh(
          new T.DodecahedronGeometry(1)
            .rotateY(rand() * 4)
            .scale(1.74, h, 0.46)
            .translate(x + 0.38, 0.14, -0.19),
          0xc78656,
          'granite',
        )
        for (let k = 0; k < 3; k++)
          agave(s, x + rand() * 1.45 - 0.8, 0.11 + rand() * 0.15, 0.4 + rand() * 0.73, rand)
      }
    }
    if (w > 6.2 && index % 2 === 1) palm(s, w * 0.17, -1.95, 5.2 + rand() * 3.8, 330 + index, 0.93, 11.65)
  })
}
function oasis(s: Stage) {
  const rand = sequence(451)
  s.mesh(new T.PlaneGeometry(220, 220).rotateX(-half).translate(0, -3, 0), 0xe3b47b, 'gravel')
  for (let i = 0; i < 4; i++)
    s.at([0, 0, 0], i * half, () => {
      for (let j = 0; j < 8; j++) {
        const x = j * 11 - 38,
          z = 47 + rand() * 4
        palm(s, x, z, 6.9 + rand() * 5.9, 67 + j + i * 99, 0.65 + rand() * 0.41, -2.9)
        for (let k = 0; k < 3; k++) {
          const h = rand() * 5.6
          s.mesh(
            new T.DodecahedronGeometry(1)
              .scale(2 + rand() * 4, h, 3 + rand() * 3)
              .rotateY(rand() * 3)
              .translate(x + rand() * 5, -3, 54 + rand() * 14),
            0xd8a47b,
            'granite',
          )
        }
      }
      for (let j = -4; j <= 4; j++) {
        const x = j * 9.45,
          z = 70 + i * 2,
          h = (i % 2 ? 2 : 6) + (j > -3 && j < 4 ? i * 2 : 0)
        s.cut(x, h * 0.5 - 1.55, z, 9.42, h + 3.02, 5, 0.12, old, stone)
        if ((j + 5 + i) % 4 !== 1) {
          s.box(x - 4, h + 2.7, z, 1.45, 5.54, 2.5, 0xefa965, stone)
          s.box(x + 4, h + 2.7, z, 1.45, 5.54, 2.5, 0xefa965, stone)
          s.at([x, h + 5.4, z], 0, () => arch(s, 0, 6.56, 2.37, 0.79, 2.16, honey, stone, 11))
        }
      }
      if (i === 2) return
      const x = i % 2 ? 14 : -22
      s.at([x, 0, 59], -0.08, () => {
        for (let j = 0; j < 5; j++)
          s.cut(0, 1 + j * 3.3, 0, 16 - j * 1.79, 3.33, 15 - j * 1.74, 0.08, limestone, stone)
        for (const side of sides) s.box(2.9 * side, 17.6, 0, 0.79, 4.7, 3.48, honey, stone)
        s.box(0, 20, 0, 7.5, 0.94, 4, bronze)
        s.box(0, 20.61, 0, 8.43, 0.34, 4.35, limestone)
        s.ring(0, 23.36, 0, 2.6, 0.21, gold, false, 'brass')
        for (const k of sides) s.rod([k * 0.75, 20.72, 0], [k * 0.75, 21.4, 0], 0.14, bronze)
        s.rod([0, 22.37, -0.07], [0, 22.37, 0.07], 1.4, gold, 'brass', 24)
      })
    })
}

// Two small flights ride the thermals above the outer wall. The elbow,
// long swept primaries and forked tail keep a readable silhouette at range.
function swifts(s: Stage) {
  const shape = new T.InstancedBufferGeometry()
  const verts: number[] = []
  const body = new T.OctahedronGeometry(1).scale(0.071, 0.072, 0.269)
  verts.push(...body.attributes.position.array)
  body.dispose()
  for (const d of sides) {
    const root: XYZ = [0, 0.012, -0.16],
      back: XYZ = [0, 0, 0.127]
    const elbow: XYZ = [d * 0.313, 0.081, -0.151],
      wrist: XYZ = [d * 0.316, 0.077, 0.029]
    const tip: XYZ = [d * 0.682, 0.037, 0.262]
    verts.push(...root, ...elbow, ...back, ...elbow, ...wrist, ...back, ...wrist, ...elbow, ...tip)
    verts.push(...back, d * 0.149, -0.022, 0.381, 0, 0.014, 0.235)
  }
  shape.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  const flock: number[] = [],
    rand = sequence(3395)
  for (let i = 0; i < 10; i++)
    flock.push((i < 6 ? 0.58 : 3.81) + rand() * 0.46, 25 + rand() * 8, 13 + rand() * 4, rand() * 6.28)
  shape.setAttribute('flight', new T.InstancedBufferAttribute(new Float32Array(flock), 4))
  shape.instanceCount = flock.length / 4
  const birds = new T.Mesh(
    shape,
    new T.ShaderMaterial({
      uniforms: { time: s.clock },
      side: T.DoubleSide,
      vertexShader: `
      uniform float time;
      attribute vec4 flight;
      varying float haze;
      void main(){
        float beat = (17. + flight.w)*time + flight.w;
        float effort = smoothstep(.23,.84,sin(time*1.5+flight.w));
        vec3 p=position;
        float span=abs(p.x);
        if(span>.21) {
          float flap=.105+sin(beat)*.64*effort;
          float outer=max(span-.32,0.);
          p.y+=min(span,.32)*sin(flap)+outer*sin(flap+cos(beat)*effort*.57);
          p.x*=cos(flap);
          p.z+=outer*abs(flap)*.31;
        }
        float a = flight.x + time*.245 + sin(time*.51+flight.w)*.058;
        float bank = -.29 + sin(time*.8+flight.w)*.28;
        p.xy = mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*p.xy;
        vec2 radius = vec2(cos(a),sin(a));
        p.xz = radius*(flight.y+p.x+1.34*sin(time*.42+flight.w)) - p.z*vec2(-radius.y,radius.x);
        p.y += flight.z+.81*sin(time*.67+flight.w)+.36*cos(a*3.);
        haze=smoothstep(15.,64.,distance(cameraPosition,p));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
      fragmentShader: `
      varying float haze;
      void main(){
        gl_FragColor=vec4(mix(vec3(.052,.06,.067),vec3(.32,.34,.37),haze),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  birds.frustumCulled = false
  s.root.add(birds)
}

function agave(s: Stage, x: number, z: number, height: number, rand: () => number) {
  s.at([x, 0.012, z], rand() * 6, () => {
    s.flat(0, 0.022, 0, height * 2, height * 2, 0x4d3619, 'shade')
    for (let i = 0; i < 17; i++) {
      const angle = 2.4 * i,
        r = (0.27 + (0.63 * i) / 17) * height,
        up = height * (0.9 - i * 0.028 + rand() * 0.17)
      const color = [0x4d892e, 0x8da63b, 0x427553, 0x639446, 0x44754d][i % 5]
      s.at([0, 0, 0], angle, () => {
        sheet(
          s,
          2,
          3,
          (u, v) => [
            (u - 0.5) * 0.25 * height * (1.09 - v * v),
            up * (v + 0.63 * v * (1 - v)) - 0.046 * height * Math.sin(u * Math.PI),
            v * v * r,
          ],
          color,
          'paint',
          true,
        )
      })
    }
    if (rand() < 0.52) {
      const y = height * 1.17
      s.rod([0, 0.12, 0], [0.05, y, 0], 0.021, 0x547731)
      for (let i = 0; i < 6; i++)
        s.at([0.05, y + i * 0.055, 0], 2.4 * i, () => {
          s.rod([0, 0, 0], [0, 0.14, 0.12], 0.056, i % 2 ? 0xff6736 : 0xffbf32, 'paint', 5, 0.021)
        })
    }
  })
}

function pottery(s: Stage, x: number, z: number, height: number) {
  const r = height * 0.38
  for (const [a, b, y1, y2, color] of [
    [0.44, 1, 0, 0.55, 0xb45e30],
    [1, 0.9, 0.55, 0.72, 0xb45e30],
    [0.9, 0.81, 0.72, 0.786, 0x135c67],
    [0.81, 0.39, 0.786, 0.92, 0xbc6138],
    [0.39, 0.4, 0.92, 1, 0xaa4b26],
  ]) {
    s.rod([x, y1 * height, z], [x, y2 * height, z], r * a, color, 'paint', 12, r * b)
  }
  s.ring(x, height, z, r * 0.41, 0.024, 0xda8448, true, 'paint', 12)
  s.rod([x, height, z], [x, height + 0.004, z], r * 0.36, 0x36161a)
}

// A thin layer of water remains in the circular mosaic. It catches the
// sun but does not hide the flush footing or the broken stones around it.
function cistern(s: Stage) {
  const x = -5,
    z = 3
  paving(s, x, z, 15, 12.75, stone, limestone, 0.012)
  s.mesh(new T.CircleGeometry(5.6, 60).rotateX(-half).translate(x, 0.022, z), 0xd6c8a7, 'mosaic')
  for (const [r, w, c] of [
    [5.51, 0.073, bronze],
    [5.18, 0.062, jade],
    [4.41, 0.052, bronze],
    [4.28, 0.05, jade],
  ])
    s.ring(x, 0.027, z, r, w, c, true, 'brass', 64)
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18
    s.at([x, 0.03, z], a, () => {
      s.box(0, 0, 4.83, 0.067, 0.037, 0.65, jade)
      if (i % 4 === 1 || i % 9 === 0 || (i > 26 && i < 30)) return
      s.cut(0, 0.052, 5.88, 0.95, 0.133, 0.47, 0.067, i % 3 ? honey : old, stone)
    })
  }
  const water = new T.Mesh(
    new T.CircleGeometry(4.21, 64).rotateX(-half),
    new T.ShaderMaterial({
      uniforms: { t: s.clock },
      vertexShader: `varying vec2 st;
      void main(){st=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float t;varying vec2 st;
      void main(){
        float edge=smoothstep(2.7,4.32,length(st));
        vec2 p=st*6.;
        float u=sin(p.x*.74+sin(1.31*p.y+t*.7)+.78*t);
        float v=sin(p.y+sin(p.x+.32*t)+.53*t);
        float streak=pow(1.-abs(u*v),10.);
        vec3 c=mix(vec3(.024,.284,.251),vec3(.17,.54,.45),edge);
        c+=vec3(.061,.128,.141)*streak+pow(max(0.,u*v),29.)*.27;
        gl_FragColor=vec4(c,.7);
        #include <colorspace_fragment>
      }`,
      transparent: true,
      depthWrite: false,
    }),
  )
  water.position.set(x, 0.042, z)
  s.root.add(water)
}

function garden(s: Stage, b: Block, rand: () => number) {
  const { x, z, w, d, top: h } = b
  s.cut(x, h * 0.5, z, w, h, d, 0.54, 0xffd6a3, stone, 0.14)
  s.cut(x, h - 0.31, z, w + 0.045, 0.21, d + 0.045, 0.46, jade)
  s.cut(x, h - 0.034, z, w + 0.13, 0.18, d + 0.13, 0.57, honey, stone)
  s.cut(x, h + 0.045, z, w - 0.49, 0.14, d - 0.49, 0.44, 0x6a4132, 'gravel')
  palm(s, x + 0.25, z - 0.1, 6.8 + rand() * 4, Math.round(rand() * 3700), 1.06, h)
  s.at([x, h + 0.12, z], 0, () => {
    for (let i = 0; i < 10; i++) {
      const a = i * 0.628
      agave(s, Math.cos(a) * w * 0.34, Math.sin(a) * d * 0.34, 0.58 + rand() * 0.85, rand)
    }
  })
}

function dates(s: Stage, seed: number) {
  const rand = sequence(seed)
  s.rod([0, 0.01, 0], [0, 0.312, 0], 0.212, 0xca9c60, 'wood', 14, 0.321)
  for (let j = 0; j < 6; j++)
    s.ring(0, 0.063 + 0.052 * j, 0, 0.23 + j * 0.019, 0.021, j === 3 ? jade : bronze, true, 'canvas', 14)
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6,
      u = Math.cos(a),
      v = Math.sin(a)
    s.rod([u * 0.205, 0.028, v * 0.205], [u * 0.32, 0.31, v * 0.32], 0.012, 0xf6ce8b, 'wood', 5)
  }
  s.rod([0, 0.31, 0], [0, 0.386, 0], 0.29, 0x853e1a, 'wood', 12, 0.113)
  for (let i = 0; i < 42; i++) {
    const r = 0.271 * Math.sqrt(i / 42),
      a = i * 2.4
    s.mesh(
      new T.IcosahedronGeometry(0.048)
        .scale(1.29, 0.87, 0.8)
        .rotateY(rand() * 6)
        .translate(r * Math.cos(a), 0.391 - r * r * 0.82 + rand() * 0.022, r * Math.sin(a)),
      [0xd99746, 0x842a14, 0xb45616, 0x72311a][i % 4],
      'paint',
    )
  }
  s.flat(0, 0.026, 0, 0.86, 0.87, 0x66351e, 'shade')
}

export function court(s: Stage) {
  // Iron pins and small timber outriggers high on the canyon wall.
  for (const bank of ledges)
    for (const point of bank) {
      s.at([point.x, 10.94, point.z], point.x < 0 ? half : 0, () => {
        s.cut(0, -0.18, -1.29, 1.41, 0.36, 2.05, 0.13, honey, stone)
        s.box(0, 0.02, -0.79, 0.236, 0.211, 2.16, 0x71402a, 'wood')
        for (const i of sides) {
          s.beam([i * 0.39, -1.16, -1.32], [0, -0.046, -0.101], 0.134, bronze)
          s.box(i * 0.15, -0.086, 0.051, 0.074, 0.475, 0.381, bronze, 'brass')
        }
        s.rod([-0.19, -0.21, 0.036], [0.19, -0.21, 0.036], 0.107, gold, 'brass', 10)
      })
    }
  const rand = sequence(913)
  paving(s, 0, 0, 83, 77, 'gravel', 0xffdfab)
  oasis(s)
  rim(s)
  cistern(s)
  for (const b of s.plan.blocks) {
    if (b.kind === 'edge' || b.model === 'cliff') continue
    if (b.model === 'obelisk') needle(s, b)
    else if (b.model === 'arcade') arcade(s, b)
    else if (b.model === 'planter') garden(s, b, rand)
    else if (b.model === 'ruin') rubbleWall(s, b)
    else sanctuary(s, b)
    if ((b.model === 'ruin' || b.model === 'planter' || b.model === 'obelisk') && b.top > 3) {
      const ground = b.bottom || (b.x > -23 && b.x < 14 && b.z > 20 ? 2.25 : 0)
      const x = b.x + b.w * 0.31,
        z = b.z + b.d * 0.5
      s.at([x, ground, z], 0, () => {
        s.flat(0, 0.023, 0, 3.75, 2.68, 0x97552c, 'dirt', rand() * 4.6)
        for (let j = 0; j < 10; j++) {
          const a = rand() * 3.14,
            r = 0.37 + rand() * 0.63,
            size = 0.074 + rand() ** 2 * 0.28
          s.mesh(
            new T.DodecahedronGeometry(size)
              .rotateZ(rand())
              .scale(1, 0.46, 0.76)
              .translate(r * Math.cos(a), 0.018, r * Math.sin(a)),
            rand() < 0.28 ? 0x984628 : 0xfbc484,
            'granite',
          )
        }
        if (rand() < 0.7) agave(s, -0.48, 0.15, 0.45 + rand() * 0.62, rand)
        if (rand() < 0.32) pottery(s, 0.23, 0.17, 0.67)
      })
    }
  }
  for (const [x, z, angle] of [
    [-14.2, 27.4, Math.PI],
    [4.3, 27.4, Math.PI],
    [-14.2, 29.3, 0],
    [4.3, 29.3, 0],
  ]) {
    s.at([x, 2.25, z], angle, () => {
      for (const side of sides) s.at([side * 3.42, 0, 0.08], 0, () => banner(s, 3.53, 1.46))
      pottery(s, 2.18, 0.25, 0.92)
      pottery(s, 1.61, 0.37, 0.57)
      if (angle) s.at([1.02, 0, 0.41], 0, () => dates(s, Math.round(520 + x)))
    })
  }
  for (const [x, z, angle] of [
    [-16.5, 9.7, 0.04],
    [7.5, 9.44, 0],
    [-17, -17, 0],
    [25, -8, 0.11],
    [-28, -2, 0.38],
    [16.8, -21.3, 0],
  ]) {
    s.at([x, 0, z], angle, () => {
      for (let j = 0; j < 5; j++)
        for (let k = 0; k < 2; k++) {
          if (rand() > 0.69) continue
          s.cut(
            (k - 0.5) * 1.72,
            -0.076,
            1.1 - 1.22 * j,
            1.65,
            0.196,
            1.17,
            0.14,
            rand() < 0.5 ? 0xf7cd90 : 0xffe2ae,
            stone,
          )
        }
    })
  }
  s.at([-4.5, 0, 25], 0, () => canopy(s))
  swifts(s)
}
