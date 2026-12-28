import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Block, Plan } from '../maps/plan.ts'
import { clamp, indoors, rayBlock, topAt } from '../physics.ts'
import { material, stencil, type Finish } from './materials.ts'

import { direction, light, Sunlight } from './sunlight.ts'

export type XYZ = [number, number, number]
export const half = Math.PI / 2
export const sides = [-1, 1]
const scale: Partial<Record<Finish, number>> = {
  concrete: 3.6,
  paint: 2.8,
  metal: 1.65,
  gravel: 2.1,
  wood: 2.2,
  tile: 2.4,
  grate: 1.25,
  hazard: 0.72,
  siding: 3.8,
  brick: 2.8,
  marble: 2.65,
  brass: 1.9,
  blued: 1.85,
  plate: 2.7,
  floodwall: 4.5,
  patina: 3.1,
  zinc: 2.25,
  granite: 3.7,
  clapboard: 2.5,
  duff: 2.2,
  shutter: 2.6,
  sandstone: 3.95,
  mosaic: 1.54,
  inlay: 1.5,
  carpet: 2.56,
  ceramic: 2.15,
  seaPlate: 2.6,
  cargo: 2.42,
  plaster: 5.4,
}

// Straight stock accounts for thousands of individual bolts, handrails
// and pipe fittings. Reuse each profile and triangulate the end plates from
// the rim, so each end needs just one vertex per side and no centre fan.
const profiles = new Map<number, T.BufferGeometry>()
function stock(sides: number) {
  let shape = profiles.get(sides)
  if (shape) return shape.clone()
  shape = new T.BufferGeometry()
  const position: number[] = [],
    normal: number[] = [],
    uv: number[] = [],
    triangles: number[] = []
  for (const cap of [false, true]) {
    for (const k of [1, -1]) {
      const start = position.length / 3
      for (let i = 0; i < sides + (cap ? 0 : 1); i++) {
        const angle = Math.PI * 2 * (i / sides),
          x = Math.sin(angle),
          z = Math.cos(angle)
        position.push(x, k / 2, z)
        if (cap) {
          normal.push(0, k, 0)
          uv.push(0.5 + z * 0.5, 0.5 + x * k * 0.5)
          if (i >= 2) triangles.push(start, start + i - (k > 0 ? 1 : 0), start + i - (k < 0 ? 1 : 0))
        } else {
          normal.push(x, 0, z)
          uv.push(i / sides, k > 0 ? 1 : 0)
          if (i < sides && k > 0) {
            const j = i + sides + 1
            triangles.push(i, j, i + 1, j, j + 1, i + 1)
          }
        }
      }
    }
  }
  shape.setIndex(triangles)
  shape.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  shape.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  profiles.set(sides, shape)
  return shape.clone()
}

