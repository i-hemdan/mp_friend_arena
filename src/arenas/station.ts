import * as T from 'three'
import type { Block } from '../maps/plan.ts'
import { Stage, sides, half } from './stage.ts'
import { dark, fixture, shell, steel, team, faces } from './structure.ts'
import { along, mug, pallet, paper, shade, shutter, switchBox } from './hardware.ts'
import { plant, debris } from './outdoors.ts'
import { sequence } from './weathering.ts'
import { drift } from './highland.ts'
import { skis, spade, kindling } from './camp.ts'

const olive = 0x657053,
  pine = 0x434735,
  trim = 0x53462f,
  birch = 0xdec697,
  cream = 0xffedbf

// Paint applied to the existing siding, interrupted by doorways, drain
// pipes and mullions. A diagonal slash survives from the survey crew.
function stripe(s: Stage, x: number, y: number, w: number, h: number, ink: number) {
  s.box(x, y, 0.036, w, h, 0.024, ink, 'concrete')
  const a = [
    -w * 0.5,
    -h * 0.46,
    0,
    -w * 0.5,
    -h * 0.25,
    0,
    w * 0.5,
    h * 0.443,
    0,
    -w * 0.5,
    -h * 0.46,
    0,
    w * 0.5,
    h * 0.443,
    0,
    w * 0.5,
    h * 0.21,
    0,
  ]
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(a, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0], 2))
  g.computeVertexNormals()
  s.mesh(g.rotateY(Math.PI).translate(x, y, 0.052), 0xe0d6bf, 'concrete')
}

function icicles(s: Stage, x: number, y: number, z: number, width: number) {
  const r = sequence(x + z - y * 41 + width)
  for (let u = -width * 0.49; u < width * 0.47; u += 0.69 + r() * 1.54) {
    const size = 0.12 + 0.39 * r()
    const n = 2 + Math.floor(r() * 5)
    for (let i = 0; i < n; i++) {
      const v = x + u + 0.098 * i
      const length = size * (0.33 + r() * 0.84)
      s.rod(
        [v, y, z],
        [v + 0.015, y - length, z + 0.013],
        0.022 + length * 0.053,
        0xb5e1f8,
        'paint',
        6,
        0.003,
      )
      if (length > 0.28)
        s.rod(
          [v - 0.017, y - 0.018, z + 0.033],
          [v + 0.009, y - length * 0.81, z + 0.019],
          0.008,
          0xf2fcff,
          'lamp',
          4,
          0.001,
        )
    }
  }
}

function door(s: Stage, x: number) {
  s.box(x, 1.191, 0.041, 1.271, 2.382, 0.075, trim, 'wood')
  s.box(x, 1.143, 0.091, 1.151, 2.278, 0.051, 0x252820)
  s.box(x, 1.112, 0.122, 1.049, 2.224, 0.041, olive)
  s.box(x, 1.711, 0.141, 0.741, 0.58, 0.041, 0x222827)
  s.panel(x, 1.71, 0.167, 0.617, 0.454, 0xb39a72, 'amber')
  s.tile(x, 1.709, 0.176, 0.647, 0.458, 0x373733, 'wire')
  s.box(x, 0.223, 0.146, 1.037, 0.319, 0.048, 0xa8a28d, 'plate')
  s.box(x + 0.384, 1.007, 0.163, 0.137, 0.31, 0.039, 0x534f3d)
  s.rod([x + 0.381, 1.046, 0.172], [x + 0.381, 1.046, 0.229], 0.059, birch)
  s.box(x + 0.321, 1.056, 0.224, 0.189, 0.042, 0.06, 0x373126)
  for (const a of sides) s.box(x - 0.518, 1.113 + a * 0.788, 0.153, 0.093, 0.246, 0.064, 0x423e31)
  s.box(x, 0.029, 0.135, 1.271, 0.057, 0.318, 0x635949, 'plate')
  s.cut(x, 0.013, 0.659, 1.431, 0.026, 0.76, 0.065, 0x60523e, 'grate')
  s.flat(x - 0.098, 0.03, 0.842, 1.174, 0.892, 0x292317, 'dirt', 0.117)
  s.flat(x + 0.173, 0.006, 1.308, 1.667, 2.222, 0x413220, 'dirt', -0.28)
  s.flat(x + 0.081, 0.009, 1.354, 1.332, 1.816, 0x3c2917, 'scuff', 0.44)
  for (const k of sides) s.box(x + k * 0.734, 0.025, 0.655, 0.043, 0.049, 0.774, steel)
  s.box(x + 0.874, 1.393, 0.062, 0.128, 0.218, 0.091, 0x45463d)
  s.box(x + 0.874, 1.393, 0.113, 0.073, 0.098, 0.029, 0xcda779)
  fixture(s, x, 2.588, 0.119, 0.861, 0xffd37c)
  for (const a of sides) s.beam([x + a * 0.842, 2.576, 0.044], [x + a * 0.842, 2.871, 0.642], 0.074, trim)
  const roof = new T.BoxGeometry(2.168, 0.106, 0.917).rotateX(0.146).translate(x, 2.977, 0.384)
  s.mesh(roof, 0x847e64, 'zinc')
  s.mesh(new T.BoxGeometry(2.201, 0.127, 0.94).rotateX(0.146).translate(x, 3.077, 0.384), 0xeaf5ff, 'snow')
  icicles(s, x, 2.945, 0.829, 1.74)
}

