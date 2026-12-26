import { Stage, sides } from './stage.ts'
import { dark, steel } from './structure.ts'
import { carCount, carPitch, railZ, railHeight } from '../cycles.ts'

const iron = 0x322c30,
  orange = 0xea6220,
  cream = 0xffcc74,
  blue = 0x26445a

function underframe(s: Stage, length: number) {
  s.box(0, 0.894, 0, length, 0.314, 2.72, iron)
  s.box(0, 0.527, 0, length - 0.5, 0.568, 1.77, dark)
  for (const a of sides) {
    s.box(a * (length / 2 + 0.143), 0.751, 0, 0.445, 0.262, 0.518, steel)
    const x = a * (length / 2 - 1.616)
    for (const k of sides) {
      s.box(x, 0.48, k * 0.901, 2.717, 0.295, 0.425, 0x413637)
      s.box(x, 0.602, k * 1.217, 2.388, 0.103, 0.091, steel)
      for (const t of [-1, 0, 1]) s.box(x, 0.392 + 0.066 * t, k * 1.238, 0.419, 0.034, 0.102, 0x785b4a)
      s.box(0, 0.897, 1.368 * k, length, 0.069, 0.025, 0xe7b380)
      for (const j of sides) {
        const axle = x + j * 0.754
        s.rod([axle, 0.417, 0.586 * k], [axle, 0.417, k * 1.196], 0.363, iron, 'paint', 12)
        s.rod([axle, 0.417, 1.187 * k], [axle, 0.417, 1.24 * k], 0.168, 0x786151)
        s.rod([axle, 0.417, 1.235 * k], [axle, 0.417, 1.286 * k], 0.094, iron, 'paint', 6)
        s.beam([axle, 0.422, 1.261 * k], [x, 0.279, 1.261 * k], 0.065, steel, 0.077)
      }
    }
  }
}

