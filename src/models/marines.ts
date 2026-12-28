import * as T from 'three'
import { Kit, XAXIS, ZAXIS, dark, edge, rubber, iron } from './kit.ts'
import { berth, dropZone, travel, type Transport } from '../insertions.ts'
const sides = [-1, 1]
const olive = 0x5f6a58,
  smoke = 0x3b4844,
  brass = 0xcf8d36,
  navy = 0x273843,
  glass = 0x3f6473,
  scarlet = 0xca472b
const lamp = 0xffd59a
type XYZ = [number, number, number]
function strut(k: Kit, a: XYZ, b: XYZ, r: number, color: number) {
  const u = new T.Vector3(...a),
    v = new T.Vector3(...b).sub(u)
  const mid = u.addScaledVector(v, 0.5)
  const g = new T.CylinderGeometry(r, r, v.length(), 7)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()))
  k.part(g, color, 'paint', mid.toArray())
}

// The troop carrier flies nose east. The port door and the mounting
// spar face the hangar, clear of the landing skids and turbine housings.
function fuselage() {
  const k = new Kit()
  // Separate belly, roof and bulkheads leave an open bay on each side.
  k.loft(
    olive,
    [
      [-1.13, 2.96, 0.69, 0.3],
      [-0.784, 3.84, 1.21, 0.47],
      [-0.722, 4.01, 1.39, 0.47],
    ],
    16,
    'paint',
  )
  k.loft(
    olive,
    [
      [0.533, 4.14, 1.451, 0.42],
      [0.89, 3.52, 1.23, 0.19],
      [1.06, 3.09, 0.887],
    ],
    16,
    'paint',
  )
  k.loft(
    olive,
    [
      [-0.806, 0.895, 1.17, -2.844],
      [-0.361, 1.22, 1.326, -2.932],
      [0.36, 1.187, 1.288, -2.88],
      [0.748, 0.977, 1.06, -2.645],
    ],
    12,
    'paint',
  )
  k.loft(
    olive,
    [
      [-0.877, 1.129, 1.18, 3.153],
      [-0.363, 1.368, 1.28, 3.306],
      [0.749, 1.196, 1.081, 3.04],
    ],
    12,
    'paint',
  )
  // Angular glasshouse and structural frames around each pane.
  k.loft(
    glass,
    [
      [-0.291, 1.277, 1.336, 3.65],
      [0.21, 1.091, 1.325, 3.6],
      [0.89, 0.858, 0.934, 3.05],
    ],
    10,
    'lens',
  )
  k.loft(
    smoke,
    [
      [-0.79, 1.117, 1.075, 3.41],
      [-0.41, 1.267, 1.257, 3.613],
      [-0.275, 1.27, 1.319, 3.65],
    ],
    10,
    'paint',
  )
  strut(k, [4.92, -0.31, 0], [3.9, 0.91, 0], 0.07, navy)
  // A recessed, lit troop bay leaves a real opening under the rope rail.
  k.box(dark, [0.07, -0.173, 0], [4.49, 1.67, 1.358])
  for (const i of sides) {
    k.clad(new T.BoxGeometry(4.12, 1.41, 0.052), 'steel', [0.021, -0.07, 0.693 * i])
    k.box(iron, [0, -0.731, 1.149 * i], [4.176, 0.117, 0.941])
    k.box(brass, [0, -0.664, 1.566 * i], [4.121, 0.061, 0.12])
    k.box(lamp, [-0.106, 0.554, 1.087 * i], [2.387, 0.049, 0.162], undefined, 'glow')
    for (const j of [-1, 0, 1]) {
      const x = j * 1.16
      k.clad(new T.BoxGeometry(0.879, 0.633, 0.186), 'olive', [x, -0.055, 0.876 * i], [i * 0.125, 0, 0])
      k.box(rubber, [x, -0.409, 1.044 * i], [0.9, 0.132, 0.748])
      for (const h of sides) {
        k.box(dark, [x + 0.234 * h, -0.068, 1.003 * i], [0.083, 0.643, 0.037], [i * 0.127, 0, -h * 0.175])
        k.box(iron, [x + 0.191 * h, -0.219, 1.052 * i], [0.11, 0.097, 0.049])
      }
    }
  }
  k.box(rubber, [0, -0.802, 0], [5.33, 0.137, 3.04])
  k.box(navy, [0.06, 0.776, 0], [4.94, 0.267, 2.82])
  k.tube(smoke, [-6.17, 0.361, 0], 0.97, 7.218, [0, 0, Math.PI * 0.459], 10, 'paint', 0.243)
  k.box(olive, [-9.61, 1.46, 0], [0.971, 2.69, 0.267], [0, 0, 0.323])
  k.box(scarlet, [-10.01, 2.617, 0], [1.02, 0.325, 0.294], [0, 0, 0.323])
  k.box(smoke, [-8.315, 0.821, 0], [0.684, 0.136, 4.115])
  k.box(0xff3921, [-10.055, 2.827, 0], [0.286, 0.13, 0.17], undefined, 'glow')
  k.box(dark, [0.02, 1.127, 0], [3.62, 0.527, 1.804])
  k.tube(iron, [0, 1.543, 0], 0.163, 1.027)
  k.tube(dark, [0, 1.473, 0], 0.41, 0.456, undefined, 10, 'paint', 0.282)
  k.tube(iron, [0, 1.893, 0], 0.342, 0.102)
  k.ball(dark, [3.586, -0.854, 0], [0.376, 0.272, 0.361])
  k.tube(lamp, [3.739, -0.98, -0.112], 0.127, 0.473, [0, 0, -2.23], 12, 'glow')
  k.box(iron, [0, 0.651, -1.711], [5.01, 0.12, 0.209])
  for (const x of [-2.2, 0, 2.2]) {
    k.box(brass, [x, 0.576, -1.716], [0.146, 0.22, 0.225])
    k.tube(dark, [x, 0.677, -1.375], 0.061, 0.834, ZAXIS)
  }
  for (const i of sides) {
    strut(k, [4.497, -0.307, 1.086 * i], [3.597, 0.848, 0.836 * i], 0.061, olive)
    strut(k, [3.483, -0.351, 1.31 * i], [2.93, 0.898, 0.944 * i], 0.057, smoke)
    k.box(olive, [2.633, 0.065, 1.272 * i], [0.123, 1.363, 0.099], [i * 0.14, 0.022, 0.17])
    k.box(steelBlue, [0.08, 0.506, 1.49 * i], [3.98, 0.167, 0.116])
    k.box(olive, [2.48, 0.075, 1.312 * i], [0.51, 1.626, 0.386])
    k.box(olive, [-2.39, 0.075, 1.271 * i], [0.431, 1.626, 0.484])
    for (const end of sides) k.box(iron, [end * 2.084, -0.047, 1.032 * i], [0.184, 1.451, 0.893])
    k.tube(iron, [0, -0.887, 1.426 * i], 0.057, 4.586, XAXIS, 8)
    for (const end of sides) {
      k.box(olive, [2.164 * end, -0.132, 1.493 * i], [0.183, 1.644, 0.183])
      k.box(brass, [1.948 * end, 0.031, 1.49 * i], [0.04, 1.228, 0.038])
      k.box(0xf07236, [1.325 * end, 0.467, 1.525 * i], [0.668, 0.066, 0.046], undefined, 'glow')
      k.box(redOrange, [1.381 * end, -0.562, 1.501 * i], [0.784, 0.32, 0.053])
      strut(k, [end * 1.57, -0.752, 0.83 * i], [end * 1.796, -1.518, 1.38 * i], 0.079, iron)
    }
    k.tube(dark, [0.128, -1.489, 1.39 * i], 0.094, 5.522, XAXIS, 9)
    strut(k, [2.864, -1.489, 1.39 * i], [3.32, -1.23, 1.39 * i], 0.094, dark)
    k.tube(olive, [-0.98, 1.047, i * 0.856], 0.513, 3.713, XAXIS, 12)
    k.tube(dark, [0.938, 1.047, i * 0.856], 0.425, 0.137, XAXIS)
    k.tube(iron, [1.01, 1.047, i * 0.856], 0.241, 0.15, XAXIS)
    k.tube(iron, [-3.068, 1.047, 0.86 * i], 0.346, 0.665, XAXIS)
    k.tube(rubber, [-3.409, 1.047, 0.86 * i], 0.257, 0.03, XAXIS)
    for (let a = 0; a < 7; a++)
      k.box(dark, [-2.245 + 0.136 * a, 1.11, i * 1.341], [0.059, 0.38, 0.052], [0, 0, 0.215])
    k.box(i < 0 ? 0xff3024 : 0x60e393, [-8.33, 0.864, 2.043 * i], [0.32, 0.171, 0.143], undefined, 'glow')
  }
  return k.finish()
}
const redOrange = 0x893c2c,
  steelBlue = 0x3c4850
