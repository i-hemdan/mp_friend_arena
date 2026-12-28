import * as T from 'three'
import type { Plan, Position } from './maps/plan.ts'
import type { Impact, Player, Shot, State, Weapon } from './rules.ts'
import { inCurrent } from './cycles.ts'
import { onGrate } from './maps/turbine.ts'
import { cars, collisionPlan, dropZone, trainOffset, trainX, travel } from './insertions.ts'
import { along, clamp, direction, traceMap } from './physics.ts'
import { Loose, safeStart, vector, type Contact } from './loose.ts'
import { ejectAt } from './models/weapons.ts'

const up = new T.Vector3(0, 1, 0),
  front = new T.Vector3(0, 0, 1)
const temp = new T.Object3D(),
  tint = new T.Color()
const random = (scale = 1) => (Math.random() - 0.5) * 2 * scale
const jitter = (scale = 1) => new T.Vector3(random(scale), random(scale), random(scale))
const add = <E>(items: E[], item: E, limit: number) => {
  if (items.length >= limit) items.shift()
  items.push(item)
}

// A fixed draw budget per material. Transforms and per-instance colours
// change in place, including in long matches with six automatic weapons.
class Batch {
  mesh: T.InstancedMesh
  capacity: number
  constructor(root: T.Group, geometry: T.BufferGeometry, material: T.Material, max: number) {
    this.capacity = max
    this.mesh = new T.InstancedMesh(geometry, material, max)
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    // instanceColor is allocated on the first add. Skip the shader until
    // there is an actual effect to render, even on the initial frame.
    this.mesh.visible = false
    this.mesh.count = 0
    this.mesh.frustumCulled = false
    root.add(this.mesh)
  }
  put(color: number | T.Color) {
    const i = this.mesh.count
    if (i === this.capacity) return
    temp.updateMatrix()
    this.mesh.setMatrixAt(i, temp.matrix)
    this.mesh.setColorAt(i, tint.set(color))
    this.mesh.count++
  }
  finish() {
    this.mesh.visible = this.mesh.count > 0
    if (!this.mesh.visible) return
    this.mesh.instanceMatrix.needsUpdate = true
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
  }
}

function decals() {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 64
  const ctx = tile.getContext('2d')!
  const stain = ctx.createRadialGradient(32, 32, 2, 32, 32, 32)
  stain.addColorStop(0, '#080706')
  stain.addColorStop(0.33, '#1d1813')
  stain.addColorStop(0.38, '#a39a84')
  stain.addColorStop(0.485, '#716960e7')
  stain.addColorStop(0.57, '#2f2824cc')
  stain.addColorStop(1, '#2b261c00')
  ctx.fillStyle = stain
  ctx.fillRect(0, 0, 64, 64)
  ctx.fillStyle = '#28201bbc'
  for (let i = 0; i < 45; i++) {
    const a = i * 2.4,
      r = 9 + Math.random() * 16
    ctx.fillRect(32 + Math.sin(a) * r, 32 + Math.cos(a) * r, 2, 3)
  }
  const map = new T.CanvasTexture(tile)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
}

