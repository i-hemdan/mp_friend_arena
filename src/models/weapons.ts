import * as T from 'three'
import { Kit, ZAXIS, XAXIS, dark, iron, rubber, type FinishName } from './kit.ts'
import { Profile } from './profiles.ts'
import type { Weapon } from '../rules.ts'

type Vec = [number, number, number]
// The gun origin is above the trigger. Sight height is measured from the bore
// and both the first-person rig and the character use these same anchors.
type Mount = { muzzle: number; grip: Vec; support: Vec; sight: number; depth: number; size: number }
export const mounts: Record<Weapon, Mount> = {
  rifle: {
    muzzle: -0.59,
    grip: [0, -0.109, 0],
    support: [-0.012, -0.063, -0.34],
    sight: 0.084,
    depth: 0.414,
    size: 1,
  },
  pistol: {
    muzzle: -0.18,
    grip: [0, -0.068, 0],
    support: [-0.032, -0.079, -0.02],
    sight: 0.025,
    depth: 0.423,
    size: 1.14,
  },
  shotgun: {
    muzzle: -0.735,
    grip: [0, -0.071, 0],
    support: [-0.015, -0.081, -0.35],
    sight: 0.039,
    depth: 0.391,
    size: 1,
  },
  scout: {
    muzzle: -0.856,
    grip: [0, -0.081, 0],
    support: [-0.014, -0.076, -0.33],
    sight: 0.102,
    depth: 0.412,
    size: 1,
  },
  launcher: {
    muzzle: -0.544,
    grip: [0, -0.112, 0],
    support: [-0.017, -0.099, -0.312],
    sight: 0.099,
    depth: 0.42,
    size: 1,
  },
}
const black = 0x101216,
  ivory = 0xf3daa0
const blank: Vec = [0, 0, 0]
const steel = 'steel',
  silver = 'silver'
