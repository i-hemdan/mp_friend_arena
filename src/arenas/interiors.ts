import * as T from 'three'
import { Stage, half, sides } from './stage.ts'
import { dark, steel } from './structure.ts'

import { vault } from './vault.ts'

export function interior(s: Stage) {
  const { halfX: X, halfZ: Z, height: H, id } = s.plan
  const bank = id === 'vault'
  // Run additional bays over the longer aisles. The bank's off-centre
  // beams clear the teller partitions and the back of the flag rooms.
  const rows = bank ? [0, 6.1, 12.2, 18] : [0, 7.25, 14.5, 21.75, 28.5]
  const bays = bank ? [0, 6.4, 11.8, 16.76, 23.45] : [0, 6.75, 13.5, 20.25, 27]
  const mirror = (v: number[]) => [
    ...v
      .slice(1)
      .reverse()
      .map(n => -n),
    ...v,
  ]
  for (const x of mirror(bays)) {
    s.box(x, H - 0.117, 0, 0.24, 0.23, Z * 2, bank ? 0x978d7a : steel)
    for (const z of mirror(rows)) {
      if (
        s.plan.blocks.some(
          b => b.top >= H - 0.4 && Math.abs(b.x - x) < b.w / 2 + 1.12 && Math.abs(b.z - z) < b.d / 2 + 0.38,
        )
      )
        continue
      // The vault has its own emergency and task lighting.
      if (bank && x === 0 && z === -18) continue
      s.lamp(x, H - 0.336, z)
      // A stepped opal-glass fitting replaces the middle strip light.
      if (bank && x === 0 && z === 0) continue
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
  for (const row of mirror(rows)) {
    const z = bank ? row : row + 1.663
    s.box(0, H - 0.11, z, 2 * X, 0.22, 0.38, bank ? 0x908779 : steel)
    if (bank) {
      for (const a of sides)
        s.rod([-X, H - 0.105, z + 0.43 + a * 0.077], [X, H - 0.105, z + 0.43 + a * 0.077], 0.051, dark)
    } else {
      s.box(0, H - 0.86, z, 2 * X, 0.14, 0.15, steel)
      const count = 2 * Math.round(X / 2)
      const span = (2 * X) / count
      for (let i = 0; i < count; i++) {
        const rising = i % 2 === 0,
          u = i * span - X
        s.beam([u, H - (rising ? 0.86 : 0.15), z], [u + span, H - (rising ? 0.15 : 0.86), z], 0.084, steel)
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