function windowPane(s: Stage, x: number, y: number, w: number, lit: boolean) {
  s.box(x, y, 0.042, w + 0.237, 1.526, 0.114, trim, 'wood')
  s.box(x, y, 0.115, w + 0.076, 1.423, 0.059, 0x34392e)
  s.panel(x, y, 0.151, w, 1.289, lit ? 0xffcf87 : 0xc3deff, lit ? 'amber' : 'windscreen')
  for (const k of sides) s.box(x + w * k * 0.253, y, 0.176, 0.046, 1.324, 0.061, pine)
  s.box(x, y, 0.178, 0.053, 1.424, 0.063, pine)
  s.box(x, y + 0.19, 0.189, w, 0.056, 0.049, pine)
  s.box(x, y - 0.737, 0.133, w + 0.313, 0.112, 0.245, 0x94805c, 'wood')
  drift(s, x, y - 0.68, 0.184, w + 0.34, 0.081, 0.184)
  if (lit) s.pool(x, y, 0.851, 0xffbd66, 3.34, 1.59)
}

function antennaMast(s: Stage, x: number, y: number, z: number) {
  s.rod([x, y, z], [x, y + 2.607, z], 0.039, steel)
  for (let j = 0; j < 5; j++) {
    const l = 1.131 - j * 0.162
    const v = y + 1.354 + j * 0.236
    s.rod([x - l, v, z], [x + l, v, z], 0.026, 0x454039, 'paint', 6)
  }
  for (const k of sides) s.rod([x, y + 1.213, z], [x + k * 0.892, y - 0.142, z], 0.021, steel, 'paint', 6)
}

