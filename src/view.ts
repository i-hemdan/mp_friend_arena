import * as T from 'three'
import { environment } from './environment.ts'
import { movingLights } from './arenas/sunlight.ts'
import { maps, type MapId } from './maps/index.ts'
import type { Position, Team } from './maps/plan.ts'
import {
  angleDelta,
  clamp,
  distance,
  facing,
  gap,
  poses,
  proneSpan,
  inside,
  topAt,
  type Body,
} from './physics.ts'
import { teams, weaponOf, weapons, type Player, type State, type Shot, type Weapon } from './rules.ts'
import { arrivals } from './models/arrival.ts'
import { operative } from './models/operative.ts'
import { model, mounts } from './models/weapons.ts'
import { FirstPerson } from './models/firstPerson.ts'
import { flagModel, grenadeModel, socket, recharge } from './models/items.ts'
import { group } from './models/kit.ts'
import { Motion, defaultMotion } from './motion.ts'
import { Effects } from './effects.ts'
import { Fall, vector, type Contact } from './loose.ts'

// A soft contact shadow grounds the boots on the textured floor and
// conforms to slopes. The same mesh stretches along a prone player.
const shadowGeometry = new T.RingGeometry(0, 1, 20, 4).rotateX(-Math.PI / 2)
const shadowVertices = shadowGeometry.attributes.position
const fade = new T.BufferAttribute(new Float32Array(shadowVertices.count * 4), 4)
for (let i = 0; i < shadowVertices.count; i++) {
  const r2 = shadowVertices.getX(i) ** 2 + shadowVertices.getZ(i) ** 2
  fade.setXYZW(i, 1, 1, 1, (1 - r2) ** 2)
}
shadowGeometry.setAttribute('color', fade)
const shadowMaterial = new T.MeshBasicMaterial({
  color: 0x090d15,
  vertexColors: true,
  transparent: true,
  opacity: 0.61,
  depthWrite: false,
})
const vertical = new T.Vector3(0, 1, 0)

function character(p: Player, scene: T.Object3D) {
  const actor = operative(p.team)
  const shadow = new T.Mesh(shadowGeometry, shadowMaterial)
  actor.root.add(shadow)
  const drop = group(scene)
  const stock = new Map<Weapon, T.Group>()
  let fall: Fall | undefined
  function release(key: Weapon, death: Fall) {
    fall = death
    if (!stock.has(key)) {
      const item = model(key)
      const center = new T.Box3().setFromObject(item).getCenter(new T.Vector3())
      item.position.copy(center).negate()
      stock.set(key, item)
    }
    drop.clear()
    drop.add(stock.get(key)!)
  }
  scene.add(actor.root)
  actor.root.visible = drop.visible = false
  return {
    ...actor,
    shadow,
    drop,
    release,
    get fall() {
      return fall
    },
  }
}