function panel(k: Kit, surface: FinishName, at: Vec, size: Vec, rot: Vec = blank, tint = 0xffffff) {
  k.clad(new T.BoxGeometry(...size), surface, at, rot, 'panel', tint)
}
function barrel(
  k: Kit,
  name: FinishName,
  z: number,
  r: number,
  length: number,
  y = 0,
  top = r,
  x = 0,
  tint = 0xffffff,
) {
  k.clad(new T.CylinderGeometry(top, r, length, 16), name, [x, y, z], ZAXIS, 'band', tint)
}
function bore(k: Kit, z: number, r: number, x = 0) {
  k.tube(black, [x, 0, z], r, 0.002, ZAXIS, 16)
  k.part(new T.TorusGeometry(r, 0.0015, 5, 16), iron, 'paint', [x, 0, z - 0.001])
}
function pins(k: Kit, x: number, y: number, zs: number[], r = 0.005) {
  for (const s of [-1, 1])
    for (const z of zs) {
      k.tube(iron, [x * s, y, z], r, 0.004, XAXIS, 10)
      k.box(black, [(x + 0.002) * s, y, z], [0.0015, r * 0.36, r * 1.3], [0.5, 0, 0])
    }
}
// Bevel the profile in the YZ plane and project independent UVs onto caps
// and edges. Grain follows the stock, including around the heel and comb.
function shape(
  k: Kit,
  surface: FinishName,
  width: number,
  outline: [number, number][],
  bevel = 0.004,
  x = 0,
  tint = 0xffffff,
) {
  const g = new T.ExtrudeGeometry(new T.Shape(outline.map(([z, y]) => new T.Vector2(z, y))), {
    depth: width - 2 * bevel,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 1,
    curveSegments: 1,
  })
  g.translate(0, 0, -width / 2 + bevel)
  g.computeBoundingBox()
  const min = g.boundingBox!.min,
    size = g.boundingBox!.getSize(new T.Vector3())
  const { uv, normal, position: p } = g.attributes
  for (let i = 0; i < p.count; i++) {
    const a = (p.getX(i) - min.x) / size.x,
      b = (p.getY(i) - min.y) / size.y,
      c = (p.getZ(i) - min.z) / size.z
    if (Math.abs(normal.getZ(i)) > 0.95) uv.setXY(i, a, b)
    else if (Math.abs(normal.getY(i)) > 0.55) uv.setXY(i, a, c)
    else uv.setXY(i, c, b)
  }
  k.clad(g, surface, [x, 0, 0], [0, -Math.PI / 2, 0], 'panel', tint)
}
function trigger(k: Kit, y = -0.071) {
  k.box(dark, [0, y - 0.022, -0.063], [0.018, 0.01, 0.085])
  k.box(iron, [0, y, -0.107], [0.014, 0.051, 0.009], [0.19, 0, 0])
  k.box(dark, [0, y, -0.021], [0.014, 0.047, 0.009], [-0.19, 0, 0])
  k.box(iron, [0, y + 0.002, -0.048], [0.011, 0.039, 0.008], [-0.27, 0, 0])
}
function moving(k: Kit, action: Kit) {
  const root = k.finish(),
    part = action.finish()
  part.name = 'action'
  root.add(part)
  return root
}
function rifle() {
  const k = new Kit(),
    bolt = new Kit(),
    p = new Profile(k, 'standard', 626, 186, 0.00086)
  // Keep the painted magazine, grip and folding stock from the R30 sheet.
  p.part([407, 275, 488, 280, 474, 355, 439, 457, 358, 428, 391, 351], 62, steel, 4)
  p.part([573, 255, 645, 256, 648, 290, 690, 373, 617, 398, 586, 306], 52, 'grip', 4)
  p.part([741, 172, 886, 171, 850, 310, 836, 302, 854, 218, 746, 210], 60, 'olive', 4)
  p.part([744, 218, 762, 215, 844, 285, 841, 306], 32, steel, 4)
  panel(k, 'grip', [0, -0.052, 0.224], [0.06, 0.137, 0.021], [0.21, 0, 0])
  for (let i = 0; i < 7; i++)
    k.box(rubber, [0, 0.002 - i * 0.017, 0.237 - i * 0.0036], [0.055, 0.005, 0.006], [0.21, 0, 0])
  barrel(k, steel, 0.073, 0.026, 0.064, -0.009)
  shape(k, steel, 0.068, [
    [-0.241, 0.012],
    [-0.185, 0.031],
    [-0.02, 0.032],
    [0.049, 0.01],
    [0.055, -0.032],
    [-0.034, -0.052],
    [-0.242, -0.049],
  ])
  shape(k, 'olive', 0.072, [
    [-0.201, -0.039],
    [-0.109, -0.039],
    [-0.116, -0.08],
    [-0.194, -0.074],
  ])
  trigger(k)
  // Stamped dust cover, side charging handle, sight block and rear aperture.
  barrel(k, steel, -0.106, 0.032, 0.214, 0.011)
  panel(k, silver, [0, 0.031, -0.126], [0.047, 0.01, 0.166], blank, 0x878783)
  for (const s of [-1, 1]) {
    panel(k, steel, [s * 0.0345, -0.014, -0.089], [0.004, 0.023, 0.144], blank, 0x959390)
    k.box(black, [s * 0.037, -0.005, -0.139], [0.002, 0.011, 0.092])
    k.box(iron, [s * 0.035, -0.032, -0.061], [0.003, 0.004, 0.059])
  }
  pins(k, 0.035, -0.026, [-0.212, -0.188, 0.012])
  panel(bolt, silver, [0.038, -0.003, -0.157], [0.004, 0.014, 0.047], blank, 0xbdb7a4)
  bolt.tube(iron, [0.052, -0.001, -0.143], 0.006, 0.025, XAXIS)
  bolt.ball(dark, [0.066, -0.001, -0.143], [0.008, 0.01, 0.009])
  panel(k, steel, [0, 0.041, -0.043], [0.059, 0.018, 0.066])
  panel(k, 'steel', [0, 0.056, -0.039], [0.036, 0.023, 0.017])
  k.part(new T.TorusGeometry(0.021, 0.004, 6, 18), dark, 'paint', [0, 0.084, -0.039])
  for (const s of [-1, 1]) {
    panel(k, steel, [s * 0.026, 0.062, -0.039], [0.009, 0.042, 0.038], [-0.12, 0, 0])
    k.clad(new T.CylinderGeometry(0.016, 0.016, 0.013, 12), steel, [s * 0.035, 0.063, -0.039], XAXIS, 'band')
  }
  // Vented ribbed two-piece handguard and exposed gas tube.
  barrel(k, steel, -0.384, 0.014, 0.307)
  barrel(k, steel, -0.352, 0.012, 0.245, 0.034)
  shape(
    k,
    'olive',
    0.076,
    [
      [-0.434, 0.008],
      [-0.39, 0.023],
      [-0.246, 0.021],
      [-0.225, -0.04],
      [-0.417, -0.043],
    ],
    0.007,
  )
  for (let i = 0; i < 10; i++) {
    const z = -0.405 + i * 0.017
    panel(k, 'olive', [0, -0.014, z], [0.084, 0.059, 0.009])
    k.box(black, [0, 0.017, z], [0.071, 0.007, 0.01])
  }
  for (const z of [-0.432, -0.234]) barrel(k, steel, z, 0.041, 0.019)
  barrel(k, steel, -0.468, 0.024, 0.034)
  shape(
    k,
    steel,
    0.022,
    [
      [-0.49, 0.01],
      [-0.475, 0.063],
      [-0.456, 0.063],
      [-0.44, 0.012],
    ],
    0.002,
  )
  k.part(new T.TorusGeometry(0.022, 0.0034, 5, 16), dark, 'paint', [0, 0.084, -0.467])
  k.box(black, [0, 0.071, -0.466], [0.007, 0.021, 0.009])
  k.box(ivory, [0, 0.08, -0.461], [0.004, 0.004, 0.003])
  barrel(k, steel, -0.551, 0.021, 0.078)
  for (let i = 0; i < 3; i++) barrel(k, silver, -0.54 - i * 0.017, 0.0215, 0.004, 0, 0.0215, 0, 0x797775)
  bore(k, -0.591, 0.014)
  return moving(k, bolt)
}
function pistol() {
  const k = new Kit(),
    slide = new Kit(),
    p = new Profile(k, 'standard', 600, 607, 0.00038)
  p.part(
    [146, 646, 699, 646, 659, 681, 617, 722, 534, 699, 420, 696, 380, 714, 333, 714, 295, 693, 151, 687],
    93,
    steel,
    4,
  )
  p.lettering([444, 651, 66, 35], 50.5)
  p.part([489, 692, 556, 655, 643, 656, 658, 729, 715, 895, 698, 930, 557, 926], 89, 'grip', 7)
  p.part([565, 931, 704, 928, 695, 956, 551, 957], 105, rubber, 3)
  p.part([338, 715, 351, 717, 363, 777, 377, 793, 526, 786, 536, 799, 359, 802], 54, dark, 2)
  k.box(iron, [0, -0.05, -0.053], [0.008, 0.036, 0.007], [-0.29, 0, 0])
  barrel(k, steel, -0.108, 0.011, 0.145)
  bore(k, -0.181, 0.007)
  // Blued frame, bright stainless slide and scalloped walnut grip panels.
  shape(
    slide,
    silver,
    0.04,
    [
      [-0.171, -0.011],
      [-0.17, 0.009],
      [-0.164, 0.013],
      [0.027, 0.013],
      [0.036, 0.007],
      [0.036, -0.011],
    ],
    0.0026,
    0,
    0xe5ddd0,
  )
  panel(slide, steel, [0, 0.014, -0.054], [0.027, 0.005, 0.049])
  panel(slide, silver, [0, 0.016, -0.054], [0.021, 0.003, 0.042], blank, 0x8c8781)
  for (const s of [-1, 1]) {
    shape(
      k,
      'wood',
      0.004,
      [
        [-0.026, -0.047],
        [0.014, -0.047],
        [0.038, -0.114],
        [-0.009, -0.114],
      ],
      0.001,
      s * 0.018,
    )
    for (let i = 0; i < 6; i++)
      slide.box(0x403f41, [s * 0.0199, 0.001, -0.011 + i * 0.007], [0.002, 0.021, 0.0033], [-0.27, 0, 0])
    slide.box(black, [s * 0.011, 0.021, 0.018], [0.008, 0.009, 0.015])
    slide.tube(ivory, [s * 0.011, 0.022, 0.026], 0.0018, 0.002, ZAXIS, 8)
    k.box(iron, [s * 0.02, -0.016, 0.012], [0.007, 0.005, 0.018], [-0.12, 0, 0])
  }
  pins(k, 0.021, -0.054, [-0.009], 0.0034)
  pins(k, 0.021, -0.105, [0.012], 0.0034)
  panel(slide, steel, [0, 0.015, 0.018], [0.033, 0.005, 0.018])
  slide.box(black, [0, 0.0185, -0.155], [0.006, 0.01, 0.012])
  slide.box(ivory, [0, 0.022, -0.148], [0.003, 0.004, 0.002])
  panel(slide, steel, [0, 0.001, 0.037], [0.027, 0.018, 0.003])
  k.box(dark, [0, -0.012, 0.044], [0.013, 0.028, 0.012], [0.48, 0, 0])
  k.part(new T.TorusGeometry(0.007, 0.0027, 5, 10), iron, 'paint', [0, 0.002, 0.051], [0, Math.PI / 2, 0])
  return moving(k, slide)
}