function roof(s: Stage, w: number, d: number, height: number, rise: number) {
  const eave = height - rise
  const shape = new T.Shape()
  shape.moveTo(-d / 2, 0)
  shape.lineTo(d / 2, 0)
  shape.lineTo(0, rise)
  shape.closePath()
  const end = new T.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false })
  s.mesh(end.rotateY(half).translate(-w / 2, eave, 0), 0xb8b29b, 'clapboard')
  for (const a of sides) {
    const roof = new T.BoxGeometry(w + 0.586, 0.134, Math.hypot(d / 2, rise) + 0.473)
    roof.rotateX(a * Math.atan2(rise, d / 2))
    s.mesh(roof.translate(0, eave + rise * 0.456, a * (d / 4 + 0.061)), 0x9fa398, 'zinc')
    const cap = new T.BoxGeometry(w + 0.738, 0.201, Math.hypot(d / 2, rise) + 0.61, Math.ceil(w * 1.8), 1, 4)
    const pos = cap.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i)
      const depth = 0.046 * Math.cos(x * 2.6 + z) + 0.031 * Math.sin(x * 3.84 + z * 1.8)
      pos.setXYZ(i, x, pos.getY(i) + depth, z * (1 + 0.016 * Math.sin(x * 2.39)))
    }
    cap.computeVertexNormals()
    cap.rotateX(a * Math.atan2(rise, d / 2))
    s.mesh(cap.translate(0, eave + rise * 0.456 + 0.139, a * (d / 4 + 0.061)), 0xeff7ff, 'snow')
    icicles(s, 0, eave - 0.158, a * (d / 2 + 0.332), w)
    s.box(0, eave - 0.128, a * (d / 2 + 0.095), w + 0.612, 0.212, 0.426, trim, 'wood')
    s.rod(
      [-w / 2 - 0.22, eave - 0.162, a * (d / 2 + 0.32)],
      [w / 2 + 0.22, eave - 0.162, a * (d / 2 + 0.32)],
      0.072,
      steel,
    )
    for (const k of sides)
      s.beam(
        [k * (w / 2 + 0.288), eave - 0.138, a * (d / 2 + 0.269)],
        [k * (w / 2 + 0.288), height + 0.078, 0],
        0.153,
        trim,
        0.136,
      )
  }
  s.rod([-w / 2 - 0.357, height + 0.04, 0], [w / 2 + 0.357, height + 0.04, 0], 0.086, 0x5a5144)
}