export class View {
  renderer: T.WebGLRenderer
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(78, 1, 0.038, 148)
  private armsScene = new T.Scene()
  private lights = movingLights(this.scene, this.armsScene)
  private armsCamera = new T.PerspectiveCamera(60, 1, 0.018, 5)
  private fp = new FirstPerson()
  private level?: MapId
  private clearMap?: () => void
  private arenaTime = new T.Uniform(0)
  private props = group(this.scene)
  private signal?: ReturnType<typeof arrivals>
  private agents = new Map<string, ReturnType<typeof character>>()
  private pads: T.Group[] = []
  private timers: ReturnType<typeof recharge>[] = []
  private flags: Record<Team, ReturnType<typeof flagModel>> = {
    blue: flagModel('blue'),
    red: flagModel('red'),
  }
  private grenades: T.Group[] = []
  private effects = new Effects()
  private motion = new Motion()
  zoom = 0
  private eye = 0
  private life = -1

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'default' })
    this.renderer.autoClear = false
    this.armsScene.add(this.fp.root)
    this.scene.add(this.effects.root)
    this.resize()
    window.addEventListener('resize', () => this.resize())
  }
  resize() {
    const ratio = Math.min(window.devicePixelRatio, 1080 / innerHeight, 1920 / innerWidth)
    this.renderer.setSize(Math.round(innerWidth * ratio), Math.round(innerHeight * ratio), false)
    for (const c of [this.camera, this.armsCamera]) {
      c.aspect = innerWidth / innerHeight
      c.updateProjectionMatrix()
    }
  }
  setup(s: State) {
    if (this.level !== s.map) {
      this.clearMap?.()
      this.level = s.map
      this.lights.setup(maps[s.map])
      this.clearMap = environment(
        this.scene,
        maps[s.map],
        this.effects.flashes,
        this.renderer,
        this.arenaTime,
      )
    }
    this.effects.reset()
    this.motion = new Motion()
    this.props.clear()
    this.signal = arrivals(maps[s.map], this.props)
    this.agents.clear()
    this.life = -1
    this.zoom = 0
    this.pads = s.pads.map((p, i) => {
      const base = socket()
      base.position.set(p.x, p.y, p.z)
      this.timers[i] ??= recharge()
      base.add(this.timers[i].root)
      this.props.add(base)
      const item = group(base)
      const mesh = model(p.weapon)
      const bounds = new T.Box3().setFromObject(mesh)
      mesh.position.copy(bounds.getCenter(new T.Vector3())).negate()
      item.add(mesh)
      item.scale.setScalar(1.22)
      return item
    })
    if (s.mode === 'ctf')
      for (const side of teams) {
        const base = socket(side),
          pt = maps[s.map].flags[side]
        base.position.set(pt.x, pt.y, pt.z)
        this.props.add(base, this.flags[side].root)
      }
  }
  private actors(s: State, me: Player, dt: number, contact?: Contact) {
    const plan = maps[s.map]
    for (const [id, a] of this.agents)
      if (!s.players.some(p => p.id === id)) a.root.visible = a.drop.visible = false
    for (const p of s.players) {
      if (p === me && p.hp && !this.agents.has(p.id)) continue
      if (!this.agents.has(p.id)) this.agents.set(p.id, character(p, this.props))
      const a = this.agents.get(p.id)!
      let down = 0,
        flail = 0,
        backwards = false,
        grounded = p.grounded
      const snap = !a.root.visible || distance(a.root.position, p) > 2
      const blend = snap ? 1 : 1 - Math.exp(-dt * 27)
      if (!p.hp) {
        if (a.fall?.time !== p.hurtTime) a.release(weaponOf(p).key, new Fall(plan, p))
        const fall = a.fall!,
          pose = fall.update(plan, s.time, contact)
        down = pose.down
        backwards = fall.backwards
        flail = pose.flail
        grounded = pose.floor
        a.root.position.copy(fall.body.pos)
        a.root.position.y -= fall.body.radius
        a.root.rotation.y = pose.yaw
        const weapon = fall.weapon
        a.drop.visible = true
        a.drop.position.copy(weapon.pos)
        // Spin freely through the first bounce and settle onto the local
        // floor normal along the shortest rotation once the gun is sliding.
        if (!weapon.grounded) {
          a.drop.rotation.set(
            Math.sin(pose.age * 8) * 0.82,
            p.yaw + fall.spin * Math.min(1.38, pose.age * 3.1),
            fall.spin * pose.age * 11,
            'YXZ',
          )
        } else {
          const target = new T.Quaternion().setFromUnitVectors(vertical, weapon.normal)
          target.multiply(
            new T.Quaternion().setFromEuler(
              new T.Euler(0, p.yaw + fall.spin * 1.38, (fall.spin * Math.PI) / 2, 'YXZ'),
            ),
          )
          a.drop.quaternion.slerp(target, 1 - Math.exp(-dt * 31))
        }
      } else {
        a.drop.visible = false
        a.root.position.lerp(vector(p), blend)
        a.root.rotation.y += angleDelta(a.root.rotation.y, p.yaw) * blend
      }
      a.root.visible = p !== me
      if (!a.root.visible) continue
      const prone = p.stance === 'prone' || down > 0
      const at = a.root.position
      const span = prone
        ? proneSpan(plan, { x: at.x, y: at.y, z: at.z, yaw: a.root.rotation.y + (backwards ? Math.PI : 0) })
        : { length: 1.33, rise: 0 }
      a.pose(p, s.time, snap ? 1 : dt, span.length, span.rise, down, backwards, flail)
      a.shadow.visible = grounded
      a.shadow.position.set(
        0,
        0.039 + (prone ? span.rise * 0.39 : 0),
        prone ? span.length * 0.39 * (backwards ? -1 : 1) : 0,
      )
      a.shadow.scale.set(0.61, 1, prone ? span.length * 0.49 + 0.36 : 0.56)
      const ramp = plan.blocks.find(b => b.up && inside(at, b) && Math.abs(at.y - topAt(b, at)) < 0.18)
      if (ramp) {
        const here = topAt(ramp, at)
        const normal = new T.Vector3(
          here - topAt(ramp, { x: at.x + 0.1, z: at.z }),
          0.1,
          here - topAt(ramp, { x: at.x, z: at.z + 0.1 }),
        )
        normal.applyAxisAngle(vertical, -a.root.rotation.y)
        a.shadow.quaternion.setFromUnitVectors(vertical, normal.normalize())
      } else a.shadow.rotation.set(0, 0, 0)
    }
  }
  private items(s: State, me: Player) {
    const t = s.time
    for (const [i, g] of this.pads.entries()) {
      const { weapon, remaining } = s.pads[i]
      this.timers[i].set(remaining / weapons[weapon].respawn)
      g.visible = remaining === 0
      g.position.y = 0.8 + Math.sin(t * 2.4 + i) * 0.062
      g.rotation.y = t * 1.08 + i
    }
    if (s.mode === 'ctf')
      for (const side of teams) {
        const f = s.flags[side],
          flag = this.flags[side]
        flag.root.visible = f.carrier !== me.id
        const holder = s.players.find(q => q.id === f.carrier)
        const carried = !!holder
        const offset = carried ? (holder.stance === 'prone' ? 0.49 : 0.217) : 0
        flag.root.position.set(
          f.x + offset * Math.sin(holder?.yaw ?? 0),
          f.y + (carried ? poses[holder.stance].height * 0.55 : f.dropped ? 0 : 0.37),
          f.z + offset * Math.cos(holder?.yaw ?? 0),
        )
        flag.root.scale.setScalar(carried ? 0.72 : 1)
        flag.root.rotation.y = carried ? holder.yaw + 0.35 : side === 'blue' ? 0.93 : -2.21
        flag.wave(t)
      }
    while (this.grenades.length < s.grenades.length) {
      const obj = this.grenades[0]?.clone() ?? grenadeModel()
      this.scene.add(obj)
      this.grenades.push(obj)
    }
    this.grenades.forEach((o, i) => {
      const round = s.grenades[i]
      o.visible = !!round
      if (round) {
        const { x, y, z } = round.velocity
        o.position.copy(round)
        o.rotation.set(Math.atan2(y, Math.hypot(x, z)), Math.atan2(-x, -z), t * 12, 'YXZ')
      }
    })
  }
  private outlet(shot: Shot, me: Player) {
    if (shot.owner === me.id) {
      // Reproject both first-person sockets through the wider world camera.
      const factor =
        Math.tan((this.camera.fov * Math.PI) / 360) / Math.tan((this.armsCamera.fov * Math.PI) / 360)
      const world = (v: T.Vector3) => this.camera.localToWorld(new T.Vector3(v.x * factor, v.y * factor, v.z))
      return {
        muzzle: world(this.fp.muzzle),
        port: world(this.fp.port),
        right: new T.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion),
      }
    }
    const gun = this.agents.get(shot.owner)?.gun
    const world = (x: number, z: number) => gun?.localToWorld(new T.Vector3(x, 0, z)) ?? vector(shot.origin)
    return {
      muzzle: world(0, mounts[shot.weapon].muzzle),
      port: world(0.041, -0.128),
      right: world(1, 0).sub(world(0, 0)).normalize(),
    }
  }
  draw(
    s: State,
    me: Player,
    pos: Body,
    yaw: number,
    pitch: number,
    aim: boolean,
    dt: number,
    fov: number,
    settings = defaultMotion,
    contact?: Contact,
  ) {
    const key = weaponOf(me).key
    const ads = aim && me.hp > 0 && !me.reload && !me.swap
    this.zoom += ((ads ? 1 : 0) - this.zoom) * (1 - Math.exp(-dt * 19))
    this.camera.fov = fov / (1 + this.zoom * (weapons[key].zoom - 1))
    this.camera.updateProjectionMatrix()
    const y = me.hp ? poses[pos.stance].eye : 0.46
    if (this.life !== me.spawnTime) {
      this.eye = y
      this.life = me.spawnTime
    }
    this.eye += (y - this.eye) * (1 - Math.exp(-dt * 23))
    const m = this.motion.sample(s, me, pos, yaw, pitch, this.zoom, dt, settings)
    this.camera.position.set(pos.x, pos.y + this.eye + m.y, pos.z)
    const death = me.hp ? 0 : clamp((s.time - me.hurtTime) * 2.2, 0, 1)
    this.camera.rotation.set(
      pitch * (1 - death) - death * 0.21,
      yaw,
      m.roll + (death * 0.19 * settings.shake) / 100,
      'YXZ',
    )
    this.camera.updateMatrixWorld()
    this.actors(s, me, dt, contact)
    this.items(s, me)
    this.signal?.(s.wave?.inbound, s.time)
    if (me.hp) this.fp.update(me, this.zoom, s.time, dt, m)
    this.effects.update(s, me, this.camera, shot => this.outlet(shot, me), contact)
    this.renderer.clear()
    this.arenaTime.value = s.time
    this.renderer.render(this.scene, this.camera)
    if (!me.hp) return
    if (key === 'scout' && this.zoom > 0.78) return
    this.lights.orient(this.camera)
    this.renderer.clearDepth()
    this.renderer.render(this.armsScene, this.armsCamera)
  }
  marker(p: Position, offset: number) {
    const v = new T.Vector3(p.x, p.y + offset, p.z).project(this.camera)
    const behind = v.z > 1
    const side = angleDelta(facing(this.camera.position, p), this.camera.rotation.y)
    return {
      x: behind ? (side > 0 ? 96 : 4) : clamp((v.x + 1) * 50, 4, 96),
      y: behind ? 50 : clamp((1 - v.y) * 50, 16, 78),
      outside: behind || Math.abs(v.x) > 0.94 || Math.abs(v.y) > 0.94,
      distance: Math.round(gap(this.camera.position, p)),
    }
  }
}