function longStock(k: Kit, wood: boolean) {
  const finish = wood ? 'wood' : 'olive'
  shape(
    k,
    finish,
    0.058,
    [
      [-0.048, -0.009],
      [0.045, 0.002],
      [0.102, -0.026],
      [0.144, -0.009],
      [0.29, -0.008],
      [0.299, -0.134],
      [0.084, -0.092],
      [0.046, -0.103],
      [0.013, -0.109],
      [-0.012, -0.076],
    ],
    0.006,
  )
  panel(k, 'grip', [0, -0.07, 0.309], [0.06, 0.142, 0.019], [-0.065, 0, 0])
  for (let i = 0; i < 8; i++)
    k.box(dark, [0, -0.016 - i * 0.016, 0.316 + i * 0.001], [0.058, 0.005, 0.009], [-0.065, 0, 0])
  if (!wood) {
    shape(
      k,
      'grip',
      0.065,
      [
        [0.111, -0.038],
        [0.141, 0.006],
        [0.258, 0.007],
        [0.277, -0.039],
      ],
      0.004,
    )
    panel(k, 'grip', [0, -0.091, 0.008], [0.061, 0.075, 0.057], [0.26, 0, 0])
  }
  pins(k, 0.03, -0.066, [0.042, 0.266])
  trigger(k, -0.07)
}
function shotgun() {
  const k = new Kit(),
    pump = new Kit()
  longStock(k, true)
  shape(
    k,
    steel,
    0.063,
    [
      [-0.224, 0.018],
      [-0.029, 0.023],
      [0.004, 0.005],
      [0.004, -0.038],
      [-0.076, -0.05],
      [-0.217, -0.05],
    ],
    0.005,
  )
  for (const s of [-1, 1]) {
    k.box(black, [0.032 * s, -0.004, -0.143], [0.002, 0.026, 0.106])
    panel(k, silver, [0.033 * s, -0.006, -0.142], [0.002, 0.018, 0.092], blank, 0x958d7a)
    k.box(iron, [0.032 * s, -0.032, -0.106], [0.002, 0.003, 0.12])
    panel(pump, steel, [0.025 * s, -0.04, -0.249], [0.009, 0.014, 0.188])
  }
  pins(k, 0.033, -0.032, [-0.199, -0.064, -0.035])
  barrel(k, steel, -0.465, 0.02, 0.54)
  barrel(k, steel, -0.448, 0.0175, 0.482, -0.043)
  barrel(k, silver, -0.69, 0.019, 0.018, -0.043, 0.019, 0, 0x878683)
  barrel(k, steel, -0.687, 0.023, 0.022)
  panel(k, steel, [0, -0.022, -0.687], [0.036, 0.051, 0.022])
  for (let i = 0; i < 12; i++) panel(k, steel, [0, 0.023, -0.229 - i * 0.044], [0.01, 0.009, 0.016])
  panel(k, steel, [0, 0.027, -0.47], [0.011, 0.003, 0.507])
  k.ball(0xe5a34c, [0, 0.033, -0.711], [0.005, 0.005, 0.005])
  bore(k, -0.735, 0.016)
  // Carved pump and raised wooden ribs slide as a unit with the forward glove.
  shape(
    pump,
    'wood',
    0.077,
    [
      [-0.464, -0.018],
      [-0.268, -0.018],
      [-0.261, -0.046],
      [-0.276, -0.073],
      [-0.452, -0.072],
      [-0.472, -0.05],
    ],
    0.006,
  )
  for (let i = 0; i < 11; i++) {
    const z = -0.444 + 0.0156 * i
    panel(pump, 'wood', [0, -0.049, z], [0.084, 0.065, 0.01], blank, i % 2 ? 0xe7d4c7 : 0xffffff)
  }
  // Four brass-tipped rounds on the side saddle.
  panel(k, 'grip', [-0.036, -0.011, -0.102], [0.009, 0.06, 0.128])
  for (let i = 0; i < 4; i++) {
    const z = -0.148 + i * 0.029
    k.tube(0xae3924, [-0.051, -0.014, z], 0.012, 0.066)
    k.clad(new T.CylinderGeometry(0.013, 0.013, 0.017, 10), 'brass', [-0.051, 0.014, z], blank, 'band')
  }
  return moving(k, pump)
}