export function cabin(s: Stage, b: Block) {
  const { x, z, w, d, top: h } = b
  const l = Math.max(w, d),
    depth = Math.min(w, d)
  const workshop = b.model === 'workshop',
    barracks = b.model === 'barracks',
    woodshed = b.model === 'hut' && Math.abs(z) > 19.5
  const mast = workshop ? -3 : l * 0.155
  const yaw = w < d ? Math.sign(x) * half : z < 0 ? 0 : Math.PI
  const rise = workshop ? 1.139 : barracks ? 1.061 : 0.877
  const eave = h - rise
  const color = workshop ? 0xb9bbb1 : barracks ? 0xd6c796 : x > 0 ? 0xa7a884 : 0xbec7a3
  shell(s, { ...b, top: eave }, color, 'clapboard')
  s.at([x, 0, z], yaw, () => {
    roof(s, l, depth, h, rise)
    s.box(0, 0.368, 0, l + 0.061, 0.736, depth + 0.061, 0xb6b3a6, 'concrete')
    s.box(0, 0.783, 0, l + 0.103, 0.13, depth + 0.093, pine)
    for (const a of sides) {
      for (const k of sides)
        s.box(a * (l / 2 - 0.08), eave / 2, k * (depth / 2 - 0.052), 0.246, eave, 0.245, trim, 'wood')
      s.at([(a * l) / 2, 0, 0], a * half, () => {
        if (barracks || workshop) stripe(s, 0, 1.953, depth - 0.431, 1.141, team(x))
        else {
          s.box(0, 1.854, 0.032, depth - 0.367, 0.153, 0.052, trim, 'wood')
          s.box(0, 1.631, 0.028, depth - 0.384, 0.241, 0.029, team(x), 'clapboard')
          s.panel(0.212, 1.017, 0.052, 0.499, 0.763, 0x3c362a, 'leak')
        }
        s.panel(0, eave - 0.49, 0.035, depth * 0.621, 0.407, 0xd1cbb1, 'vent')
        s.rod([-0.632, 0.188, 0.12], [-0.632, eave - 0.231, 0.12], 0.064, 0x514d40)
        s.pipe(
          [
            [-0.636, 0.221, 0.122],
            [-0.634, 0.114, 0.144],
            [-0.627, 0.078, 0.242],
          ],
          0.068,
          steel,
        )
        shade(s, -0.611, 0.181, 0.667, 0.637)
      })
    }
    s.at([0, 0, depth / 2], 0, () => {
      if (workshop) {
        for (const k of sides) {
          const center = mast + k * 2.143
          shutter(s, center, 0, 0.051, 3.796, 3.432, k < 0 ? 0x66705b : 0x868368)
          fixture(s, center, 3.666, 0.141, 1.052)
        }
        door(s, 5.474)
        windowPane(s, 2.673, 1.792, 1.944, x > 0)
        spade(s, 4.091)
        antennaMast(s, mast, h - 0.14, -depth / 2)
        s.rod([-7.14, 0, 0.077], [-7.14, 3.941, 0.077], 0.066, steel)
      } else {
        const entry = l * 0.25
        door(s, entry)
        for (const k of sides)
          windowPane(
            s,
            l * (-0.222 + k * 0.122),
            1.782,
            Math.min(1.811, l * 0.183),
            x * z < 0 && (k < 0 || barracks),
          )
        if (woodshed) kindling(s, -l * 0.214, x)
        if (barracks) {
          skis(s, 0.633, x < 0 ? 0xd49c27 : 0xb53122)
          s.box(0, 3.302, 0.054, l, 0.172, 0.164, trim, 'wood')
          for (const k of [-1, 0, 1]) windowPane(s, k * l * 0.311, 4.252, 1.811, k * x > 0)
          antennaMast(s, mast, h - 0.044, -depth / 2)
        }
      }
      for (const a of sides)
        s.box(a * (l / 2 - 0.137), eave - 0.575, 0.059, 0.254, 0.825, 0.127, trim, 'wood')
    })
    s.at([0, 0, -depth / 2], Math.PI, () => {
      if (workshop) {
        for (const u of [-5.592, -2.661, 0.252]) windowPane(s, u, 1.938, 1.976, u < -5)
        shutter(s, 4.367, 0, 0.039, 4.31, 3.396, 0x8d866e)
        switchBox(s, -4.154, 1.511, 0.11, 0.548, 0.723, 'breaker', olive)
      } else if (barracks) {
        windowPane(s, -l * 0.247, 1.883, 1.791, false)
        stripe(s, l * 0.227, 1.778, 2.471, 1.35, team(x))
        s.box(0, 3.302, 0.054, l, 0.172, 0.164, trim, 'wood')
        for (const k of sides) windowPane(s, k * l * 0.236, 4.252, 1.714, k * x < 0)
      } else if (woodshed) {
        for (const k of sides)
          shutter(s, (k * l) / 4, 0, 0.037, l / 2 - 0.731, 3.073, k < 0 ? 0x707965 : 0x787463)
        fixture(s, 0, 3.248, 0.071, 0.817)
      } else {
        s.panel(-l * 0.274, 1.749, 0.035, l * 0.318, 1.336, 0xb4b699, 'vent')
        if (Math.abs(z) < 9) stripe(s, l * 0.215, 2.026, 2.361, 1.387, team(x))
        else windowPane(s, l * 0.234, 1.91, l * 0.275, false)
        switchBox(s, 0.109, 1.518, 0.101, 0.658, 0.834, 'breaker', olive)
        s.rod([0.018, 0, 0.051], [0.018, 1.279, 0.051], 0.052, pine)
        s.box(0.124, 2.317, 0.061, 0.438, 0.202, 0.141, pine)
      }
      if (l > 5.61)
        for (const k of sides) {
          s.box(k * (l / 2 - 0.268), eave / 2, 0.035, 0.1, eave, 0.118, trim, 'wood')
        }
    })
    if (z * x < 0) {
      const v = -l * 0.371
      s.rod([v, h - 0.75, 0], [v, h + 1.134, 0], 0.16, steel, 'paint', 12)
      s.rod([v, h + 0.945, 0], [v, h + 1.08, 0], 0.221, dark, 'paint', 12)
      s.rod([v, h + 1.158, 0], [v, h + 1.339, 0], 0.293, steel, 'paint', 12, 0.06)
      s.plume(v, h + 1.175, 0, barracks ? 1.33 : 0.89, 0xf2e8dd)
    }
    const end = depth / 2
    if (workshop || barracks) {
      // Conduit runs from the bulkhead under the eave to the rooftop mast.
      const v = mast
      s.pipe(
        [
          [v, h + 0.098, 0],
          [v, h + 0.047, end * 0.121],
          [v, eave + 0.145, end + 0.293],
          [v, eave - 0.177, end + 0.241],
          [v, eave - 0.314, end + 0.092],
          [v, eave - 0.776, end + 0.086],
        ],
        0.027,
        dark,
        'paint',
        6,
        18,
      )
      s.box(v, eave - 0.733, end + 0.071, 0.357, 0.401, 0.161, 0x85806c)
    }
    plant(s, -l * 0.312, end + 0.102, 0.417, 0, true)
    debris(s, -l * 0.366, end + 0.166, 1.705, -0.21)
  })
}

