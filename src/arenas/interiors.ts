import * as T from 'three'
import { Stage, half, sides } from './stage.ts'
import { dark, steel } from './structure.ts'

import { vault } from './vault.ts'

export function interior(s: Stage) {
  const { halfX: X, halfZ: Z, height: H, id } = s.plan
  const bank = id === 'vault'
  const interval = bank ? 6 : 7
  for (let i = -2; i <= 2; i++) {
    const x = i * interval
    s.box(x, H - 0.117, 0, 0.24, 0.23, Z * 2, bank ? 0x978d7a : steel)
    for (let j = -2; j <= 2; j++) {
      // Clear the top of the deposit stacks so the fixtures illuminate
      // the walking aisles, including the security counter faces.
      const z = j * (bank ? (Math.abs(j) === 1 ? 4.395 : 5.7) : 8)
      if (!bank && i === 0 && j === 0) continue
      s.lamp(x, H - 0.336, z)
      // A stepped opal-glass fitting replaces the middle strip light.
      if (bank && i === 0 && j === 0) continue
      s.box(x, H - 0.244, z, 2.14, 0.125, 0.66, dark)
      for (const k of sides) {
        s.box(x + 1.07 * k, H - 0.272, z, 0.073, 0.155, 0.73, bank ? 0xab8758 : 0x777875)
        s.box(x, H - 0.289, z + k * 0.319, 2.12, 0.165, 0.048, bank ? 0x9d8a6a : 0x8f9199)
      }
      for (const a of sides)
        s.box(x, H - 0.315, z + a * 0.116, 1.96, 0.027, 0.19, bank ? 0xe2ffd2 : 0xe5f4ff, 'lamp')
      for (let n = -2; n <= 2; n++) s.box(x + n * 0.39, H - 0.331, z, 0.019, 0.022, 0.55, steel)
      s.mesh(
        new T.PlaneGeometry(5, 2.9).rotateX(half).translate(x, H - 0.37, z),
        bank ? 0xe0ffd1 : 0xd6e5ff,
        'glow',
        false,
        undefined,
        true,
      )
    }
  }
  for (let j = -2; j <= 2; j++) {
    const z = bank ? j * 6 : j * 8 + 1.663
    s.box(0, H - 0.11, z, 2 * X, 0.22, 0.38, bank ? 0x908779 : steel)
    if (bank) {
      for (const a of sides)
        s.rod([-X, H - 0.105, z + 0.43 + a * 0.077], [X, H - 0.105, z + 0.43 + a * 0.077], 0.051, dark)
    } else {
      s.box(0, H - 0.86, z, 2 * X, 0.14, 0.15, steel)
      for (let i = -X; i < X; i += 2) {
        const rising = (i + X) % 4 === 0
        s.beam([i, H - (rising ? 0.86 : 0.15), z], [i + 2, H - (rising ? 0.15 : 0.86), z], 0.084, steel)
      }
    }
  }
  s.mesh(
    new T.PlaneGeometry(2 * X, 2 * Z, 2 * X, 2 * Z).rotateX(half).translate(0, H, 0),
    bank ? 0x756f60 : 0x4d5561,
    'concrete',
    true,
  )
  if (bank) vault(s)
}