function scout() {
  const k = new Kit(),
    bolt = new Kit()
  longStock(k, false)
  shape(
    k,
    'olive',
    0.072,
    [
      [-0.521, -0.012],
      [-0.01, -0.009],
      [-0.02, -0.051],
      [-0.247, -0.067],
      [-0.478, -0.05],
      [-0.517, -0.036],
    ],
    0.006,
  )
  shape(
    k,
    steel,
    0.056,
    [
      [-0.217, -0.054],
      [-0.103, -0.049],
      [-0.11, -0.142],
      [-0.211, -0.136],
    ],
    0.004,
  )
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) k.box(iron, [s * 0.028, -0.103, -0.134 - i * 0.027], [0.003, 0.054, 0.008])
    for (let i = 0; i < 7; i++) k.box(black, [s * 0.036, -0.025, -0.467 + i * 0.029], [0.003, 0.012, 0.022])
  }
  barrel(k, steel, -0.142, 0.03, 0.283)
  barrel(k, steel, -0.524, 0.017, 0.562, 0, 0.022)
  barrel(k, steel, -0.818, 0.026, 0.077)
  for (let i = 0; i < 3; i++) barrel(k, silver, -0.807 - i * 0.014, 0.0266, 0.006, 0, 0.0266, 0, 0x757371)
  bore(k, -0.856, 0.015)
  barrel(bolt, silver, -0.037, 0.024, 0.13)
  bolt.tube(iron, [0.053, -0.003, -0.005], 0.007, 0.079, [0, 0, 1.29])
  bolt.ball(dark, [0.09, -0.014, -0.005], [0.017, 0.016, 0.02])
  // Tapered objective, eyepiece, reticle adjustment drums, two split rings.
  panel(k, steel, [0, 0.035, -0.125], [0.049, 0.015, 0.241])
  barrel(k, steel, -0.126, 0.027, 0.346, 0.102)
  for (const z of [-0.204, -0.071]) {
    panel(k, steel, [0, 0.055, z], [0.062, 0.045, 0.032])
    barrel(k, steel, z, 0.037, 0.028, 0.102)
    for (const s of [-1, 1]) {
      panel(k, steel, [s * 0.037, 0.102, z], [0.012, 0.017, 0.03])
      k.tube(iron, [s * 0.037, 0.111, z], 0.004, 0.007)
    }
  }
  barrel(k, steel, -0.289, 0.054, 0.094, 0.102, 0.028)
  barrel(k, 'grip', -0.37, 0.055, 0.072, 0.102)
  barrel(k, silver, -0.386, 0.0555, 0.004, 0.102, 0.0555, 0, 0x9a8354)
  barrel(k, steel, 0.027, 0.027, 0.042, 0.102, 0.046)
  barrel(k, 'grip', 0.079, 0.047, 0.062, 0.102)
  for (const [z, r] of [
    [-0.407, 0.046],
    [0.111, 0.04],
  ]) {
    k.part(new T.CircleGeometry(r, 24), 0xffffff, 'lens', [0, 0.102, z], [0, z < 0 ? Math.PI : 0, 0])
    k.part(new T.TorusGeometry(r, 0.003, 6, 18), iron, 'paint', [0, 0.102, z])
    k.part(
      new T.TorusGeometry(r * 0.828, 0.00082, 5, 14, 1.13),
      0x93b5aa,
      'paint',
      [0, 0.102, z + Math.sign(z) * 0.002],
      [0, 0, 0.8],
    )
  }
  for (const i of [0, 1, 2]) {
    const x = [0, 0.034, -0.034][i]
    k.clad(
      new T.CylinderGeometry(0.022, 0.022, 0.033, 12),
      steel,
      [x, i ? 0.102 : 0.135, -0.139],
      i ? XAXIS : blank,
      'band',
    )
    k.clad(
      new T.CylinderGeometry(0.025, 0.025, 0.015, 16),
      'grip',
      [x * 1.36, i ? 0.102 : 0.149, -0.139],
      i ? XAXIS : blank,
      'band',
    )
  }
  return moving(k, bolt)
}
function launcher() {
  const k = new Kit()
  // Twin break-action tubes, a hinged ladder sight and a short skeleton stock.
  shape(
    k,
    'grip',
    0.061,
    [
      [-0.046, -0.055],
      [0.012, -0.057],
      [0.051, -0.178],
      [-0.011, -0.188],
    ],
    0.006,
  )
  trigger(k, -0.091)
  panel(k, steel, [0, -0.031, 0.13], [0.03, 0.029, 0.245])
  panel(k, steel, [0, -0.09, 0.141], [0.027, 0.023, 0.231], [0.45, 0, 0])
  panel(k, 'grip', [0, -0.067, 0.247], [0.051, 0.145, 0.026])
  shape(
    k,
    'olive',
    0.158,
    [
      [-0.196, 0.052],
      [-0.049, 0.052],
      [0.02, 0.013],
      [0.016, -0.058],
      [-0.12, -0.073],
      [-0.188, -0.053],
    ],
    0.009,
  )
  pins(k, 0.079, -0.039, [-0.139, -0.049], 0.012)
  for (const s of [-1, 1]) {
    const x = 0.043 * s
    barrel(k, steel, -0.358, 0.041, 0.372, 0, 0.041, x)
    barrel(k, 'olive', -0.349, 0.044, 0.306, 0, 0.044, x)
    for (const z of [-0.523, -0.206]) barrel(k, steel, z, 0.046, 0.027, 0, 0.046, x)
    barrel(k, 'brass', -0.478, 0.0445, 0.016, 0, 0.0445, x)
    bore(k, -0.545, 0.034, x)
    panel(k, steel, [s * 0.058, -0.004, 0.023], [0.026, 0.052, 0.006])
    k.tube(iron, [s * 0.058, -0.006, 0.028], 0.008, 0.006, ZAXIS, 10)
    k.box(black, [s * 0.058, -0.006, 0.031], [0.012, 0.002, 0.001], [0, 0, -0.32])
    k.tube(iron, [s * 0.083, -0.029, -0.172], 0.016, 0.024, XAXIS)
    k.tube(dark, [s * 0.097, -0.029, -0.172], 0.01, 0.006, XAXIS)
    for (let i = 0; i < 5; i++) {
      k.box(black, [s * 0.086, 0, -0.429 + i * 0.036], [0.004, 0.016, 0.026])
      panel(k, 'grip', [s * 0.072, -0.056, -0.39 + i * 0.031], [0.014, 0.033, 0.012])
    }
    panel(k, steel, [s * 0.04, 0.024, -0.114], [0.062, 0.061, 0.082])
    k.box(0xcfad51, [s * 0.04, 0.055, -0.113], [0.041, 0.002, 0.009])
  }
  shape(
    k,
    'grip',
    0.139,
    [
      [-0.411, -0.033],
      [-0.241, -0.029],
      [-0.253, -0.085],
      [-0.399, -0.083],
    ],
    0.006,
  )
  panel(k, steel, [0, 0.054, -0.167], [0.048, 0.015, 0.32])
  panel(k, steel, [0, 0.074, -0.072], [0.046, 0.025, 0.025])
  panel(k, 'grip', [0, 0.04, -0.016], [0.032, 0.019, 0.096], [0.45, 0, 0])
  for (let i = 0; i < 4; i++)
    panel(k, steel, [0, 0.033 - i * 0.004, -0.002 + i * 0.009], [0.037, 0.011, 0.005], [0.45, 0, 0])
  k.tube(0xbd3821, [0.025, 0.023, 0.008], 0.005, 0.003, ZAXIS, 8)
  for (const s of [-1, 1]) {
    panel(k, steel, [0.018 * s, 0.09, -0.067], [0.012, 0.019, 0.018])
    panel(k, steel, [0.032 * s, 0.096, -0.352], [0.008, 0.093, 0.01])
    k.box(ivory, [0.017 * s, 0.093, -0.057], [0.006, 0.004, 0.002])
  }
  for (let j = 0; j < 4; j++) {
    const y = 0.076 + j * 0.022
    k.box(dark, [0, y, -0.352], [0.063, 0.004, 0.008])
    k.box(ivory, [0, y, -0.347], [0.004, 0.003, 0.002])
  }
  return k.finish()
}
const builders = { rifle, pistol, shotgun, scout, launcher }
const templates = new Map<Weapon, T.Group>()
export function model(key: Weapon) {
  if (!templates.has(key)) templates.set(key, builders[key]())
  const copy = templates.get(key)!.clone()
  copy.name = key
  return copy
}

export const ejectAt = { rifle: 0.025, pistol: 0.032, shotgun: 0.342, scout: 0.48, launcher: 0 }
// Move only the working parts. Return the pump travel for the supporting hand.
export function cycleWeapon(weapon: T.Group, key: Weapon, age: number) {
  const part = weapon.getObjectByName('action')
  if (!part || key === 'launcher') return 0
  const at = ejectAt[key]
  const time = age - at
  const extent = key === 'scout' ? 0.096 : key === 'shotgun' ? 0.072 : key === 'rifle' ? 0.059 : 0.036
  const duration = key === 'scout' ? 0.23 : key === 'shotgun' ? 0.16 : key === 'rifle' ? 0.043 : 0.058
  const progress = Math.min(1, Math.max(-1, time / (time < 0 ? Math.min(duration, at) : duration)))
  const weight = 0.5 + 0.5 * Math.cos(Math.PI * progress)
  part.position.z = extent * weight
  if (key === 'scout') part.rotation.z = 0.93 * Math.min(1, weight * 2.6)
  return key === 'shotgun' ? part.position.z : 0
}