function fieldCase(s: Stage, w: number, d: number, h: number, tint: number) {
  s.cut(0, h * 0.496, 0, w - 0.023, h - 0.014, d - 0.026, 0.056, tint)
  s.cut(0, h * 0.817, 0, w, 0.094, d, 0.064, pine)
  for (const k of sides) {
    s.at([0, 0, (k * d) / 2], k < 0 ? Math.PI : 0, () => {
      s.box(0, h * 0.446, 0.002, w * 0.283, h * 0.322, 0.031, 0x272b24)
      s.box(0, h * 0.464, 0.028, w * 0.222, h * 0.097, 0.044, 0x9d955e)
      for (const a of sides) {
        s.box(w * a * 0.309, h * 0.741, 0.021, 0.079, 0.145, 0.044, 0xa69c79)
        s.box(w * a * 0.309, h * 0.773, 0.047, 0.051, 0.043, 0.027, 0x38392d)
        s.box(a * (w / 2 - 0.091), h * 0.481, 0.027, 0.061, h - 0.028, 0.062, trim)
      }
    })
    s.box(k * w * 0.244, h - 0.012, 0, 0.067, 0.046, d * 0.78, 0x36392b)
  }
}

export function cases(s: Stage, b: Block) {
  along(s, b, (w, d, h) => {
    pallet(s, w, d)
    const n = w > 2.7 ? 3 : 2,
      m = d > 2 ? 3 : 2
    const r = (h - 0.184) / 2
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < m; i++)
        for (let v = 0; v < 2; v++) {
          const k = i + j + v
          if (v === 1 && j === n - 1 && i === 0 && w > 3) continue
          s.at(
            [((j + 0.5) / n - 0.5) * w, 0.178 + v * r, ((i + 0.5) / m - 0.5) * d],
            Math.sin(j * 43 + i * 35 + v * 61) * 0.032,
            () => {
              fieldCase(s, w / n - 0.038, d / m - 0.029, r - 0.008, k % 3 === 0 ? 0x535b3f : 0x757149)
              if (v === 1) drift(s, 0.03, r, 0, w / n, 0.083, (d / m) * 0.93)
            },
          )
        }
    }
  })
}

