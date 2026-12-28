import * as T from 'three'
import { Kit, dark, edge, iron, rubber, ZAXIS, XAXIS } from './kit.ts'
import { panelBottom, panelDepth, panelHeight, panelWidth } from '../equipment.ts'
import type { Payload } from '../rules.ts'

const saffron = 0xeaa038,
  enamel = 0x982f27,
  sides = [-1, 1]
// The front plane, sight port and exposed boot gap use the combat
// dimensions. The bearer grips the back bar with his free hand.
export function bulwark() {
  const k = new Kit()
  const h = panelHeight,
    w = panelWidth,
    mid = panelBottom + h / 2,
    z = -panelDepth
  k.clad(
    new T.BoxGeometry(w - 0.06, h - 0.04, 0.085),
    'steel',
    [0, mid, z + 0.032],
    undefined,
    'panel',
    0x929ba1,
  )
  k.box(iron, [0, mid - 0.184, z - 0.026], [w - 0.2, 0.97, 0.06])
  k.box(dark, [0, mid - 0.18, z - 0.071], [0.68, 0.86, 0.042])
  for (const i of sides) {
    const x = i * (w / 2 - 0.039)
    k.box(rubber, [x, mid, z + 0.014], [0.08, h, 0.145])
    k.box(saffron, [x, mid - 0.038, z - 0.057], [0.067, h - 0.23, 0.035])
    k.box(iron, [0, mid + i * (h / 2 - 0.023), z + 0.021], [w, 0.047, 0.137])
    k.box(0x803925, [i * 0.434, mid - 0.18, z - 0.075], [0.146, 0.947, 0.058], [0, i * 0.17, 0])
    k.box(saffron, [i * 0.438, mid - 0.19, z - 0.109], [0.067, 0.901, 0.034], [0, i * 0.17, 0])
    for (let j = 0; j < 3; j++) {
      k.box(
        saffron,
        [i * 0.096, mid + 0.019 - j * 0.125, z - 0.102],
        [0.226, 0.067, 0.023],
        [0, 0, i * -0.52],
      )
    }
    k.box(iron, [i * 0.405, mid, z + 0.137], [0.13, 0.68, 0.13])
    for (let j = 0; j < 7; j++)
      k.tube(edge, [i * 0.576, mid + (j - 3) * 0.218, z - 0.047], 0.018, 0.075, ZAXIS, 6)
    for (const sign of sides) {
      k.box(dark, [i * 0.584, mid + sign * 0.646, z - 0.08], [0.166, 0.115, 0.04])
      k.tube(edge, [i * 0.57, mid + sign * 0.638, z - 0.109], 0.023, 0.027, ZAXIS, 6)
    }
  }
  k.box(rubber, [0, 1.635, z - 0.041], [0.907, 0.272, 0.092])
  k.box(0x3b7580, [0, 1.638, z - 0.093], [0.789, 0.125, 0.035], undefined, 'lens')
  k.box(edge, [0, 1.711, z - 0.118], [0.836, 0.019, 0.027])
  k.box(0xaef9e7, [0, 1.674, z - 0.115], [0.612, 0.009, 0.011], undefined, 'glow')
  for (const i of sides) {
    k.box(iron, [0.263 * i, 1.636, z - 0.124], [0.031, 0.174, 0.04])
    k.box(dark, [i * 0.515, 1.644, z - 0.049], [0.091, 0.21, 0.09])
    k.box(0xff6545, [i * 0.515, 1.678, z - 0.098], [0.042, 0.106, 0.013], undefined, 'glow')
  }
  k.tube(rubber, [0.082, 1.391, z - 0.028], 0.095, 0.183, ZAXIS, 10)
  k.tube(iron, [0.082, 1.391, z - 0.119], 0.074, 0.054, ZAXIS, 10)
  k.tube(rubber, [0.082, 1.391, z - 0.152], 0.055, 0.017, ZAXIS, 10)
  k.tube(iron, [-0.177, 1.27, z + 0.166], 0.036, 0.46)
  for (const y of [1.057, 1.473]) k.box(rubber, [-0.177, y, z + 0.113], [0.074, 0.067, 0.129])
  return k.finish()
}

export function binoculars() {
  const k = new Kit()
  k.box(dark, [0, 0, 0.014], [0.284, 0.111, 0.084])
  k.tube(iron, [0, 0.048, 0], 0.037, 0.117, ZAXIS, 10)
  for (const side of sides) {
    const x = side * 0.091
    k.tube(rubber, [x, 0, 0.037], 0.063, 0.14, ZAXIS, 10)
    k.tube(iron, [x, 0, -0.038], 0.076, 0.097, ZAXIS, 10)
    k.tube(0x896589, [x, 0, -0.088], 0.078, 0.028, ZAXIS, 10)
    k.tube(dark, [x, 0, -0.103], 0.068, 0.022, ZAXIS, 10)
    k.tube(0xd99aff, [x, 0, -0.117], 0.052, 0.009, ZAXIS, 10, 'glow')
    k.tube(0xffddfa, [x - 0.014, 0.019, -0.125], 0.015, 0.007, ZAXIS, 8, 'glow')
  }
  return k.finish()
}

export function canModel(type: Payload) {
  const k = new Kit(),
    smoke = type === 'smoke'
  if (smoke) {
    k.clad(new T.CylinderGeometry(0.063, 0.063, 0.172, 10), 'silver', [0, 0, 0], undefined, 'band')
    k.tube(0x577966, [0, 0, 0], 0.066, 0.104, undefined, 10)
    k.tube(0x97e9cd, [0, 0, 0], 0.067, 0.017, undefined, 10, 'glow')
  } else {
    k.ball(0x594437, [0, -0.011, 0], [0.073, 0.086, 0.073])
    for (const i of [-1, 0, 1])
      k.tube(
        i ? enamel : 0xff4823,
        [0, -0.012 + i * 0.044, 0],
        i ? 0.071 : 0.083,
        0.034,
        undefined,
        8,
        i ? 'paint' : 'glow',
      )
  }
  k.tube(rubber, [0, 0.075, 0], 0.046, 0.044)
  k.box(edge, [0.018, 0.104, 0], [0.12, 0.024, 0.043])
  k.box(iron, [0.082, 0.042, 0], [0.017, 0.136, 0.023], [0, 0, 0.19])
  k.tube(saffron, [0, 0.106, 0.016], 0.011, 0.077, XAXIS, 8)
  return k.finish()
}

const cache = new Map<string, T.Group>()
export function canisterModel(type: Payload) {
  if (!cache.has(type)) cache.set(type, canModel(type))
  return cache.get(type)!.clone()
}