// Short hood to the east, high cab and handrails around both gangways.
function diesel(s: Stage) {
  underframe(s, 11.64)
  s.cut(-1.444, 2.31, 0, 7.321, 2.642, 2.144, 0.14, orange)
  s.cut(3.06, 2.583, 0, 2.83, 3.1, 2.745, 0.17, blue)
  s.cut(3.008, 4.102, 0, 3.357, 0.275, 3.018, 0.169, cream)
  s.cut(4.842, 1.632, 0, 1.422, 1.231, 2.258, 0.206, orange)
  s.box(5.6, 0.598, 0, 0.247, 0.562, 2.567, iron)
  for (const k of sides) {
    for (const [x, width] of [
      [-1.638, 6.899],
      [3.08, 2.661],
    ]) {
      const z = k * (x < 0 ? 1.075 : 1.383)
      s.box(x, 1.37, z, width, 0.49, 0.024, blue)
      s.box(x, 1.613, z, width, 0.129, 0.053, cream)
    }
    for (let i = 0; i < 6; i++) {
      const x = -4.587 + i * 0.942
      s.box(x, 2.751, 1.079 * k, 0.818, 1.332, 0.036, iron)
      for (let j = 0; j < 6; j++) s.box(x, 2.241 + j * 0.197, 1.12 * k, 0.794, 0.067, 0.067, 0x836355)
      s.box(x, 1.896, 1.094 * k, 0.107, 0.211, 0.049, 0x9f401c)
    }
    for (let i = 0; i < 2; i++) {
      const x = 2.468 + i * 1.171
      s.box(x, 3.191, k * 1.377, 1.136, 1.362, 0.071, iron)
      s.box(x, 3.173, k * 1.422, 1.023, 1.166, 0.033, i ? 0xffbc72 : 0x697c88, 'lamp')
      s.box(x, 3.462, k * 1.451, 1.021, 0.043, 0.026, blue)
    }
    // Recessed cab steps, wipers and a sun shade on the engine side.
    s.box(3.021, 3.88, k * 1.496, 2.787, 0.072, 0.339, blue)
    s.box(3.081, 2.477, k * 1.407, 2.669, 0.107, 0.124, 0x969a92)
    s.beam([3.326, 2.579, k * 1.465], [4.088, 3.343, k * 1.465], 0.034, iron)
    s.box(2.261, 1.748, k * 1.408, 0.798, 0.417, 0.042, 0x172c38)
    for (let j = 0; j < 3; j++) s.box(2.252, 1.621 + 0.128 * j, k * 1.453, 0.717, 0.043, 0.096, steel)
    for (const a of sides)
      s.rod([4.876 + a * 0.333, 0.384, 1.416 * k], [4.876 + a * 0.333, 2.37, 1.416 * k], 0.041, cream)
    for (let j = 0; j < 4; j++) s.box(4.876, 0.346 + 0.257 * j, 1.388 * k, 0.71, 0.073, 0.108, 0xac8052)
    s.box(4.461, 3.153, k * 0.611, 0.08, 1.331, 1.112, iron)
    s.box(4.514, 3.138, k * 0.611, 0.052, 1.129, 1.01, 0xe5a568, 'lamp')
    s.rod([4.455, 3.826, k * 0.223], [4.648, 3.826, k * 0.223], 0.151, iron)
    s.rod([4.645, 3.826, k * 0.223], [4.667, 3.826, k * 0.223], 0.124, 0xffffdb, 'lamp')
    s.rod([5.44, 1.716, k * 0.733], [5.59, 1.716, k * 0.733], 0.152, 0xffeeac, 'lamp')
    s.rod([-5.639, 2.101, k * 1.353], [1.566, 2.101, k * 1.353], 0.041, cream)
    for (let i = 0; i < 6; i++) {
      const x = -5.612 + i * 1.426
      s.rod([x, 0.981, k * 1.353], [x, 2.101, k * 1.353], 0.033, cream)
    }
    s.rod([0.811, 3.594, 0.405 * k], [0.811, 4.043, 0.405 * k], 0.225, dark)
    s.rod([2.316, 4.332, 0.245 * k], [3.196, 4.332, 0.245 * k], 0.054, iron, 'paint', 8, 0.158)
  }
  for (const x of [-3.693, -2.144, -0.595]) s.rod([x, 3.588, 0], [x, 3.824, 0], 0.714, steel, 'paint', 12)
  for (let i = 0; i < 7; i++) {
    const z = -1.127 + i * 0.371
    s.beam([5.733, 0.358, z], [5.733, 0.847, z + 0.285], 0.122, cream, 0.062)
  }
}