export function radio(s: Stage, b: Block) {
  along(
    s,
    b,
    (w, d, h) => {
      s.cut(0, 0.305, 0, w, 0.604, d, 0.077, olive)
      s.cut(0, h - 0.086, 0, w, 0.184, d, 0.063, 0x867054, 'wood')
      for (const a of sides) {
        s.box(a * w * 0.32, 0.316, 0, 0.091, 0.628, d + 0.034, pine)
        s.box(a * w * 0.32, 0.462, d * 0.5 + 0.022, 0.123, 0.21, 0.044, birch)
      }
      s.at([-0.395, h, -0.138], -0.171, () => {
        s.cut(0, 0.173, 0, 0.583, 0.345, 0.423, 0.034, 0x3c432b)
        s.panel(0, 0.172, 0.217, 0.549, 0.325, 0xfff9ea, 'radio')
        for (const k of sides)
          s.rod([k * 0.222, 0.13, 0.218], [k * 0.222, 0.13, 0.241], 0.027, dark, 'paint', 8)
        s.rod([-0.208, 0.339, -0.095], [-0.208, 0.413, -0.095], 0.026, dark)
        s.pipe(
          [
            [-0.203, 0.31, 0.051],
            [-0.479, 0.126, 0.244],
            [-0.434, 0.028, 0.458],
            [-0.217, 0.025, 0.532],
            [-0.159, 0.033, 0.419],
          ],
          0.014,
          0x32352c,
          'paint',
          6,
        )
        s.cut(0.029, 0.047, 0.381, 0.386, 0.09, 0.094, 0.035, dark)
      })
      paper(s, 0.311, h, -0.021, -0.116, 0.016)
      paper(s, 0.366, h + 0.022, 0.108, 0.262)
      mug(s, 0.716, h, -0.402, 0xd7dcca)
      shade(s, -0.395, -0.125, 0.954, 0.893, h)
    },
    b.z > 0,
  )
}

export function generatorHut(s: Stage, b: Block) {
  const { x, z, w, d, top: h } = b
  shell(s, b, 0xa3ae87, 'zinc')
  s.box(x, 0.251, z, w + 0.041, 0.502, d + 0.05, 0x6e7367, 'concrete')
  drift(s, x, h, z, w + 0.05, 0.19, d + 0.21)
  s.cut(x, h - 0.126, z, w + 0.077, 0.246, d + 0.077, 0.096, 0x555b55)
  faces(s, b, (l, k, across) => {
    if (across) {
      s.box(0, h * 0.544, 0.042, l - 0.453, h * 0.562, 0.08, pine)
      s.tile(0, h * 0.544, 0.091, l - 0.56, h * 0.524, 0xedebdd, 'vent', 2)
      for (const a of sides) s.box(a * (l / 2 - 0.146), h / 2, 0.059, 0.167, h, 0.129, trim)
    } else if (x * k < 0) {
      s.box(0, h * 0.543, 0.051, l - 0.328, h * 0.688, 0.097, olive)
      switchBox(s, 0.467, 1.831, 0.146, 1.128, 1.064, 'controls', trim)
      s.panel(-0.801, 1.534, 0.115, 0.573, 1.184, 0xb6a99c, 'vent')
      fixture(s, 0, h - 0.248, 0.068, 0.913)
    } else {
      for (const a of sides) s.rod([a * 0.161, 0.146, 0.064], [a * 0.161, h - 0.072, 0.064], 0.087, steel)
      s.box(0, 0.93, 0.126, 1.161, 0.753, 0.134, pine)
    }
  })
  s.flat(x, h + 0.004, z, w * 0.783, d * 0.412, 0x878c84, 'grate')
  for (const a of sides) {
    const u = x + a * 0.861
    s.rod([u, h, z - 0.844], [u, h + 0.503, z - 0.844], 0.149, steel, 'paint', 10)
    s.rod([u, h + 0.406, z - 0.844], [u, h + 0.464, z - 0.844], 0.187, dark, 'paint', 10)
    s.rod([u, h + 0.553, z - 0.844], [u, h + 0.653, z - 0.844], 0.221, 0x705c44, 'paint', 10, 0.041)
    s.box(u, h + 0.081, z + 0.966, 0.451, 0.159, 0.477, olive)
    s.ring(u, h + 0.226, z + 0.966, 0.138, 0.032, steel)
  }
}