export class Stage {
  root = new T.Group()
  private batches = new Map<T.Material, T.BufferGeometry[]>()
  private materials = new Map<string, T.MeshBasicMaterial>()
  private matrix = new T.Matrix4()
  private ambient: T.Color
  private sun: T.Color
  private indoor: boolean
  private direction: T.Vector3
  private daylight?: Sunlight
  private bulbs: { position: T.Vector3; blockers: Block[] }[] = []
  private pools: { point: T.Vector3; color: T.Color; radius: number }[] = []
  constructor(
    public plan: Plan,
    public flashes: T.Vector4[],
    renderer?: T.WebGLRenderer,
    public clock = new T.Uniform(0),
    public wake = new T.Uniform(new T.Vector4(0, 0, 0, 0)),
  ) {
    this.root.name = plan.name
    this.indoor = indoors(plan)
    const [ambient, sun] = light[plan.light]
    this.ambient = new T.Color(ambient)
    this.sun = new T.Color(sun)
    this.direction = direction(plan.id)
    if (renderer && !this.indoor) this.daylight = new Sunlight(renderer, plan)
  }
  haze() {
    const density =
      this.plan.id === 'storm' ? 0.014 : this.plan.id === 'court' ? 0.0105 : this.indoor ? 0.01 : 0.0072
    return new T.FogExp2(light[this.plan.light][2], density)
  }
  // Model a fixture once in local coordinates, then mount on any wall.
  at([x, y, z]: XYZ, yaw: number, draw: () => void, roll = 0) {
    const prev = this.matrix
    this.matrix = prev
      .clone()
      .multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(0, yaw, roll, 'YXZ')).setPosition(x, y, z))
    draw()
    this.matrix = prev
  }
  lamp(x: number, y: number, z: number) {
    const position = new T.Vector3(x, y, z).applyMatrix4(this.matrix)
    const reach = this.plan.id === 'vault' ? 4.9 : 6.4
    const blockers = this.plan.blocks.filter(
      b =>
        b.kind !== 'edge' &&
        Math.abs(b.x - position.x) <= reach + b.w / 2 &&
        Math.abs(b.z - position.z) <= reach + b.d / 2,
    )
    this.bulbs.push({ position, blockers })
  }
  // Bake local practical lights after assembly, so a panel can throw light
  // on a wall drawn earlier without adding any per-frame lighting work.
  pool(x: number, y: number, z: number, rgb: number, radius: number, intensity = 0.8) {
    this.pools.push({
      point: new T.Vector3(x, y, z).applyMatrix4(this.matrix),
      color: new T.Color(rgb).multiplyScalar(intensity),
      radius,
    })
  }
  // Moving machinery is batched separately from static geometry. Parts
  // retain their baked colour and share one animation in world space.
  private moving?: Finish
  mechanism(finish: Finish, draw: () => void) {
    this.moving = finish
    draw()
    this.moving = undefined
  }
  private batch(g: T.BufferGeometry, key: Finish | string, sign = false) {
    let m = this.materials.get(key)
    if (!m) {
      m = sign ? stencil(key) : material(key as Finish, this.flashes, this.plan.id, this.clock, this.daylight)
      this.materials.set(key, m)
      this.batches.set(m, [])
    }
    // Preserve shared vertices on the large, subdivided floors and walls.
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
    this.batches.get(m)!.push(g)
  }
  // Static vertex lighting. Fine subdivisions are reserved for structural
  // surfaces, leaving small pieces cheap even when they have many facets.
  mesh(
    g: T.BufferGeometry,
    tint: number,
    key: Finish = 'paint',
    structural = false,
    owner?: Block,
    fit = false,
  ) {
    const { position: p, normal: n, uv } = g.attributes
    const colors = new Float32Array(p.count * 3)
    const repeat = fit ? undefined : scale[key]
    const base = new T.Color(tint),
      c = new T.Color(),
      direct = new T.Color()
    if (repeat)
      for (let i = 0; i < p.count; i++) {
        const axis = Math.abs(n.getX(i)) > 0.7
        uv.setXY(
          i,
          (axis ? p.getZ(i) : p.getX(i)) / repeat,
          (Math.abs(n.getY(i)) > 0.62 ? p.getZ(i) : p.getY(i)) / repeat,
        )
      }
    g.applyMatrix4(this.matrix)
    const dir = this.direction
    const { id, blocks } = this.plan
    const origin = { x: 0, y: 0, z: 0 },
      toBulb = { x: 0, y: 0, z: 0 }
    const unlit =
      key === 'lamp' ||
      key === 'glow' ||
      key === 'pine' ||
      key === 'glass' ||
      key === 'amber' ||
      key === 'cabinGlass' ||
      key === 'fanlight' ||
      key === 'windscreen' ||
      key === 'plume' ||
      key === 'exhaust' ||
      key === 'drift' ||
      key === 'trace' ||
      key === 'beacon' ||
      key === 'crossing' ||
      key === 'warning' ||
      key === 'spray' ||
      key === 'fall'
    for (let i = 0; i < p.count; i++) {
      if (unlit) {
        base.toArray(colors, i * 3)
        continue
      }
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const nx = n.getX(i),
        ny = n.getY(i),
        nz = n.getZ(i)
      if (key === 'forms') {
        c.copy(base)
          .multiplyScalar(0.87)
          .toArray(colors, i * 3)
        continue
      }
      const facing = Math.max(0, nx * dir.x + ny * dir.y + nz * dir.z)
      let ao = 1
      if (structural) {
        let nearest = 1.1
        for (const o of blocks) {
          if (o === owner || o.top < y + 0.03) continue
          const dx = Math.max(0, Math.abs(x - o.x) - o.w / 2),
            dz = Math.max(0, Math.abs(z - o.z) - o.d / 2)
          if (o.bottom <= y + 0.1 && dx * dx + dz * dz < nearest && topAt(o, { x, z }) > y + 0.08)
            nearest = dx * dx + dz * dz
          if (o.bottom > y + 0.1 && dx + dz < 0.6) ao = Math.min(ao, 0.62 + 0.5 * (dx + dz))
        }
        ao *= 0.32 + 0.68 * Math.min(1, Math.sqrt(nearest))
      }
      if (ny < 0.5) ao *= 0.59 + 0.41 * clamp(y * 0.95, 0, 1)
      if (this.indoor) {
        let pool = 0
        const bank = id === 'vault'
        // Occlusion changes slowly across the floor. Bake it there and on
        // room-size faces, sparing the vertices on bolts and trim.
        origin.x = x + nx * 0.041
        origin.y = y + ny * 0.041
        origin.z = z + nz * 0.041
        for (const { position: b, blockers } of this.bulbs) {
          const dx = b.x - x,
            dy = b.y - y,
            dz = b.z - z
          const d2 = dx * dx + dz * dz + dy * dy * (bank ? 0.152 : 0.091)
          const range = bank ? 21 : 38
          if (d2 >= range) continue
          let power = (1 - d2 / range) ** 3
          if (structural && power > 0.016) {
            toBulb.x = dx
            toBulb.y = dy
            toBulb.z = dz
            for (const o of blockers) {
              if (o !== owner && rayBlock(origin, toBulb, o) < 0.999) {
                power *= 0.17
                break
              }
            }
          }
          const cosine = (dx * nx + dy * ny + dz * nz) / Math.sqrt(dx * dx + dy * dy + dz * dz + 0.15)
          pool += power * (0.615 + 0.437 * Math.max(0, cosine))
        }
        c.copy(this.ambient).multiplyScalar(0.332 + 0.113 * ny)
        c.add(direct.copy(this.sun).multiplyScalar(0.078 + 0.168 * facing + 2.11 * Math.min(1.21, pool)))
        if (id === 'turbine' && y < 0) {
          // Warm sodium light reaches the deck through the grille. Lower
          // service galleries fall away into cool emergency lighting.
          const level = clamp(1 + y / 16, 0, 1)
          const backlight = (0.22 + 0.33 * ny + 0.42 * facing) * level
          c.setRGB(
            0.156 + level * 0.91 + backlight,
            0.213 + level * 0.33 + 0.38 * backlight,
            0.36 + 0.19 * level,
          )
        }
      } else {
        const cloudy = id === 'spillway' || id === 'storm'
        c.copy(this.ambient).multiplyScalar((cloudy ? 0.59 : 0.49) + 0.1 * ny)
        c.add(direct.copy(this.sun).multiplyScalar((cloudy ? 0.64 : 1.24) * facing + 0.09))
      }
      c.multiply(base)
        .multiplyScalar(ao)
        .toArray(colors, i * 3)
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    this.batch(g, this.moving ?? key)
  }
  // Each layer starts at the stack mouth. The shader expands it in
  // camera space, carrying the smoke downwind as it cools and disperses.
  plume(x: number, y: number, z: number, width: number, tint: number, kind: 'plume' | 'exhaust' = 'plume') {
    for (let i = 0; i < 16; i++) {
      const g = new T.PlaneGeometry(1, 1)
      const p = g.attributes.position
      const phase = new T.BufferAttribute(new Float32Array(8), 2)
      for (let j = 0; j < 4; j++) {
        p.setXYZ(j, x, y, z)
        phase.setXY(j, i / 16, width)
      }
      g.setAttribute('drift', phase)
      this.mesh(g, tint, kind)
    }
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: number,
    key: Finish = 'paint',
    fine = false,
  ) {
    const step = fine ? 2.2 : 0
    const g = new T.BoxGeometry(
      w,
      h,
      d,
      Math.ceil(w * step) || 1,
      Math.ceil(h * step) || 1,
      Math.ceil(d * step) || 1,
    )
    this.mesh(g.translate(x, y, z), tint, key, fine)
  }
  panel(x: number, y: number, z: number, w: number, h: number, tint: number, key: Finish, yaw = 0) {
    this.mesh(new T.PlaneGeometry(w, h).rotateY(yaw).translate(x, y, z), tint, key, false, undefined, true)
  }
  tile(x: number, y: number, z: number, w: number, h: number, tint: number, key: Finish, cols = 1, rows = 1) {
    const g = new T.PlaneGeometry(w, h, Math.ceil(w * 1.6), Math.ceil(h * 1.6))
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * cols, uv.getY(i) * rows)
    this.mesh(g.translate(x, y, z), tint, key, false, undefined, true)
  }
  flat(x: number, y: number, z: number, w: number, d: number, tint: number, key: Finish, yaw = 0) {
    const g = new T.PlaneGeometry(w, d).rotateX(-half).rotateY(yaw).translate(x, y, z)
    this.mesh(g, tint, key, false, undefined, true)
  }
  // A chamfered footprint and two bevel loops keep a silhouette readable
  // even when a player is right up against its cover.
  cut(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    corner: number,
    tint: number,
    key: Finish = 'paint',
    edge = 0.024,
  ) {
    const e = Math.min(edge, h * 0.36, w * 0.12, d * 0.12)
    const u = w * 0.5 - e,
      v = d * 0.5 - e,
      c = Math.min(u * 0.88, v * 0.88, corner)
    const outline = new T.Shape([
      new T.Vector2(-u + c, -v),
      new T.Vector2(u - c, -v),
      new T.Vector2(u, -v + c),
      new T.Vector2(u, v - c),
      new T.Vector2(u - c, v),
      new T.Vector2(-u + c, v),
      new T.Vector2(-u, v - c),
      new T.Vector2(-u, -v + c),
    ])
    const g = new T.ExtrudeGeometry(outline, {
      depth: h - 2 * e,
      bevelEnabled: e > 0,
      bevelSegments: 1,
      bevelSize: e,
      bevelThickness: e,
    })
    this.mesh(g.rotateX(-half).translate(x, y - h / 2 + e, z), tint, key)
  }
  sign(text: string, x: number, y: number, z: number, w: number, h: number, tint = 0xffffff) {
    const g = new T.PlaneGeometry(w, h).translate(x, y, z).applyMatrix4(this.matrix)
    const c = new T.Color(tint)
    g.setAttribute('color', new T.Float32BufferAttribute(Array(4).fill(c.toArray()).flat(), 3))
    this.batch(g, text, true)
  }
  rod(a: XYZ, b: XYZ, r: number, tint: number, key: Finish = 'paint', sides = 8, end = r) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a))
    const count = Math.max(end, r) < 0.042 ? Math.min(6, sides) : sides
    const g =
      r === end ? stock(count).scale(r, v.length(), r) : new T.CylinderGeometry(end, r, v.length(), count)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()))
    this.mesh(
      g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2),
      tint,
      key,
      false,
      undefined,
      true,
    )
  }
  beam(a: XYZ, b: XYZ, width: number, tint: number, depth = width) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a))
    const g = new T.BoxGeometry(width, v.length(), depth)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()))
    this.mesh(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), tint)
  }
  pipe(
    points: XYZ[],
    r: number,
    tint: number,
    key: Finish = 'paint',
    sides = 8,
    sections = points.length * 3,
  ) {
    const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    this.mesh(new T.TubeGeometry(curve, sections, r, sides), tint, key, false, undefined, true)
  }
  ring(
    x: number,
    y: number,
    z: number,
    r: number,
    thickness: number,
    tint: number,
    flat = false,
    key: Finish = 'paint',
    steps = 24,
  ) {
    const segments = r < 0.09 ? Math.min(10, steps) : r < 0.175 ? Math.min(14, steps) : steps
    const g = new T.TorusGeometry(r, thickness, thickness < 0.026 ? 4 : thickness < 0.043 ? 5 : 6, segments)
    this.mesh(g.rotateX(flat ? half : 0).translate(x, y, z), tint, key, false, undefined, true)
  }
  // Fans and the central spindle share a draw call. Store the centre
  // and rotation axis in world space before merging the geometry.
  rotor(g: T.BufferGeometry, tint: number, speed: number, spin: XYZ = [0, 0, 1]) {
    const hub = new T.Vector3().setFromMatrixPosition(this.matrix)
    const axis = new T.Vector3(...spin).transformDirection(this.matrix)
    const count = g.attributes.position.count
    const centers = new T.BufferAttribute(new Float32Array(count * 4), 4)
    const axes = new T.BufferAttribute(new Float32Array(count * 3), 3)
    for (let i = 0; i < count; i++) {
      centers.setXYZW(i, hub.x, hub.y, hub.z, speed)
      axes.setXYZ(i, axis.x, axis.y, axis.z)
    }
    g.setAttribute('hub', centers)
    g.setAttribute('axis', axes)
    this.mesh(g, tint, 'rotor')
  }
  private lightDetails(g: T.BufferGeometry) {
    const { position: p, color: c, normal: n } = g.attributes
    for (const { point, color, radius: r } of this.pools) {
      const r2 = r * r
      for (let i = 0; i < p.count; i++) {
        const dx = point.x - p.getX(i)
        if (Math.abs(dx) >= r) continue
        const dz = point.z - p.getZ(i),
          dy = point.y - p.getY(i)
        const dist = dx * dx + dy * dy + dz * dz
        if (dist >= r2) continue
        const cosine = (dx * n.getX(i) + dy * n.getY(i) + dz * n.getZ(i)) / Math.sqrt(0.1 + dist)
        const intensity = (1 - dist / r2) ** 2 * Math.max(0.05, 0.32 + cosine)
        c.setXYZ(
          i,
          c.getX(i) * (1 + color.r * intensity),
          c.getY(i) * (1 + color.g * intensity),
          c.getZ(i) * (1 + color.b * intensity),
        )
      }
    }
  }
  finish() {
    for (const [mat, parts] of this.batches) {
      const mesh = new T.Mesh(mergeGeometries(parts), mat)
      if (
        mat.name &&
        !mat.transparent &&
        !['glass', 'amber', 'cabinGlass', 'fanlight', 'lamp', 'wire'].includes(mat.name)
      )
        this.lightDetails(mesh.geometry)
      // Keep world positions and UVs at full precision. Pack the static
      // normals and baked light only once, after all transforms and pools.
      const g = mesh.geometry
      if (mat.name === 'train' || mat.name === 'exhaust') mesh.frustumCulled = false
      if (mat.name === 'plume' || mat.name === 'spray' || mat.name === 'drift') {
        g.computeBoundingSphere()
        g.boundingSphere!.radius += 11
      }
      const normals = g.attributes.normal.array
      const packed = new Int8Array(normals.length)
      for (let i = 0; i < packed.length; i++) packed[i] = Math.round(normals[i] * 127)
      g.setAttribute('normal', new T.BufferAttribute(packed, 3, true))
      if ('Float16Array' in globalThis)
        g.setAttribute('color', new T.Float16BufferAttribute(g.attributes.color.array, 3))
      mesh.name = mat.name || 'Detail'
      this.root.add(mesh)
    }
    this.batches.clear()
    this.daylight?.capture(this.root)
  }
  dispose() {
    this.daylight?.dispose()
    for (const child of this.root.children) {
      if (child instanceof T.Mesh) {
        child.geometry.dispose()
        if (!child.material.name || child.material.name === 'pine') child.material.map?.dispose()
        child.material.dispose()
      }
    }
    this.root.removeFromParent()
    this.root.clear()
    this.materials.clear()
  }
}
