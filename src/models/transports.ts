import * as T from 'three'
import { hanging, smooth, type ArrivalKind, type Transport } from '../insertions.ts'
import type { State } from '../rules.ts'
import { group } from './kit.ts'
import { serviceTrain } from './serviceTrain.ts'
import { boat, gunship } from './marines.ts'

type Vehicle = { root: T.Group; update: (v: Transport, t: number) => void }
const up = new T.Vector3(0, 1, 0)
const cord = new T.CylinderGeometry(0.026, 0.026, 1, 6)
const braid = new T.MeshPhongMaterial({ color: 0x443733, flatShading: true })
function rope(parent: T.Group) {
  const parts = Array.from({ length: 3 }, () => {
    const mesh = new T.Mesh(cord, braid)
    parent.add(mesh)
    return mesh
  })
  const d = new T.Vector3()
  function line(i: number, a: T.Vector3, b: T.Vector3) {
    const part = parts[i]
    part.position.copy(a).lerp(b, 0.5)
    const length = d.subVectors(b, a).length()
    part.scale.y = length
    part.visible = length > 0.005
    if (part.visible) part.quaternion.setFromUnitVectors(up, d.normalize())
  }
  const top = new T.Vector3(),
    bottom = new T.Vector3(),
    grip = new T.Vector3(),
    guide = new T.Vector3()
  return (v: Transport, s: State, i: number, carrier: T.Group) => {
    const t = s.time,
      point = v.points[i],
      air = v.kind === 'air'
    const extent =
      smooth((t - v.open + (air ? 0.45 : 1.32)) / (air ? 0.73 : 1.39)) *
      (1 - smooth((t - v.leave + 0.55) / 0.71))
    if (!extent) {
      for (const p of parts) p.visible = false
      return
    }
    if (air) {
      top.set((i - 1) * 2.2, 0.578, -1.715)
      carrier.localToWorld(top)
    } else top.set(point.x, 10.754, point.z)
    bottom.set(
      point.x + 0.17 * Math.sin(t * 3.24 + i),
      top.y * (1 - extent) + 0.115,
      point.z + 0.12 * Math.cos(t * 4.1 - i),
    )
    const rider = s.players.find(
      p =>
        p.hp &&
        p.raider?.ride?.kind === v.kind &&
        p.raider.ride.to.x === point.x &&
        p.raider.ride.to.z === point.z,
    )
    if (rider) {
      const c = Math.cos(rider.yaw),
        sn = Math.sin(rider.yaw)
      if (hanging(rider.raider!.ride!, t)) grip.set(rider.x + 0.2 * sn, rider.y + 1.41, rider.z + 0.2 * c)
      else grip.set(rider.x - 0.115 * c - 0.242 * sn, rider.y + 1.956, rider.z - 0.242 * c + 0.115 * sn)
      guide.copy(grip)
      guide.y -= 0.769
      bottom.y = Math.min(bottom.y, guide.y)
    } else {
      grip.copy(top).lerp(bottom, 0.52)
      grip.x += 0.085 * extent * Math.sin(4.1 * t + i)
      guide.copy(grip)
    }
    line(0, top, grip)
    line(1, grip, guide)
    line(2, guide, bottom)
  }
}

export function transports(parent: T.Group, wake?: T.Uniform<T.Vector4>) {
  const vehicles = new Map<ArrivalKind, Vehicle>()
  const lines = group(parent)
  const cables = [rope(lines), rope(lines), rope(lines)]
  let active: Vehicle | undefined
  return (s: State) => {
    const v = s.wave?.transport
    if (wake) wake.value.w = 0
    if (active) active.root.visible = false
    lines.visible = false
    if (!v || s.time > v.end) return
    if (!vehicles.has(v.kind)) {
      const vehicle: Vehicle =
        v.kind === 'train'
          ? serviceTrain()
          : v.kind === 'boat'
            ? boat()
            : v.kind === 'air'
              ? gunship()
              : { root: new T.Group(), update() {} }
      vehicles.set(v.kind, vehicle)
      parent.add(vehicle.root)
    }
    active = vehicles.get(v.kind)!
    active.root.visible = true
    active.update(v, s.time)
    if (wake && v.kind === 'boat') {
      const { position, rotation } = active.root
      const speed = Math.max(0, v.open - s.time, s.time - v.leave)
      const power =
        (0.32 + 0.68 * smooth(speed / 1.32)) *
        smooth((s.time - v.time) / 0.41) *
        smooth((v.end - s.time) / 0.47)
      wake.value.set(position.x, position.z, rotation.y, power)
    }
    if (v.kind === 'air' || v.kind === 'rappel') {
      lines.visible = true
      for (let i = 0; i < cables.length; i++) cables[i](v, s, i, active.root)
    }
  }
}
