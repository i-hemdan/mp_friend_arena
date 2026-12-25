import * as T from 'three'
import { Kit, dark, iron, edge, reference, teamColor } from './kit.ts'
import type { Team } from '../maps/plan.ts'

const sockets = new Map<string, T.Group>()
export function socket(side?: Team) {
  const name = side ?? 'pad'
  if (sockets.has(name)) return sockets.get(name)!.clone()
  const k = new Kit(),
    accent = side ? teamColor[side] : 0xffad19
  const r = side ? 0.64 : 0.74
  k.tube(dark, [0, 0.042, 0], r, 0.084, [0, Math.PI / 8, 0], 8)
  k.tube(iron, [0, 0.098, 0], r, 0.095, [0, Math.PI / 8, 0], 8, 'paint', r * 0.88)
  if (!side) {
    const g = new T.CircleGeometry(r * 0.89, 8, Math.PI / 8)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (1361 + (uv.getX(i) - 0.5) * 416) / 1672, 1 - (642 + (0.5 - uv.getY(i)) * 416) / 941)
    k.part(g, 0xffffff, 'objectives', [0, 0.148, 0], [-Math.PI / 2, 0, 0])
  } else {
    k.tube(iron, [0, 0.235, 0], r * 0.87, 0.2, [0, Math.PI / 8, 0], 8, 'paint', 0.29)
    k.tube(dark, [0, 0.355, 0], 0.224, 0.078, [0, Math.PI / 8, 0], 8)
    k.tube(accent, [0, 0.39, 0], 0.193, 0.026, [0, Math.PI / 8, 0], 8, 'glow')
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      s = Math.sin(a),
      c = Math.cos(a)
    k.box(accent, [s * r * 0.76, 0.15, c * r * 0.76], [0.41, 0.023, 0.043], [0, a, 0], 'glow')
    if (side) {
      k.box(
        i % 2 ? accent : dark,
        [s * 0.389, 0.23, c * 0.389],
        [0.224, 0.203, 0.06],
        [-0.87, a, 0],
        i % 2 ? 'glow' : 'paint',
      )
    }
    if (i % 2) {
      k.box(iron, [s * r * 0.915, 0.09, c * r * 0.915], [0.17, 0.126, 0.138], [-0.46, a, 0])
      k.tube(edge, [s * r * 0.933, 0.161, c * r * 0.933], 0.034, 0.019, [0, 0, 0], 6)
    }
  }
  const obj = k.finish()
  sockets.set(name, obj)
  return obj.clone()
}

const coverGeometry = new T.CircleGeometry(0.66, 8, Math.PI / 8).rotateX(-Math.PI / 2)
const coverMaterial = new T.MeshBasicMaterial({
  color: 0x10191f,
  transparent: true,
  opacity: 0.84,
  depthWrite: false,
})
const ringMaterial = new T.MeshBasicMaterial({ color: 0xffae36 })
export function recharge() {
  const root = new T.Mesh(coverGeometry, coverMaterial)
  root.position.y = 0.169
  const ring = new T.RingGeometry(0.34, 0.456, 64, 1, Math.PI / 2)
  const arc = new T.Mesh(ring, ringMaterial)
  arc.position.y = 0.008
  arc.rotation.x = -Math.PI / 2
  root.add(arc)
  const set = (fraction: number) => {
    root.visible = fraction > 0
    if (root.visible) ring.setDrawRange(0, Math.round(64 * (1 - fraction)) * 6)
  }
  return { root, set }
}

const pole = new Kit()
pole.tube(edge, [0, 1, 0], 0.031, 2, [0, 0, 0], 10)
for (const y of [0.14, 1.24, 1.9]) pole.tube(iron, [0, y, 0], 0.048, 0.081)
pole.tube(edge, [0, 2.02, 0], 0.074, 0.096, [0, 0, 0], 8, 'paint', 0.011)
const shaft = pole.finish()
const flagMaterials = new Map<Team, T.MeshBasicMaterial>()
export function flagModel(team: Team) {
  const root = shaft.clone()
  const g = new T.PlaneGeometry(1.03, 0.75, 14, 4)
  const pos = g.attributes.position,
    uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(
      i,
      ((team === 'blue' ? 240 : 746) + uv.getX(i) * 265) / 1672,
      1 - (112 + (1 - uv.getY(i)) * 253) / 941,
    )
    pos.setX(i, pos.getX(i) + 0.531)
  }
  if (!flagMaterials.has(team))
    flagMaterials.set(team, new T.MeshBasicMaterial({ map: reference('objectives'), side: T.DoubleSide }))
  const flag = new T.Mesh(g, flagMaterials.get(team))
  flag.position.y = 1.559
  root.add(flag)
  function wave(t: number) {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      pos.setZ(i, x * (0.104 * Math.sin(t * 5 - x * 7) + 0.053 * Math.cos(t * 6 + pos.getY(i) * 2 - x * 4)))
    }
    pos.needsUpdate = true
  }
  return { root, wave }
}

// The round points along local -Z, the same direction as the launcher.
export function grenadeModel() {
  const k = new Kit()
  const axis: [number, number, number] = [Math.PI / 2, 0, 0]
  k.clad(new T.CylinderGeometry(0.069, 0.064, 0.169, 12), 'olive', [0, 0, 0], axis, 'wrap')
  k.clad(new T.CylinderGeometry(0.069, 0.067, 0.028, 12), 'brass', [0, 0, 0.071], axis, 'band')
  k.clad(new T.CylinderGeometry(0.065, 0.035, 0.063, 12), 'steel', [0, 0, -0.113], axis, 'band')
  k.tube(0xf9bf40, [0, 0, -0.062], 0.066, 0.015, axis, 12)
  return k.finish()
}