export function screen(s: Stage, b: Block) {
  const { w, d, x, z, top: h } = b
  shell(s, b, 0xc5c4b9)
  s.box(x, 0.274, z, w + 0.025, 0.548, d + 0.025, 0x797568, 'concrete')
  s.box(x, h - 0.12, z, w + 0.098, 0.242, d + 0.098, 0x858476)
  // Wind baffles over the flues and a drip flashing at the roof seam.
  const wide = w > d
  s.at([x, h, z], wide ? 0 : half, () => {
    const l = Math.max(w, d)
    s.cut(0, -0.042, 0, l + 0.169, 0.098, Math.min(w, d) + 0.162, 0.061, 0x595e55, 'zinc')
    for (const a of sides) {
      const u = l * (a > 0 ? 0.224 : -0.297)
      if (!wide && a < 0 && Math.abs(x) < 31.5) continue
      s.cut(u, 0.131, 0, 0.87, 0.246, 0.872, 0.082, 0x595955, 'plate')
      s.rod([u, 0.234, 0], [u, 0.476, 0], 0.336, dark, 'paint', 12)
      for (const y of [0.307, 0.412]) s.rod([u, y, 0], [u, y + 0.038, 0], 0.388, 0x8c9085, 'paint', 12, 0.364)
      s.rod([u, 0.463, 0], [u, 0.626, 0], 0.455, 0x7d8076, 'paint', 12, 0.112)
    }
    s.box(0, 0.043, -0.489, l - 0.44, 0.081, 0.054, 0x43473d)
  })
  faces(s, b, (l, k, across) => {
    const outside = (across ? z : x) * k > 0
    if (l === Math.min(w, d)) {
      s.box(0, 1.752, 0.013, l, 0.415, 0.026, team(x), 'concrete')
      s.panel(0, h * 0.661, 0.035, l * 0.784, 0.721, 0xbfc0b8, 'vent')
      s.box(0, h * 0.661 + 0.397, 0.05, l * 0.862, 0.093, 0.157, steel)
      for (const k of sides) {
        s.box(k * (l * 0.5 - 0.061), h * 0.51, 0.024, 0.084, h - 0.271, 0.099, 0x605e51)
        s.box(k * (l * 0.5 - 0.071), 0.393, 0.058, 0.113, 0.652, 0.082, 0x474e48)
        s.box(k * (l * 0.5 - 0.071), 0.585, 0.102, 0.079, 0.173, 0.017, 0xc99335)
      }
      s.panel(0, h * 0.661 - 0.446, 0.039, l * 0.772, 1.06, 0x5f4224, 'leak')
    } else {
      s.box(0, 0.813, 0.028, l, 0.146, 0.07, pine)
      if (outside) {
        s.tile(0, 2.211, 0.034, l - 0.32, 2.52, 0xadb8aa, 'zinc', 2)
        for (let j = -1; j <= 1; j++) s.box(j * (l / 2 - 0.143), h / 2, 0.048, 0.121, h - 0.228, 0.123, trim)
        s.panel(l * 0.194, 2.271, 0.055, l * 0.299, 0.882, 0x97978b, 'vent')
        for (const t of sides) {
          s.box(l * t * 0.064, 1.859, 0.119, 0.196, 0.51, 0.054, steel)
          s.rod([l * t * 0.061, 1.71, 0.178], [l * t * 0.061, 2.023, 0.178], 0.026, 0x272829)
          for (const a of sides)
            s.rod(
              [l * t * 0.061, 1.865 + a * 0.153, 0.118],
              [l * t * 0.061, 1.865 + a * 0.153, 0.188],
              0.034,
              dark,
            )
          for (const y of [1.142, 3.142]) s.box(t * (l * 0.5 - 0.321), y, 0.061, 0.231, 0.118, 0.088, steel)
        }
        s.box(0, 3.551, 0.068, l - 0.111, 0.162, 0.231, 0x4d5045)
        s.box(0, 0.917, 0.091, l - 0.129, 0.134, 0.205, 0x4d5045)
        s.panel(-l * 0.249, 2.784, 0.064, 0.77, 0.439, 0xafa98d, 'plate')
        s.panel(-l * 0.249, 2.784, 0.068, 0.571, 0.279, 0xe7c77b, 'hazard')
      } else {
        if (Math.abs(x) > 36) stripe(s, -l * 0.251, 1.847, 2.629, 1.376, team(x))
        else {
          s.tile(-l * 0.236, 1.711, 0.051, l * 0.387, 1.273, 0x706f62, 'vent')
          s.box(-l * 0.236, 2.529, 0.056, l * 0.392, 0.136, 0.129, 0x514f48)
          s.box(0, 0.986, 0.034, l, 0.236, 0.034, team(x), 'concrete')
          s.panel(-l * 0.326, 1.451, 0.066, 0.825, 2.09, 0x4d3b26, 'leak')
        }
        switchBox(s, l * 0.223, 1.887, 0.114, 0.746, 0.922, 'breaker', olive)
        for (const a of sides)
          s.rod([l * 0.223 + a * 0.092, 0, 0.107], [l * 0.223 + a * 0.092, 1.466, 0.107], 0.039, dark)
        s.pipe(
          [
            [l * 0.223, 2.239, 0.114],
            [l * 0.223, h - 0.526, 0.109],
            [l * 0.174, h - 0.364, 0.092],
            [-0.216, h - 0.364, 0.092],
          ],
          0.052,
          pine,
        )
        fixture(s, -0.523, h - 0.582, 0.066, 0.894)
      }
    }
  })
}