function rotor(tail = false) {
  const k = new Kit()
  k.tube(iron, [0, 0, 0], tail ? 0.153 : 0.354, tail ? 0.126 : 0.206)
  const count = tail ? 4 : 5,
    length = tail ? 1.19 : 7.62
  for (let j = 0; j < count; j++) {
    const a = (2 * Math.PI * j) / count
    const blade = (d: number, h: number, l: number, w: number, c: number) => {
      k.box(c, [Math.cos(a) * d, h, -Math.sin(a) * d], [l, tail ? 0.045 : 0.076, w], [0, a, 0])
    }
    blade(length * 0.5, 0, length * 0.93, tail ? 0.144 : 0.355, dark)
    blade(length * 0.95, 0, length * 0.074, tail ? 0.155 : 0.357, brass)
    blade(length * 0.111, 0.025, length * 0.189, tail ? 0.095 : 0.194, iron)
  }
  return k.finish()
}
let airframe: T.Group | undefined, main: T.Group | undefined, tail: T.Group | undefined
export function gunship() {
  const root = (airframe ??= fuselage()).clone()
  const hub = (main ??= rotor()).clone(),
    fan = (tail ??= rotor(true)).clone()
  root.add(hub, fan)
  hub.position.set(0, 2.014, 0)
  fan.position.set(-9.736, 1.49, -0.279)
  fan.rotation.x = Math.PI / 2
  const update = (v: Transport, t: number) => {
    const d = travel(v, t)
    root.position.set(
      dropZone.x - 41 * d,
      7.69 + d * 4 + 0.083 * Math.sin(3.21 * t),
      dropZone.z + 1.71 + 4 * d,
    )
    root.rotation.set(
      0.014 * Math.sin(t * 2) + 0.195 * d,
      -0.26 * d,
      Math.sin(t * 2.41) * 0.014 + (t < v.open ? -0.107 : 0.097) * d,
    )
    hub.rotation.y = t * 23.7
    fan.rotation.y = t * 48.01
  }
  return { root, update }
}
// The launch backs away from the ladders once the team has cleared
// the gunwale. Its cabin sits to starboard to leave an open boarding deck.
function launch() {
  const k = new Kit()
  k.loft(
    navy,
    [
      [-4.56, 0.65, 3.65, 0, 0.535],
      [-3.24, 1.352, 4.669, 0, 0.277],
      [-1.34, 1.96, 5.931],
      [-0.17, 1.96, 6.114],
      [-0.025, 1.83, 5.892],
    ],
    12,
    'paint',
  )
  k.loft(
    scarlet,
    [
      [-1.78, 1.871, 5.744],
      [-1.54, 1.961, 5.96],
    ],
    12,
    'paint',
  )
  k.loft(
    iron,
    [
      [-0.054, 1.876, 5.966],
      [0.015, 1.862, 5.937],
    ],
    12,
    'paint',
  )
  k.clad(new T.BoxGeometry(1.677, 0.248, 8.612), 'grip', [-1.165, -0.111, 0])
  for (const z of [-2.62, -1.75, -0.88, 0.88, 1.75, 2.62]) {
    k.box(iron, [-1.232, 0.019, z], [1.39, 0.013, 0.046])
    for (const x of [-0.718, -1.838]) k.tube(edge, [x, 0.042, z], 0.038, 0.032, undefined, 6)
  }
  for (const sign of sides) {
    // Break up the long inflatable rub rail with chained fenders.
    for (const j of [-1, 0, 1]) {
      const z = 2.68 * j
      k.part(
        new T.TorusGeometry(0.359, 0.145, 6, 14),
        rubber,
        'paint',
        [2.039 * sign, -0.907, z],
        [0, Math.PI / 2, 0],
      )
      k.part(
        new T.TorusGeometry(0.262, 0.029, 5, 14),
        iron,
        'paint',
        [2.136 * sign, -0.907, z],
        [0, Math.PI / 2, 0],
      )
      k.tube(iron, [1.831 * sign, -0.195, z], 0.047, 0.562, ZAXIS)
      strut(k, [1.831 * sign, -0.124, z], [2.043 * sign, -0.618, z], 0.043, brass)
    }
    // Low profile bow fairleads with paired horns.
    for (const x of [-0.726, 0.726]) {
      k.box(iron, [x, 0.058, sign * 4.704], [0.421, 0.082, 0.36])
      for (const j of sides) k.tube(iron, [x, 0.157, sign * 4.704 + j * 0.094], 0.046, 0.182)
      k.tube(edge, [x, 0.231, sign * 4.704], 0.059, 0.476, ZAXIS)
    }
  }
  for (const i of sides) {
    k.tube(rubber, [1.918 * i, -0.654, 0], 0.244, 7.71, ZAXIS)
    for (let j = 0; j < 8; j++) k.tube(iron, [1.931 * i, -0.65, (j - 3.5) * 0.998], 0.25, 0.13, ZAXIS)
    for (const j of sides) strut(k, [i * 1.94, -0.65, j * 3.78], [i * 0.65, -0.52, 5.57 * j], 0.208, dark)
    k.box(dark, [0.743 * i, -1.014, 5.48], [0.94, 1.677, 0.81], [0.16, 0, 0])
    k.box(iron, [0.743 * i, -0.387, 5.583], [0.87, 0.37, 0.806], [0.16, 0, 0])
    for (let j = 0; j < 4; j++) k.box(dark, [0.743 * i, -0.366 - 0.061 * j, 5.997], [0.627, 0.043, 0.027])
  }
  for (const z of [-3.5, 0, 3.5]) {
    k.box(steelBlue, [-1.765, 0.016, z], [1.015, 0.063, 1.08])
    for (let j = 0; j < 5; j++)
      k.box(j % 2 ? brass : navy, [-2.18, 0.059, z + 0.201 * (j - 2)], [0.141, 0.038, 0.178])
  }
  k.box(smoke, [0.621, 0.623, -0.229], [1.93, 1.222, 2.979])
  k.box(navy, [0.621, 1.573, -0.23], [1.807, 0.82, 2.656])
  k.box(edge, [0.621, 2.046, -0.23], [2.012, 0.103, 2.903])
  k.box(iron, [0.617, 2.148, -0.23], [1.892, 0.143, 2.765])
  for (const i of sides) {
    k.box(glass, [0.621 + i * 0.91, 1.575, -0.23], [0.067, 0.682, 2.441], undefined, 'lens')
    for (const offset of sides)
      k.box(iron, [0.621 + i * 0.943, 1.539, -0.23 + offset * 0.488], [0.076, 0.871, 0.083])
    k.box(glass, [0.621, 1.58, -0.23 + i * 1.339], [1.586, 0.646, 0.067], undefined, 'lens')
    k.box(iron, [0.621, 1.564, -0.23 + i * 1.377], [0.092, 0.754, 0.096])
    k.box(i === 1 ? 0x63ec80 : 0xff3021, [0.621 + i, 2.17, -0.335], [0.258, 0.174, 0.371], undefined, 'glow')
    k.box(lamp, [0.621 + i * 0.516, 1.956, -1.713], [0.353, 0.122, 0.149], undefined, 'glow')
    k.box(redOrange, [0.603, 0.42, -0.25 + 3.243 * i], [1.494, 0.776, 1.409])
    const z = -0.25 + 3.243 * i
    k.clad(new T.BoxGeometry(1.542, 0.13, 1.411), 'olive', [0.603, 0.84, z])
    for (const sign of sides) {
      const x = 0.61 + sign * 0.471
      k.box(rubber, [x, 0.488, z], [0.094, 0.857, 1.465])
      for (const j of sides) {
        k.box(brass, [x, 0.621, z + 0.736 * j], [0.126, 0.143, 0.055])
        k.box(dark, [x, 0.633, z + 0.771 * j], [0.068, 0.055, 0.023])
      }
    }
    k.box(iron, [0.596, 0.38, z + 0.741 * i], [0.288, 0.158, 0.034])
    k.box(0xffdb90, [0.596, 0.404, z + 0.764 * i], [0.244, 0.052, 0.019])
    k.box(edge, [0.621, 1.81, -0.23 + 1.386 * i], [1.682, 0.06, 0.023])
    strut(k, [0.758, 1.32, -0.23 + 1.4 * i], [1.213, 1.597, -0.23 + 1.4 * i], 0.023, rubber)
    k.tube(iron, [0.621, 0.62, -0.23 + 1.51 * i], 0.051, 1.58, XAXIS)
    for (let j = 0; j < 4; j++)
      k.box(dark, [0.621, 0.284 + 0.064 * j, -0.23 + 1.506 * i], [1.138, 0.038, 0.025])
    k.box(iron, [1.614, 1.22, 0.714 * i], [0.138, 0.281, 0.068])
    k.box(glass, [1.741, 1.36, 0.714 * i], [0.077, 0.492, 0.277], undefined, 'lens')
    k.tube(iron, [1.614, 0.468, 2.958 * i], 0.053, 0.987)
  }
  strut(k, [1.628, 0.943, -2.945], [1.628, 0.943, 2.945], 0.046, edge)
  k.tube(iron, [0.708, 2.934, 0.276], 0.062, 1.487)
  k.tube(dark, [0.709, 3.36, 0.276], 0.259, 0.224, undefined, 12)
  k.tube(0xffc76c, [0.709, 3.524, 0.276], 0.125, 0.106, undefined, 10, 'glow')
  return k.finish()
}
let hull: T.Group | undefined
export function boat() {
  const root = (hull ??= launch()).clone()
  function update(v: Transport, t: number) {
    const d = travel(v, t)
    root.position.set(berth + 2.58 + 27 * d, -2.638 + (0.046 + d * 0.26) * Math.sin(t * 1.96), 4.5 + 13 * d)
    root.rotation.set(
      0.023 * Math.cos(t * 1.82),
      1.12 * Math.min(1, Math.sqrt(d) * 1.66),
      Math.sin(t * 2.4) * 0.022,
    )
  }
  return { root, update }
}
