import * as T from 'three'
import { Kit, dark, iron, edge, rubber, XAXIS, ZAXIS } from './kit.ts'
import { cars, doorOffset, doors, trainOffset, trainX, type Transport } from '../insertions.ts'

const sides = [-1, 1]
const jade = 0x257878,
  stripe = 0x44bdaf,
  ivory = 0xe8e2c9,
  navy = 0x253747,
  amber = 0xf2a133
const sun = 0xffe9ac,
  glass = 0x2e444a
function door(side: number) {
  const k = new Kit()
  k.box(navy, [0, 0, 0], [0.064, 2.38, 0.851])
  k.box(ivory, [-0.034, 0, 0], [0.027, 2.33, 0.813])
  k.box(jade, [-0.053, -0.79, 0], [0.022, 0.724, 0.82])
  k.box(amber, [-0.073, -0.536, 0], [0.025, 0.119, 0.839])
  k.box(rubber, [-0.055, 0.374, 0], [0.024, 0.951, 0.62])
  k.box(glass, [-0.073, 0.374, 0], [0.021, 0.832, 0.52], undefined, 'lens')
  k.box(stripe, [-0.088, 0.697, 0], [0.015, 0.029, 0.495])
  k.box(iron, [-0.071, -0.24, -0.246 * side], [0.049, 0.213, 0.097])
  k.box(edge, [-0.103, -0.185, -0.246 * side], [0.04, 0.027, 0.113])
  for (const i of sides) k.tube(edge, [-0.079, -1.02, 0.317 * i], 0.024, 0.024, XAXIS, 6)
  k.box(navy, [-0.076, -0.82, 0], [0.014, 0.074, 0.588])
  k.box(rubber, [-0.071, 0, -0.397 * side], [0.039, 2.31, 0.031])
  return k.finish()
}
function car(front: boolean) {
  const k = new Kit()
  // Bogies, isolated rubber suspension and the brake housings.
  k.box(iron, [0, 0.712, 0], [3.374, 0.207, 13.04])
  k.box(navy, [0.58, 0.921, 0], [1.53, 0.396, 12.93])
  for (const s of sides) {
    for (const end of sides) {
      k.box(iron, [s * 1.422, 0.805, 4.897 * end], [0.425, 0.446, 2.65])
      k.box(dark, [1.668 * s, 0.804, 4.79 * end], [0.144, 0.163, 1.562])
      k.tube(rubber, [1.652 * s, 0.764, 4.79 * end], 0.174, 0.441)
      for (let j = 0; j < 4; j++)
        k.tube(iron, [1.654 * s, 0.63 + 0.086 * j, 4.79 * end], 0.183, 0.047, undefined, 8)
      for (const i of sides) {
        const z = 4.79 * end + i * 0.853
        k.tube(dark, [1.55 * s, 0.731, z], 0.426, 0.306, XAXIS, 16)
        k.tube(edge, [1.707 * s, 0.731, z], 0.291, 0.046, XAXIS, 16)
        k.tube(iron, [1.73 * s, 0.731, z], 0.186, 0.058, XAXIS, 10)
        k.tube(dark, [1.765 * s, 0.731, z], 0.087, 0.028, XAXIS, 6)
      }
    }
    for (let i = -2; i <= 2; i++) {
      const z = 2.51 * i
      k.box(dark, [1.47 * s, 3.45, z], [0.49, 0.46, 2.46])
      k.box(jade, [1.68 * s, 3.53, z], [0.135, 0.238, 2.47])
    }
  }
  k.box(0x878884, [0, 3.72, 0], [3.12, 0.245, 12.88])
  for (const z of [-4.1, 0, 4.1]) {
    k.box(iron, [0, 3.846, z], [1.62, 0.067, 2.212])
    for (let j = -5; j <= 5; j++) k.box(dark, [0, 3.889, z + 0.171 * j], [1.43, 0.038, 0.079])
  }
  const divide = doorOffset - 0.888
  // Platform side has two full-height gaps in the cladding. Door
  // hardware slides clear of the lit vestibule before the riders appear.
  for (const s of sides) {
    const spans =
      s === -1
        ? [
            [0, divide * 2],
            [4.953, 2.885],
            [-4.953, 2.885],
          ]
        : [[0, 12.81]]
    for (const [z, width] of spans) {
      k.box(ivory, [s * 1.576, 2.084, z], [0.251, 2.554, width])
      k.clad(
        new T.BoxGeometry(0.028, 0.796, width - 0.015),
        'silver',
        [s * 1.704, 1.322, z],
        undefined,
        'panel',
        0x54dcca,
      )
      k.box(stripe, [s * 1.73, 1.656, z], [0.034, 0.086, width - 0.03])
      k.box(navy, [s * 1.709, 0.937, z], [0.019, 0.151, width - 0.01])
      k.box(amber, [s * 1.728, 1.103, z], [0.03, 0.048, width - 0.02])
      const n = Math.round(width / 1.55),
        pitch = width / n
      for (let j = 0; j < n; j++) {
        const center = z + (j - (n - 1) / 2) * pitch
        k.box(navy, [s * 1.714, 2.474, center], [0.058, 1.139, pitch - 0.164])
        k.box(0x415157, [s * 1.749, 2.468, center], [0.024, 0.963, pitch - 0.296], undefined, 'lens')
        k.box(0xaeccc2, [s * 1.766, 2.858, center], [0.013, 0.063, pitch - 0.32])
        k.box(dark, [s * 1.771, 2.777, center], [0.012, 0.033, pitch - 0.269])
        k.box(iron, [s * 1.772, 1.916, center], [0.026, 0.047, pitch - 0.168])
        k.box(ivory, [s * 1.745, 1.299, center], [0.014, 0.085, 0.046])
        // Hinged inspection hatches under each saloon window.
        k.box(navy, [s * 1.726, 1.347, center], [0.018, 0.315, pitch - 0.194])
        k.box(jade, [s * 1.739, 1.347, center], [0.016, 0.28, pitch - 0.228])
        for (const i of sides) {
          k.box(edge, [s * 1.75, 1.473, center + i * pitch * 0.24], [0.018, 0.044, 0.163])
          k.box(iron, [s * 1.749, 1.262, center + i * pitch * 0.32], [0.02, 0.086, 0.032])
        }
        if (!j && z !== 0)
          for (let k1 = -1; k1 <= 1; k1++)
            k.box(navy, [s * 1.753, 1.341 + 0.056 * k1, center], [0.027, 0.027, 0.594])
      }
    }
  }
  for (const side of sides) {
    const z = doorOffset * side
    k.box(0xb29266, [-0.099, 1.948, z], [0.102, 2.472, 1.94])
    k.box(navy, [-0.171, 2.26, z], [0.082, 1.16, 1.5])
    k.box(glass, [-0.231, 2.26, z], [0.055, 0.944, 1.31], undefined, 'lens')
    k.box(0xb04f36, [-0.32, 1.386, z], [0.476, 0.45, 1.58])
    k.box(0x7a4632, [-0.477, 1.19, z], [0.663, 0.129, 1.58])
    k.box(iron, [-0.961, 0.768, z], [1.61, 0.103, 1.81])
    k.box(amber, [-1.723, 0.813, z], [0.142, 0.043, 1.76])
    for (let j = -3; j <= 3; j++) k.box(navy, [-1.737, 0.84, z + 0.247 * j], [0.118, 0.013, 0.117])
    for (const i of sides) {
      k.tube(amber, [-0.592, 1.993, z + 0.677 * i], 0.028, 2.256)
      k.box(iron, [-0.32, 1.537, z + 0.387 * i], [0.408, 0.11, 0.081])
    }
    k.box(sun, [-1.158, 3.112, z], [0.862, 0.059, 1.528], undefined, 'glow')
    k.box(navy, [-1.722, 3.211, z], [0.099, 0.267, 1.946])
    k.box(0x53e6a8, [-1.781, 3.214, z], [0.024, 0.078, 0.842], undefined, 'glow')
    for (const i of sides) {
      k.box(0x926440, [-0.848, 1.94, z + i * 0.947], [1.53, 2.312, 0.14])
      k.tube(amber, [-1.327, 1.922, z + 0.727 * i], 0.034, 2.238)
      k.box(dark, [-1.679, 1.956, z + 0.888 * i], [0.072, 2.439, 0.039])
      k.tube(0xff9c4e, [-1.735, 1.705, z + 0.962 * i], 0.081, 0.073, XAXIS, 8, 'glow')
    }
  }

  for (const side of sides) {
    const cab = side === -1 ? front : !front
    k.box(ivory, [0, 2.03, side * 6.37], [3.306, 2.62, 0.313])
    k.box(jade, [0, 1.137, side * 6.52], [3.265, 0.767, 0.071])
    k.box(amber, [0, 1.472, side * 6.568], [3.208, 0.112, 0.029])
    k.box(navy, [0, 2.55, side * 6.539], [3.13, 1.437, 0.078])
    for (const i of sides) {
      k.box(glass, [0.73 * i, 2.55, side * 6.583], [1.33, 1.137, 0.029], undefined, 'lens')
      k.box(0x86aba9, [0.73 * i, 2.986, side * 6.603], [1.29, 0.055, 0.02])
      k.box(dark, [0.739 * i, 2.161, side * 6.609], [0.972, 0.021, 0.022], [0, 0, i * 0.137])
      k.box(navy, [i * 1.22, 1.361, 6.523 * side], [0.492, 0.402, 0.18])
      k.tube(iron, [i * 1.23, 1.36, 6.642 * side], 0.157, 0.108, ZAXIS)
      k.tube(cab && front ? sun : 0xff5238, [i * 1.23, 1.36, 6.701 * side], 0.115, 0.015, ZAXIS, 12, 'glow')
    }
    k.box(navy, [0, 3.41, side * 6.525], [2.229, 0.399, 0.109])
    k.box(cab ? sun : amber, [0, 3.411, side * 6.592], [1.9, 0.127, 0.034], undefined, 'glow')
    k.box(rubber, [0, 0.807, 6.436 * side], [2.45, 0.24, 0.326])
    k.box(iron, [0, 0.839, 6.596 * side], [0.816, 0.321, 0.251])
    for (let i = 0; i < 4; i++) k.box(navy, [0, 1.063 + i * 0.088, side * 6.593], [1.324, 0.044, 0.057])
  }
  return k.finish()
}

let parts: T.Group[] | undefined
export function serviceTrain() {
  parts ??= [car(true), car(false), door(-1), door(1)]
  const root = new T.Group()
  const leaves: T.Group[] = []
  for (const [i, z] of cars.entries()) {
    const coach = parts[i].clone()
    root.add(coach)
    coach.position.z = z
    for (const d of sides)
      for (let j = 0; j < 2; j++) {
        const leaf = parts[2 + j].clone()
        leaf.position.set(-1.725, 1.96, z + d * doorOffset)
        root.add(leaf)
        leaves.push(leaf)
      }
  }
  function update(v: Transport, t: number) {
    root.position.set(trainX, 0, trainOffset(v, t))
    const open = doors(v, t)
    for (const [j, o] of leaves.entries()) {
      const entry = j % 4 < 2 ? -1 : 1,
        side = j % 2 ? 1 : -1
      o.position.z = cars[Math.floor(j / 4)] + entry * doorOffset + side * (0.43 + open * 0.884)
      o.position.x = -1.731 - 0.097 * Math.min(1, open * 6)
    }
  }
  return { root, update }
}