class Haze extends Batch {
  alpha: T.InstancedBufferAttribute
  constructor(root: T.Group, max: number, additive: boolean) {
    const geo = new T.PlaneGeometry(1, 1)
    const opacity = new T.InstancedBufferAttribute(new Float32Array(max), 1)
    geo.setAttribute('density', opacity)
    super(
      root,
      geo,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: additive ? T.AdditiveBlending : T.NormalBlending,
        vertexShader: `
        attribute float density;
        varying vec2 local;
        varying vec4 shade;
        void main(){
          local=uv*2.-1.;
          shade=vec4(instanceColor,density);
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }
      `,
        fragmentShader: `
        varying vec2 local;
        varying vec4 shade;
        void main(){
          float r=length(local);
          float ripple=sin(local.y*12.+sin(local.x*7.))*sin(local.x*10.+local.y*6.);
          float fade=1.-smoothstep(.04,1.,r*(1.+.19*ripple));
          gl_FragColor=vec4(shade.rgb,shade.a*fade);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      }),
      max,
    )
    this.alpha = opacity
    this.mesh.renderOrder = additive ? 4 : 3
  }
  puff(camera: T.Camera, at: T.Vector3, color: number, size: number, rotate: number, alpha: number) {
    if (this.mesh.count >= this.capacity) return
    this.alpha.setX(this.mesh.count, alpha)
    temp.position.copy(at)
    temp.quaternion.copy(camera.quaternion)
    temp.rotateZ(rotate)
    temp.scale.setScalar(size)
    this.put(color)
  }
  finish() {
    super.finish()
    this.alpha.needsUpdate = true
  }
}

type Chip = {
  pos: T.Vector3
  vel: T.Vector3
  color: number
  length: number
  width: number
  life: number
  ttl: number
  gravity: number
}
type Cloud = {
  pos: T.Vector3
  vel: T.Vector3
  color: number
  size: number
  spin: number
  life: number
  ttl: number
  alpha: number
  fire: boolean
}
type Mark = { pos: T.Vector3; normal: T.Vector3; size: number; spin: number; time: number; color: number }
type Shell = { body: Loose; spin: number; spawn: number; red: boolean; short: boolean }
type Ejection = { time: number; weapon: Weapon; origin: Position; port: T.Vector3; right: T.Vector3 }
export type Outlet = (shot: Shot) => { muzzle: T.Vector3; port: T.Vector3; right: T.Vector3 }

function clearEdge(plan: Plan, hit: Impact, r: number) {
  // Keep sparks and sound on the open grate without stamping a solid
  // bullet hole or scorch mark across the gaps between the bars.
  if (plan.id === 'turbine' && Math.abs(hit.at.y) < 0.01 && onGrate(hit.at.x, hit.at.z, r)) return false
  const n = vector(hit.normal),
    a = n
      .clone()
      .cross(Math.abs(n.y) > 0.95 ? front : up)
      .normalize()
  const b = n.clone().cross(a)
  const pos = vector(hit.at).addScaledVector(n, 0.026)
  for (const axis of [a, b])
    for (const sign of [-1, 1]) {
      const trace = traceMap(plan, pos.clone().addScaledVector(axis, r * sign), n.clone().negate())
      if (Math.abs(trace.t - 0.026) > 0.003) return false
    }
  return true
}

export class Effects {
  readonly root = new T.Group()
  readonly flashes = Array.from({ length: 4 }, () => new T.Vector4(0, 0, 0, 0))
  private lastFlash = -1
  private chips: Chip[] = []
  private marks: Mark[] = []
  private clouds: Cloud[] = []
  private shells: Shell[] = []
  private eject: Ejection[] = []
  private traces = new Batch(this.root, new T.OctahedronGeometry(1), new T.MeshBasicMaterial(), 400)
  private holes = new Batch(this.root, new T.PlaneGeometry(1, 1), decals(), 160)
  private cases = new Batch(
    this.root,
    new T.CylinderGeometry(0.9, 1, 1, 8),
    new T.MeshPhongMaterial({ shininess: 56, specular: 0x998260 }),
    150,
  )
  private smoke = new Haze(this.root, 116, false)
  private flame = new Haze(this.root, 56, true)
  private batches = [this.traces, this.holes, this.cases, this.smoke, this.flame]
  private lights = Array.from({ length: 3 }, () => {
    const light = new T.PointLight(0xff9634, 0, 7.8)
    this.root.add(light)
    return light
  })
  private cursor = 0
  private seen = new Set<number>()
  private last = 0
  private stepCounts = new Map<string, number>()
  private descending = new Map<string, number>()

  reset() {
    this.chips.length = this.marks.length = this.clouds.length = this.shells.length = this.eject.length = 0
    this.cursor = this.last = 0
    this.seen.clear()
    this.stepCounts.clear()
    this.descending.clear()
    for (const batch of this.batches) batch.mesh.count = 0
    this.lastFlash = -1
    for (const light of this.lights) light.intensity = 0
    for (const flash of this.flashes) flash.w = 0
  }

  private chip(
    pos: T.Vector3,
    vel: T.Vector3,
    color: number,
    length: number,
    width: number,
    ttl: number,
    gravity = 13,
  ) {
    add(
      this.chips,
      { pos: pos.clone(), vel, color, length, width, ttl, life: ttl, gravity },
      this.traces.capacity,
    )
  }
  private cloud(
    pos: T.Vector3,
    vel: T.Vector3,
    color: number,
    size: number,
    ttl: number,
    alpha: number,
    fire = false,
  ) {
    add(
      this.clouds,
      { pos: pos.clone(), vel, color, size, ttl, life: ttl, alpha, fire, spin: random(4) },
      148,
    )
  }
  private impact(plan: Plan, hit: Impact, t: number, pellet: boolean, me: Player) {
    const { at, surface, normal } = hit
    if (surface === 'sky' || hit.target === me.id) return
    const n = vector(normal),
      pos = vector(along(at, normal, 0.011))
    const body = surface === 'head' || surface === 'armor',
      shield = surface === 'protected'
    const wood = surface === 'wood',
      metal = surface === 'metal'
    if (!hit.target && !shield && !body && surface !== 'gravel') {
      const size = (pellet ? 0.119 : 0.162) * (1 + random(0.2))
      if (clearEdge(plan, hit, size * 0.44))
        add(
          this.marks,
          {
            pos: vector(at).addScaledVector(n, Math.abs(n.y) > 0.02 ? 0.004 : 0.019),
            normal: n,
            size,
            spin: random(3),
            time: t,
            color: wood ? 0xe4b376 : 0xffffff,
          },
          this.holes.capacity,
        )
    }
    if (body) {
      for (let i = 0; i < (pellet ? 3 : 10); i++) {
        const v = jitter(2.14).addScaledVector(n, i % 3 ? 1.24 : -2.78)
        v.y += 1.38
        this.chip(
          pos,
          v,
          i % 2 ? 0xac2519 : 0x721911,
          0.029 + Math.random() * 0.048,
          0.019,
          0.29 + random(0.087),
        )
      }
      if (!pellet) this.cloud(pos, n.clone().multiplyScalar(0.9), 0x89150d, 0.56, 0.198, 0.44)
    }
    if (metal || body || shield) {
      for (let i = 0; i < (pellet ? 3 : body ? 4 : 11); i++) {
        const v = jitter(2.9).addScaledVector(n, 2.85 + random(1.3))
        v.y += 0.85
        this.chip(
          pos,
          v,
          shield ? 0xa7e9ff : i % 2 ? 0xffba44 : 0xfff5b3,
          0.052 + random(0.032),
          0.006,
          0.152 + random(0.076),
        )
      }
      this.cloud(pos, n.clone(), shield ? 0x7ad5fa : 0xffb142, 0.4, 0.11, pellet ? 0.31 : 0.77, true)
    } else {
      const color = wood ? 0x97532a : surface === 'gravel' ? 0x857354 : 0x969b96
      for (let i = 0; i < (pellet ? 2 : 8); i++) {
        const v = jitter(1.65).addScaledVector(n, 0.92)
        v.y += 1.36
        this.chip(pos, v, color, wood ? 0.056 : 0.023, 0.012, 0.29 + random(0.08))
      }
      for (let i = 0; i < (pellet ? 1 : 4); i++)
        this.cloud(
          pos,
          jitter(0.42).addScaledVector(n, 0.39),
          wood ? 0xba8b5c : surface === 'gravel' ? 0xab9b83 : 0xd0ccc2,
          0.56,
          0.43 + random(0.15),
          0.32,
        )
    }
  }

  private shot(plan: Plan, shot: Shot, me: Player, s: State, outlet: Outlet) {
    const t = s.time
    const { muzzle, port, right } = outlet(shot)
    const { weapon, origin, impacts } = shot
    const start = safeStart(plan, origin, muzzle, 0.018)
    if (shot.owner === me.id || t - this.lastFlash > 0.075) {
      this.lastFlash = t
      this.flashes[3].set(start.x, start.y, start.z, 0.44)
    }
    let forward: T.Vector3
    if (impacts.length) forward = vector(impacts[0].at).sub(vector(origin)).normalize()
    else {
      const shooter = s.players.find(p => p.id === shot.owner) ?? me
      forward = vector(direction(shooter.yaw, shooter.pitch))
    }
    for (let i = 0; i < 3; i++) {
      const vel = jitter(0.12)
        .addScaledVector(up, 0.18 + i * 0.06)
        .addScaledVector(forward, 0.36 + i * 0.38)
      this.cloud(
        start,
        vel,
        0xb2b2ab,
        weapon === 'shotgun' || weapon === 'launcher' ? 0.46 : 0.26,
        0.31 + random(0.09),
        0.18,
      )
    }
    if (weapon !== 'launcher')
      this.eject.push({ weapon, time: shot.time + ejectAt[weapon], origin, port, right })
    for (const hit of impacts) this.impact(plan, hit, t, weapon === 'shotgun', me)
    if (impacts.length && (weapon === 'scout' || (weapon === 'rifle' && shot.id % 3 === 0))) {
      const d = vector(impacts[0].at).sub(start),
        len = d.length()
      if (len > 5) {
        d.divideScalar(len)
        this.chip(
          start.clone().addScaledVector(d, len * 0.22),
          d.multiplyScalar(len * 10),
          0xffd892,
          0.39,
          0.006,
          0.065,
          0,
        )
      }
    }
  }
  private explosion(plan: Plan, at: Position, t: number) {
    const pos = vector(at)
    const faces = [
      { x: 0, y: -1, z: 0 },
      up,
      { x: 1, y: 0, z: 0 },
      { x: -1, y: 0, z: 0 },
      front,
      { x: 0, y: 0, z: -1 },
    ]
    for (const axis of faces) {
      const surface = traceMap(plan, at, axis)
      if (surface.t > 0.48 || surface.surface === 'sky') continue
      const n = vector(surface.normal)
      const hit: Impact = { at: surface.at, normal: n, surface: surface.surface }
      if (clearEdge(plan, hit, 0.55))
        add(
          this.marks,
          {
            pos: vector(hit.at).addScaledVector(n, Math.abs(n.y) > 0.02 ? 0.004 : 0.019),
            normal: n,
            size: 1.31,
            spin: random(3),
            time: t,
            color: 0x453b32,
          },
          this.holes.capacity,
        )
    }
    for (let i = 0; i < 34; i++) {
      const vel = jitter(6.5)
      vel.y += 3.45
      this.chip(
        pos,
        vel,
        i % 3 === 0 ? 0x51493f : i % 2 ? 0xff9e34 : 0xffde83,
        0.11 + random(0.059),
        0.016,
        0.41 + random(0.15),
        16,
      )
    }
    for (let i = 0; i < 16; i++) {
      const v = jitter(2.64)
      v.y += 1.68
      this.cloud(
        pos,
        v,
        i % 3 === 0 ? 0xffbd5d : 0xff5413,
        2.28 + random(0.71),
        0.37 + random(0.105),
        0.43,
        true,
      )
      this.cloud(
        pos.clone().add(jitter(0.29)),
        v.clone().multiplyScalar(0.59),
        i % 2 ? 0x423b36 : 0x655f55,
        2.71,
        0.92 + random(0.34),
        0.62,
      )
    }
    this.cloud(pos, new T.Vector3(), 0xffdb74, 3.45, 0.141, 0.97, true)
  }

  private brass(plan: Plan, t: number, dt: number, contact?: Contact) {
    for (let i = this.eject.length - 1; i >= 0; i--) {
      const e = this.eject[i]
      if (t < e.time) continue
      this.eject.splice(i, 1)
      const at = safeStart(plan, e.origin, e.port, 0.016)
      const velocity = e.right
        .clone()
        .multiplyScalar(2.14 + random(0.4))
        .addScaledVector(up, 1.6 + random(0.29))
        .add(jitter(0.28))
      const body = new Loose(at, velocity, 0.017, 0.33, 5.3)
      add(
        this.shells,
        { body, spin: random(5), spawn: e.time, red: e.weapon === 'shotgun', short: e.weapon === 'pistol' },
        50,
      )
    }
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const shell = this.shells[i]
      const age = t - shell.spawn
      if (age > 3) {
        this.shells.splice(i, 1)
        continue
      }
      const { body, red, short } = shell
      const initial = body.touches
      body.advance(plan, Math.min(age, dt))
      if (!initial && body.touches) contact?.('hull', body.pos, body.material)
      temp.position.copy(body.pos)
      const r = red ? 0.014 : 0.0095,
        l = red ? 0.064 : short ? 0.027 : 0.047
      if (body.stopped) temp.rotation.set(Math.PI / 2, shell.spin, 0, 'YXZ')
      else temp.rotation.set(shell.spin + age * 17, age * 10, shell.spin + age * 12)
      temp.scale.set(r, l, r)
      this.cases.put(red ? 0xa33315 : 0xd5a046)
      temp.translateY(l * 0.51)
      temp.scale.set(r * 0.76, l * 0.024, r * 0.76)
      this.cases.put(0x271e11)
      temp.translateY(-l * 0.51)
      temp.translateY(-l * 0.43)
      temp.scale.set(r * 1.13, l * 0.24, r * 1.13)
      this.cases.put(0xb6863d)
    }
  }
  private advance(dt: number, t: number) {
    while (this.marks.length && t - this.marks[0].time > 19) this.marks.shift()
    for (let i = this.chips.length - 1; i >= 0; i--) {
      const p = this.chips[i]
      p.life -= dt
      if (p.life <= 0) {
        this.chips.splice(i, 1)
        continue
      }
      p.vel.y -= p.gravity * dt
      p.pos.addScaledVector(p.vel, dt)
    }
    for (let i = this.clouds.length - 1; i >= 0; i--) {
      const p = this.clouds[i]
      p.life -= dt
      if (p.life <= 0) this.clouds.splice(i, 1)
      else p.pos.addScaledVector(p.vel, dt)
    }
  }

  private particles(camera: T.Camera, t: number) {
    for (const m of this.marks) {
      temp.position.copy(m.pos)
      temp.quaternion.setFromUnitVectors(front, m.normal)
      temp.rotateZ(m.spin)
      temp.scale.setScalar(m.size * Math.min(1, 19 - t + m.time))
      this.holes.put(m.color)
    }
    const dir = new T.Vector3()
    for (const p of this.chips) {
      temp.position.copy(p.pos)
      temp.quaternion.setFromUnitVectors(up, dir.copy(p.vel).normalize())
      const scale = Math.min(1, (p.life / p.ttl) * 2.1)
      temp.scale.set(p.width * scale, p.length * scale, p.width * scale)
      this.traces.put(p.color)
    }
    for (let i = this.clouds.length - 1; i >= 0; i--) {
      const p = this.clouds[i]
      const u = 1 - p.life / p.ttl
      const alpha = p.alpha * (1 - u) * (p.fire ? 1 : Math.min(1, 0.21 + u * 6))
      const size = p.size * (0.27 + 0.97 * Math.sqrt(u))
      const layer = p.fire ? this.flame : this.smoke
      layer.puff(camera, p.pos, p.color, size, p.spin * (1 + u * 0.22), alpha)
    }
  }

  // Reuse the ballistic debris and mist batches. Emit once per observed
  // step, even when a client displays several frames between snapshots.
  private splashes(s: State) {
    for (const p of s.players) {
      const old = this.stepCounts.get(p.id)
      this.stepCounts.set(p.id, p.steps)
      if (old === undefined || old >= p.steps || !p.hp || !inCurrent(s.time, p.x, p.z, p.y)) continue
      const side = p.steps % 2 ? 0.14 : -0.14
      const foot = new T.Vector3(p.x + side * Math.cos(p.yaw), 0.115, p.z - side * Math.sin(p.yaw))
      const power = p.stepStance === 'stand' ? (p.sprinting ? 1.19 : 1) : 0.62
      for (let i = 0; i < 10; i++) {
        const v = new T.Vector3(
          random(1.63) - 0.61,
          1.22 + Math.random() * 1.81,
          random(1.73),
        ).multiplyScalar(power)
        this.chip(foot, v, i % 2 ? 0xc4e6ef : 0x91bdc9, 0.039, 0.019, 0.31, 16)
      }
      this.cloud(foot, new T.Vector3(-0.933, 0.516, 0), 0xc0e7f7, 0.72 * power, 0.344, 0.6)
    }
  }

  // Spend the existing particle budget at the vehicle's physical contact
  // points. Quantize emissions so a fast display cannot multiply them.
  private arrivals(s: State, dt: number) {
    const v = s.wave?.transport
    if (!v || !dt) return
    const t = s.time
    if (v.kind === 'rappel') {
      for (const p of s.players) {
        if (p.raider?.ride && p.hp) this.descending.set(p.id, p.spawnTime)
        else if (this.descending.get(p.id) === p.spawnTime) {
          this.descending.delete(p.id)
          if (!p.hp || !p.grounded) continue
          const at = vector(p)
          at.y += 0.087
          for (let i = 0; i < 5; i++) {
            const a = i * 1.257
            const vel = new T.Vector3(1.67 * Math.cos(a), 0.65, 1.67 * Math.sin(a))
            this.cloud(at, vel, 0xd5af77, 1.14, 0.64, 0.38)
            this.chip(at, vel.clone().multiplyScalar(2.12), 0xab815a, 0.044, 0.023, 0.31)
          }
        }
      }
    } else if (v.kind === 'air') {
      const rate = 28
      for (let i = Math.floor((t - dt) * rate) + 1; i <= t * rate; i++) {
        const d = travel(v, i / rate)
        if (d > 0.124) continue
        const angle = i * 2.4,
          dx = Math.cos(angle),
          dz = Math.sin(angle)
        const at = new T.Vector3(
          dropZone.x - 41 * d + dx * 1.42,
          0.076,
          dropZone.z + 1.71 + 4 * d + dz * 1.42,
        )
        const vel = new T.Vector3(dx * 6.42, 0.43 + random(0.26), dz * 6.42)
        this.cloud(at, vel, 0xb4c7d1, 2.73, 0.83, 0.135 * (1 - d / 0.124))
        this.chip(at, vel.clone().setY(1.36), 0xc9ecff, 0.132, 0.014, 0.245)
      }
    } else if (v.kind === 'train' && t < v.open && t > v.open - 2.24) {
      const rate = 19
      for (let i = Math.floor((t - dt) * rate) + 1; i <= t * rate; i++) {
        const z = cars[i % 2] + trainOffset(v, i / rate) + (i % 4 < 2 ? -1 : 1) * 4.79
        if (z > 29.6 || z < 4.3) continue
        const at = new T.Vector3(trainX - 1.74, 0.622, z)
        if (i % 3 === 1) this.cloud(at, new T.Vector3(-1.33, 0.38, 0.42), 0xb8bbb9, 1.37, 0.72, 0.23)
        if (i % 5 === 1 || i % 5 === 2)
          for (let j = 0; j < 4; j++)
            this.chip(
              at,
              new T.Vector3(-1.4 + random(0.71), 1.62 + random(0.8), 3.82 + random(1.5)),
              j % 2 ? 0xff9131 : 0xffda89,
              0.154,
              0.014,
              0.23,
            )
      }
    }
  }

  update(s: State, me: Player, camera: T.Camera, outlet: Outlet, contact?: Contact) {
    const plan = collisionPlan(s),
      dt = clamp(s.time - this.last, 0, 0.18)
    if (s.wave)
      for (const p of s.players) {
        const plate = p.raider?.plateTime
        if (plate === undefined || plate <= this.last || s.time - plate > 0.28) continue
        const o = vector(along(p, direction(p.yaw, 0), p.raider!.shieldBearer ? 0.54 : 0.17))
        o.y += 1.36
        for (let i = 0; i < 21; i++) {
          const v = jitter(3.71)
          v.y += 1.56
          this.chip(
            o,
            v,
            i % 3 === 0 ? 0xff8c32 : i % 2 ? 0x3d424a : 0x882216,
            0.074 + Math.random() * 0.097,
            0.058,
            0.45 + Math.random() * 0.16,
          )
        }
        this.cloud(o, new T.Vector3(0.05, 0.44, 0), 0xb7a494, 1.8, 0.57, 0.74)
      }
    this.last = s.time
    for (const b of this.batches) b.mesh.count = 0
    this.advance(dt, s.time)
    if (s.wave) this.arrivals(s, dt)
    if (s.map === 'spillway') this.splashes(s)
    for (const shot of s.shots) {
      if (shot.id <= this.cursor) continue
      this.cursor = shot.id
      if (s.time - shot.time <= 0.27) this.shot(plan, shot, me, s, outlet)
    }
    for (const b of s.blasts)
      if (!this.seen.has(b.id) && s.time - b.time < 0.31) this.explosion(plan, b, s.time)
    this.seen = new Set(s.blasts.map(b => b.id))
    this.lights.forEach((light, i) => {
      const b = s.blasts[s.blasts.length - i - 1]
      light.intensity = b ? 45 * Math.max(0, 1 - (s.time - b.time) * 3.73) ** 2 : 0
      if (b) light.position.copy(b)
      const { x, y, z } = light.position
      this.flashes[i].set(x, y, z, light.intensity * 0.19)
    })
    this.flashes[3].w = 0.57 * Math.max(0, 1 - (s.time - this.lastFlash) * 12) ** 2
    // Submit each instance once, including impacts from the current frame.
    this.particles(camera, s.time)
    this.brass(plan, s.time, dt, contact)
    for (const b of this.batches) b.finish()
  }
}