function wagon(s: Stage, i: number) {
  underframe(s, carPitch - 0.357)
  const color = [0x346579, 0xe3d2ae, 0xb64a27, 0x62868e, 0xd19e46][i]
  if (i === 1 || i === 3) {
    s.rod([-4.24, 2.417, 0], [4.24, 2.417, 0], 1.31, color, 'paint', 20)
    for (const k of sides) {
      s.rod([4.235 * k, 2.417, 0], [4.853 * k, 2.417, 0], 1.31, color, 'paint', 20, 1.029)
      for (const x of [1.81, 3.87])
        s.rod([k * x, 2.417, 0], [k * (x + 0.147), 2.417, 0], 1.335, iron, 'paint', 20)
      s.box(k * 2.995, 1.255, 0, 1.295, 0.446, 2.232, dark)
      s.rod([k * 0.39, 0.91, 1.338], [k * 0.39, 4.049, 1.338], 0.042, dark)
    }
    s.rod([0, 3.694, 0], [0, 4.029, 0], 0.506, iron)
    s.box(0, 3.858, 0, 3.05, 0.124, 1.735, steel)
    for (const k of sides) {
      for (const a of sides) s.rod([1.42 * k, 3.81, a * 0.804], [1.42 * k, 4.488, a * 0.804], 0.04, iron)
      s.box(0, 4.454, 0.804 * k, 2.89, 0.06, 0.065, iron)
      s.box(2.647 * k, 2.411, 1.324, 0.866, 0.468, 0.041, 0x513a32)
      for (let j = 0; j < 3; j++)
        s.box(2.647 * k, 2.325 + j * 0.092, 1.35, 0.637 - j * 0.031, 0.041, 0.021, cream)
    }
    for (let j = 0; j < 9; j++) s.box(0, 1.278 + j * 0.327, 1.335, 0.873, 0.05, 0.075, steel)
    return
  }
  s.box(0, 2.481, 0, 9.854, 2.891, 2.573, color)
  // Sliding doors sit on separate tracks over the fluted metal sides.
  s.box(0, 2.445, 1.379, 3.136, 2.677, 0.142, iron)
  s.box(0, 2.445, 1.464, 2.969, 2.511, 0.09, color)
  for (let j = -4; j <= 4; j++) s.box(0, 2.464 + j * 0.263, 1.541, 2.883, 0.068, 0.072, 0x815849)
  for (const k of sides) {
    s.box(0, 2.448 + k * 1.317, 1.531, 5.147, 0.083, 0.114, 0x55413b)
    s.box(1.429 * k, 2.467, 1.537, 0.098, 2.526, 0.115, steel)
    s.rod([1.294 * k, 1.86, 1.625], [1.294 * k, 2.573, 1.625], 0.047, cream)
    for (const a of sides) s.box(k * 1.294, 2.227 + a * 0.331, 1.553, 0.171, 0.089, 0.142, dark)
  }
  s.box(0, 3.927, 0, 9.913, 0.117, 2.715, iron)
  for (let j = -13; j <= 13; j++) {
    const x = j * 0.375
    if (Math.abs(j) >= 5)
      s.box(x, 2.507, 1.299, 0.107, 2.753, 0.143, i === 0 ? 0x224351 : i === 2 ? 0x7d3829 : 0xa77032)
    if (j % 4 === 0) s.box(x, 1.186, 1.346, 0.196, 0.146, 0.022, cream)
  }
  for (const k of sides) {
    s.box(k * 4.872, 2.509, 1.326, 0.136, 2.883, 0.131, iron)
    s.box(k * 3.61, 3.267, 1.398, 1.787, 0.398, 0.031, cream)
    for (let j = 0; j < 3; j++)
      s.beam(
        [k * 3.61 - 0.505 + j * 0.396, 3.109, 1.422],
        [k * 3.61 - 0.221 + j * 0.396, 3.425, 1.422],
        0.152,
        color,
        0.036,
      )
    s.box(k * 3.598, 1.738, 1.387, 1.674, 0.426, 0.069, iron)
    for (let j = 0; j < 4; j++)
      s.box(k * 3.63, 1.62 + 0.079 * j, 1.432, 1.51 - j * 0.177, 0.028, 0.022, 0xdeba8d)
    for (let j = -2; j <= 2; j++) s.box(k * 4.941, 2.515 + j * 0.481, 0, 0.143, 0.117, 2.511, color)
  }
}

export function yardTrain(s: Stage) {
  // The quay track runs behind the mesh fence and clears the crane bogies.
  s.mechanism('train', () => {
    s.at([-6, railHeight, railZ], 0, () => diesel(s))
    for (let i = 0; i < carCount; i++)
      s.at([-12 - carPitch * (i + 0.5), railHeight, railZ], 0, () => wagon(s, i))
  })
  for (const k of sides) s.plume(-5.189, railHeight + 4.012, railZ + 0.405 * k, 0.937, 0x4c4141, 'exhaust')
  for (const k of sides) {
    const x = k * 12,
      z = -31.7
    s.box(x, 0.435, z, 0.541, 0.874, 0.554, iron)
    s.rod([x, 0.664, z], [x, 5.447, z], 0.101, 0xa8a096)
    s.box(x, 4.185, z, 1.851, 0.535, 0.14, 0x16151a)
    s.beam([x - 0.729, 4.62, z], [x + 0.729, 5.616, z], 0.149, cream, 0.102)
    s.beam([x - 0.729, 5.616, z], [x + 0.729, 4.62, z], 0.149, cream, 0.102)
    for (const a of sides) {
      const u = x + a * 0.454
      s.rod([u, 4.189, z], [u, 4.189, z + 0.24], 0.389, iron, 'paint', 16)
      s.rod([u, 4.189, z + 0.24], [u, 4.189, z + 0.271], 0.263, 0xff3017, 'crossing', 16)
      s.box(u, 4.524, z + 0.248, 0.721, 0.061, 0.594, dark)
    }
  }
}
