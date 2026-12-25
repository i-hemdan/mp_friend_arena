import * as T from 'three'
import type { MovementPose } from '../motion.ts'
import { weaponOf, weapons, type Player, type Side, type Weapon } from '../rules.ts'
import { armModel, glove, linkFore } from './operative.ts'
import { animateFlash, flashModel } from './flash.ts'
import { group } from './kit.ts'
import { cycleWeapon, model, mounts } from './weapons.ts'

export class FirstPerson {
  readonly root = new T.Group()
  private gun = group(this.root)
  private hands = [glove(true), glove(false)]
  private sleeves = new Map<Side, T.Group[]>()
  private models = new Map<Weapon, T.Group>()
  private flash = flashModel()
  private flashLight = new T.PointLight(0xffb038, 0, 1.65)
  private arms?: T.Group[]
  private side?: Side
  private item?: Weapon
  private sprint = 0
  private reload = 0
  private life = -1
  readonly muzzle = new T.Vector3()
  readonly port = new T.Vector3()
  private kick = 0

  constructor() {
    this.gun.add(this.flash, this.flashLight, ...this.hands)
  }
  setKit(key: Weapon, side: Side) {
    if (key !== this.item) {
      if (this.item) this.gun.remove(this.models.get(this.item)!)
      if (!this.models.has(key)) this.models.set(key, model(key))
      this.gun.add(this.models.get(key)!)
      this.item = key
    }
    if (this.side !== side) {
      if (this.arms) this.root.remove(...this.arms)
      if (!this.sleeves.has(side)) this.sleeves.set(side, [armModel(side), armModel(side)])
      this.arms = this.sleeves.get(side)!
      this.root.add(...this.arms)
      this.side = side
    }
  }
  update(me: Player, zoom: number, t: number, dt: number, motion: MovementPose) {
    if (this.life !== me.spawnTime) {
      this.life = me.spawnTime
      this.kick = this.sprint = this.reload = 0
    }
    const key = weaponOf(me).key
    this.setKit(key, me.team)
    const m = mounts[key],
      hip = 1 - zoom,
      loadTime = weapons[key].load
    this.sprint += ((me.sprinting ? 1 : 0) - this.sprint) * (1 - Math.exp(-dt * 10))
    this.reload += (Math.sin((Math.PI * me.reload) / loadTime) - this.reload) * (1 - Math.exp(-dt * 24))
    const age = me.lastWeapon === key ? t - me.shotTime : 10
    const pump = cycleWeapon(this.models.get(key)!, key, age)
    const force = key === 'rifle' ? 0.58 : key === 'pistol' ? 0.74 : 1.25
    this.kick = Math.max(this.kick * Math.exp(-dt * 24), Math.max(0, 1 - age / 0.12) * force)
    const recoil = this.kick * (1 - 0.58 * zoom)
    const lowered = this.reload * 0.1 + this.sprint * 0.045 + me.swap * 0.8
    const x = key === 'launcher' ? 0.216 : key === 'pistol' ? 0.138 : 0.184
    const y = key === 'launcher' ? 0.221 : key === 'pistol' ? 0.117 : 0.176
    this.gun.scale.setScalar(m.size)
    this.gun.position.set(
      x * hip + motion.gunX,
      -y * hip - m.sight * m.size * zoom + motion.gunY - lowered,
      -m.depth + 0.047 * recoil - 0.025 * zoom,
    )
    this.gun.rotation.set(
      motion.gunPitch + hip * 0.092 + recoil * 0.103 + this.reload * 0.32 - this.sprint * 0.21,
      motion.gunYaw + hip * 0.168 + this.sprint * 0.36 + this.reload * 0.39,
      motion.gunRoll - this.reload * 0.7 - this.sprint * 0.25,
    )
    this.gun.updateMatrix()
    this.muzzle.set(0, 0, m.muzzle).applyMatrix4(this.gun.matrix)
    this.port.set(0.036, 0.014, key === 'pistol' ? -0.069 : -0.14).applyMatrix4(this.gun.matrix)
    animateFlash(this.flash, key, m.muzzle, me.shots, age)
    this.flashLight.position.copy(this.flash.position)
    this.flashLight.color.set(weapons[key].color)
    this.flashLight.intensity = Math.max(0, 1 - age / 0.09) ** 2 * 0.71
    for (const [i, hand] of this.hands.entries()) {
      hand.position.fromArray(i === 0 ? m.support : m.grip)
      if (!i) {
        hand.position.y -= this.reload * 0.196
        hand.position.z += pump
      }
      hand.rotation.set(i ? -0.13 : key === 'pistol' ? -0.42 : -1.15, 0, i ? 0.09 : -0.23)
      hand.scale.setScalar(1 / m.size)
      const wrist = hand.position.clone().applyMatrix4(this.gun.matrix)
      const elbow = new T.Vector3(i ? 0.333 : -0.191, -0.393, -0.042)
      linkFore(this.arms![i], elbow, wrist)
    }
  }
}