export function station(s: Stage, b: Block) {
  const ground = s.plan.blocks.find(o => o.kind === 'deck')!.top
  const { w, d, x, z, top: h } = b
  const height = h - ground
  shell(s, b, 0xc3c5b6, 'concrete')
  s.cut(x, ground + 0.198, z, w + 0.079, 0.396, d + 0.079, 0.138, steel)
  s.cut(x, h - 0.145, z, w + 0.088, 0.29, d + 0.088, 0.145, 0x565f63)
  s.box(x, h - 0.621, z, w + 0.036, 0.429, d + 0.036, 0xe4752d, 'concrete')
  faces(s, b, (l, k, across) => {
    s.at([0, ground, 0], 0, () => {
      for (const a of sides)
        s.box(a * (l / 2 - 0.117), height / 2, 0.034, 0.114, height - 0.061, 0.084, steel)
      if (across) {
        switchBox(s, 0.802, 1.439, 0.14, 0.847, 1.282, k === 1 ? 'radio' : 'breaker', pine)
        s.panel(-0.802, 1.504, 0.048, 1.066, 0.762, 0xd3cfc6, 'vent')
        for (const a of sides)
          s.rod([0.809 + a * 0.14, 0.186, 0.084], [0.809 + a * 0.14, 0.854, 0.084], 0.047, steel)
        s.rod([-0.041, 2.316, 0.108], [-0.041, h - ground, 0.108], 0.061, steel)
        fixture(s, 0, 2.254, 0.078, 1.141)
      } else if (k > 0) {
        s.box(0, 1.174, 0.039, 1.351, 2.348, 0.078, trim)
        s.box(0, 1.138, 0.094, 1.157, 2.213, 0.054, olive)
        s.panel(0, 1.556, 0.135, 0.749, 0.57, 0xc3bca5, 'grate')
        s.box(0.409, 1.045, 0.161, 0.157, 0.054, 0.082, cream)
        switchBox(s, 1.304, 1.469, 0.087, 0.416, 0.604)
        s.rod([1.304, 0.274, 0.076], [1.304, 1.301, 0.076], 0.042, pine)
        s.box(0, 0.177, 0.131, 1.127, 0.238, 0.038, steel, 'plate')
        s.sign('RX 17', 0, 2.041, 0.132, 0.822, 0.171, 0xe4d3a7)
      } else {
        s.tile(0, 1.448, 0.029, 1.863, 1.514, 0xb9b4a1, 'vent', 2, 1)
        for (const a of sides) s.rod([a * 0.337, 0.17, 0.129], [a * 0.337, height, 0.129], 0.046, steel)
        for (let j = 0; j < 9; j++)
          s.rod([-0.329, 0.323 + j * 0.317, 0.135], [0.329, 0.323 + j * 0.317, 0.135], 0.037, 0x96917c)
      }
    })
  })
}
