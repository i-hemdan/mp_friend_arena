import * as T from 'three'
import { Kit, XAXIS, dark, iron, rubber, teamColor, uniform, group } from './kit.ts'
import { animateFlash, flashModel, warningLight } from './flash.ts'
import { cycleWeapon, model, mounts } from './weapons.ts'
import { armor, greave, helmet } from './raidGear.ts'
import type { Raider } from '../raids.ts'
import type { Player, Side, Weapon } from '../rules.ts'
import { weaponOf } from '../rules.ts'
import { compression } from '../motion.ts'
import { angleDelta, poses } from '../physics.ts'

const black = 0x27272a,
  nylon = 0x3b3839,
  graphite = 0x484549,
  olive = 0x717244
const signs = [-1, 1]
const cache = new Map<string, T.Group>()
function copy(id: string, make: () => T.Group) {
  if (!cache.has(id)) cache.set(id, make())
  return cache.get(id)!.clone()
}

function head() {
  const kit = new Kit()
  kit.loft(
    black,
    [
      [-0.176, 0.068, 0.076, 0, -0.028],
      [-0.126, 0.1, 0.117, 0, -0.018],
      [-0.025, 0.122, 0.132],
      [0.082, 0.12, 0.136],
      [0.131, 0.089, 0.106],
      [0.156, 0.045, 0.07],
    ],
    12,
    'cloth',
  )
  kit.loft(rubber, [
    [-0.24, 0.083, 0.071],
    [-0.095, 0.089, 0.089],
  ])
  kit.box(rubber, [0, 0, -0.112], [0.22, 0.096, 0.049])
  // Mirror visor with a bright thin brow and two angled wings.
  kit.panel('operative', [209, 80, 72, 25], [0, 0.006, -0.144], 0.193, 0.078, Math.PI)
  kit.box(0xffb33d, [0, 0.046, -0.145], [0.178, 0.005, 0.005], [0, 0, 0], 'glow')
  for (const s of signs) {
    kit.box(0xe67a16, [s * 0.103, 0.005, -0.108], [0.017, 0.076, 0.078], [0, s * 0.46, 0], 'glow')
    kit.box(0xffc54a, [s * 0.104, 0.043, -0.109], [0.017, 0.004, 0.078], [0, s * 0.46, 0], 'glow')
    kit.box(iron, [s * 0.109, 0.082, -0.011], [0.028, 0.115, 0.046], [0, 0, s * 0.42])
    kit.tube(rubber, [s * 0.129, -0.007, 0], 0.076, 0.044, XAXIS, 8)
    kit.tube(olive, [s * 0.151, -0.008, 0], 0.066, 0.041, XAXIS, 8)
    kit.box(0x4c4d34, [s * 0.17, -0.009, 0], [0.018, 0.07, 0.092])
  }
  kit.box(iron, [0, 0.146, 0], [0.164, 0.018, 0.046])
  kit.box(iron, [-0.117, -0.073, -0.092], [0.015, 0.014, 0.178], [-0.37, 0.34, 0])
  kit.box(dark, [-0.074, -0.107, -0.166], [0.054, 0.029, 0.027])
  return kit.finish()
}
function torso(team: Side) {
  const kit = new Kit()
  const color = uniform[team]
  kit.loft(
    color,
    [
      [0, 0.192, 0.127],
      [0.16, 0.176, 0.121],
      [0.443, 0.258, 0.144],
      [0.547, 0.237, 0.128],
      [0.596, 0.102, 0.099],
    ],
    10,
    'camo',
  )
  kit.loft(
    nylon,
    [
      [0.1, 0.207, 0.139],
      [0.36, 0.243, 0.17],
      [0.476, 0.25, 0.151],
    ],
    10,
  )
  kit.box(nylon, [0, 0.316, -0.135], [0.341, 0.315, 0.071], [0, 0, 0], 'cloth')
  kit.panel('operative', [198, 231, 123, 67], [0, 0.405, -0.173], 0.293, 0.122, Math.PI)
  for (const s of signs) {
    kit.box(black, [0.14 * s, 0.466, 0], [0.075, 0.221, 0.29], [0, 0, s * -0.16], 'cloth')
    kit.box(iron, [0.14 * s, 0.481, -0.151], [0.074, 0.038, 0.016])
    kit.box(color, [s * 0.066, 0.544, -0.116], [0.092, 0.124, 0.054], [-0.21, 0, 0.54 * s], 'camo')
    kit.box(black, [s * 0.198, 0.068, 0], [0.086, 0.145, 0.186], [0, 0, 0], 'cloth')
    for (let j = 0; j < 3; j++)
      kit.box(graphite, [0, 0.174 + j * 0.11, 0.16], [0.355, 0.039, 0.024], [0, 0, 0], 'cloth')
  }
  for (let i = -1; i <= 1; i++) {
    kit.box(nylon, [i * 0.112, 0.237, -0.181], [0.102, 0.189, 0.07], [0, 0, 0], 'cloth')
    kit.panel(
      'operative',
      [194 + 41 * (i + 1), 302, 36, 75],
      [i * 0.112, 0.237, -0.218],
      0.103,
      0.189,
      Math.PI,
    )
  }
  kit.box(black, [0, 0.38, 0.169], [0.227, 0.197, 0.039])
  for (let i = 0; i < 2; i++)
    for (const s of signs)
      kit.box(
        teamColor[team],
        [s * 0.043, 0.39 + i * 0.064, 0.191],
        [0.108, 0.035, 0.006],
        [0, 0, s * 0.55],
        'glow',
      )
  kit.loft(
    rubber,
    [
      [0, 0.219, 0.145],
      [0.098, 0.22, 0.146],
    ],
    10,
  )
  kit.box(iron, [0, 0.042, -0.144], [0.122, 0.076, 0.028])
  kit.box(dark, [0, 0.042, -0.161], [0.078, 0.034, 0.008])
  return kit.finish()
}

// Limb models run down their local Y axis. The sockets are solved on the rig
// after placing the weapon, so hands stay attached in all three postures.
function limb(team: Side, kind: 'thigh' | 'shin' | 'upper' | 'fore') {
  const k = new Kit(),
    tint = uniform[team]
  if (kind === 'thigh') {
    k.loft(
      tint,
      [
        [-0.457, 0.091, 0.101],
        [-0.37, 0.108, 0.121],
        [-0.35, 0.093, 0.105],
        [-0.201, 0.136, 0.135],
        [0.036, 0.127, 0.13],
      ],
      10,
      'camo',
    )
    k.box(tint, [0, -0.213, 0.059], [0.259, 0.148, 0.109], [0, 0, 0], 'camo')
    k.box(black, [0, -0.415, -0.079], [0.168, 0.16, 0.094])
    k.panel('operative', [133, 628, 71, 100], [0, -0.414, -0.127], 0.137, 0.161, Math.PI)
  } else if (kind === 'shin') {
    k.loft(
      tint,
      [
        [-0.337, 0.089, 0.083],
        [-0.235, 0.119, 0.124],
        [-0.2, 0.091, 0.11],
        [-0.167, 0.114, 0.111],
        [0.033, 0.096, 0.099],
      ],
      10,
      'camo',
    )
  } else {
    const upper = kind === 'upper'
    const r = upper ? 0.096 : 0.077
    k.loft(
      tint,
      [
        [upper ? -0.36 : -0.271, r * 0.82, r * 0.78],
        [-0.253, r * 1.06, r],
        [-0.216, r * 0.95, r * 0.88],
        [-0.185, r * 1.06, r],
        [-0.064, r * 1.1, r * 1.1],
        [0.041, r * 0.9, r * 0.9],
      ],
      10,
      'camo',
    )
    if (upper) {
      k.loft(
        teamColor[team],
        [
          [-0.164, 0.116, 0.115],
          [-0.108, 0.116, 0.115],
        ],
        10,
        'glow',
      )
      k.box(rubber, [0, -0.132, 0], [0.229, 0.141, 0.12])
      for (const s of signs) k.box(nylon, [s * 0.109, -0.132, 0], [0.014, 0.119, 0.112], [0, 0, 0], 'cloth')
      for (const s of signs)
        for (let i = 0; i < 2; i++)
          for (const j of signs)
            k.box(
              teamColor[team],
              [s * 0.117, -0.148 + i * 0.041, j * 0.02],
              [0.006, 0.017, 0.055],
              [-j * 0.53, 0, 0],
              'glow',
            )
    } else {
      // Tuck the sleeve into the cuff, with aligned rings around the seam.
      k.loft(
        black,
        [
          [-0.373, 0.051, 0.046],
          [-0.324, 0.056, 0.05],
          [-0.294, 0.068, 0.064],
          [-0.258, 0.076, 0.072],
        ],
        10,
        'cloth',
      )
      k.loft(
        graphite,
        [
          [-0.314, 0.064, 0.06],
          [-0.284, 0.074, 0.07],
        ],
        10,
        'cloth',
      )
      k.loft(
        rubber,
        [
          [-0.302, 0.07, 0.066],
          [-0.293, 0.073, 0.069],
        ],
        10,
      )
    }
  }
  return k.finish()
}
function boot() {
  const k = new Kit()
  k.loft(
    black,
    [
      [-0.124, 0.088, 0.159, 0, -0.054],
      [-0.081, 0.092, 0.155, 0, -0.055],
      [-0.035, 0.088, 0.124, 0, -0.026],
      [0.019, 0.084, 0.101],
      [0.067, 0.094, 0.105],
    ],
    10,
  )
  k.loft(
    rubber,
    [
      [-0.146, 0.094, 0.163, 0, -0.054],
      [-0.112, 0.096, 0.164, 0, -0.054],
    ],
    10,
  )
  k.panel('operative', [119, 831, 70, 68], [0, 0.014, -0.104], 0.125, 0.106, Math.PI)
  for (let i = 0; i < 4; i++) k.box(iron, [0, -0.132, -0.138 + i * 0.062], [0.166, 0.018, 0.022])
  return k.finish()
}

export function glove(left: boolean) {
  return copy(left ? 'leftHand' : 'rightHand', () => {
    const k = new Kit(),
      s = left ? -1 : 1
    k.ball(black, [s * 0.026, -0.004, 0], [0.047, 0.056, 0.062], 'cloth')
    k.loft(
      0x403d40,
      [
        [-0.038, 0.01, 0.027, s * 0.052],
        [-0.025, 0.015, 0.04, s * 0.057],
        [0.022, 0.015, 0.042, s * 0.057],
        [0.035, 0.009, 0.029, s * 0.053],
      ],
      8,
    )
    k.panel('operative', [1374, 427, 72, 55], [s * 0.071, 0, 0], 0.051, 0.041, (s * Math.PI) / 2)
    const finger = (a: T.Vector3, b: T.Vector3, r: number, color: number) => {
      const d = b.clone().sub(a)
      const g = new T.CapsuleGeometry(r, d.length(), 2, 7)
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()))
      g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
      k.part(g, color, 'cloth')
    }
    // Four curled fingers and the opposing thumb.
    for (let i = 0; i < 4; i++) {
      const y = 0.032 - i * 0.022
      const joint = new T.Vector3(-s * 0.018, y, -0.049)
      finger(new T.Vector3(s * 0.042, y, -0.036), joint, 0.011, nylon)
      finger(joint, new T.Vector3(-s * 0.027, y, -0.022 + i * 0.002), 0.0105, graphite)
    }
    const thumb = new T.Vector3(-s * 0.021, 0.025, 0.022)
    finger(new T.Vector3(s * 0.014, 0.008, 0.043), thumb, 0.021, nylon)
    finger(thumb, new T.Vector3(-s * 0.025, 0.036, -0.022), 0.016, graphite)
    return k.finish()
  })
}

export const armModel = (team: Side) => copy(team + 'fore', () => limb(team, 'fore'))
const down = new T.Vector3(0, -1, 0),
  diff = new T.Vector3()
export function link(obj: T.Object3D, a: T.Vector3, b: T.Vector3, length: number) {
  obj.position.copy(a)
  diff.subVectors(b, a)
  obj.scale.y = diff.length() / length
  obj.quaternion.setFromUnitVectors(down, diff.normalize())
}
const wrist = new T.Vector3()
export function linkFore(obj: T.Group, elbow: T.Vector3, grip: T.Vector3) {
  const length = grip.distanceTo(elbow)
  wrist.copy(grip).lerp(elbow, Math.min(0.16, 0.054 / Math.max(0.01, length)))
  link(obj, elbow, wrist, 0.352)
}
export function operative(team: Side) {
  const root = new T.Group(),
    body = copy(team + 'body', () => torso(team)),
    mask = copy('head', head)
  root.add(body, mask)
  // A raider slot is reused across waves. Swap the armor and keep the
  // articulated limbs, weapon cache and death animation intact.
  const plates: T.Group[] = []
  let uniformKey = '',
    shell: T.Group | undefined,
    vest: T.Group | undefined
  let cue: T.Sprite | undefined,
    signal = 0,
    flee = 0
  function dress(raider?: Raider) {
    const id = raider ? raider.rank + '/' + raider.role : ''
    if (uniformKey === id) return
    if (cue) cue.visible = false
    signal = flee = 0
    if (shell) mask.remove(shell)
    if (vest) body.remove(vest)
    for (const plate of plates) plate.removeFromParent()
    plates.length = 0
    uniformKey = id
    if (raider) {
      const { role: next, rank } = raider
      shell = copy(id + 'helm', () => helmet(next, rank))
      vest = copy(id + 'vest', () => armor(next, rank))
      mask.add(shell)
      body.add(vest)
      if (next === 'heavy' || next === 'warden') {
        for (const { shin } of limbs) {
          const plate = copy(next + 'greave', () => greave(next))
          shin.add(plate)
          plates.push(plate)
        }
      }
    }
  }
  const limbs = signs.map(s => {
    const thigh = copy(team + 'leg', () => limb(team, 'thigh'))
    const shin = copy(team + 'shin', () => limb(team, 'shin'))
    const shoe = copy('boots', boot)
    const upper = copy(team + 'upper', () => limb(team, 'upper'))
    const fore = armModel(team)
    const hand = glove(s < 0)
    root.add(thigh, shin, shoe, upper, fore, hand)
    return { s, thigh, shin, shoe, upper, fore, hand }
  })
  const gun = group(root)
  const flash = flashModel()
  gun.add(flash)
  let key: Weapon | undefined, held: T.Group | undefined
  const stock = new Map<Weapon, T.Group>()
  const v = () => new T.Vector3()
  const shoulder = v(),
    elbow = v(),
    hip = v(),
    knee = v(),
    foot = v(),
    gesture = v()
  let stanceY = poses.stand.eye,
    flatten = 0
  let phase = 0,
    moving = 0,
    dx = 0,
    dz = -1,
    prevX = 0,
    prevZ = 0
  function pose(
    p: Player,
    t: number,
    dt: number,
    length: number,
    rise = 0,
    down = 0,
    backwards = false,
    flail = 0,
  ) {
    dress(p.raider)
    const action = p.hp && (p.raider?.until ?? 0) > t ? p.raider?.action : undefined
    const blend = 1 - Math.exp(-dt * 19)
    signal += ((action === 'signal' ? 1 : 0) - signal) * blend
    flee += ((action === 'scatter' ? 1 : 0) - flee) * blend
    const urgent = action === 'salvo' || action === 'scope'
    const left = Math.max(0, (p.raider?.until ?? 0) - t)
    const fall = down * down * (3 - 2 * down)
    const sign = backwards ? -1 : 1
    const landing = p.hp ? compression(t - p.landTime, p.landSpeed) : 0
    const target = T.MathUtils.lerp(poses[p.stance].eye - 0.19 * landing, 0.179, fall)
    // Smooth the replicated stride phase and resolve the direction into
    // local axes, so strafing moves feet sideways rather than marching forward.
    const vx = p.x - prevX,
      vz = p.z - prevZ
    const magnitude = Math.hypot(vx, vz)
    if (magnitude > 0.0001 && magnitude < 1.5) {
      dx = vx / magnitude
      dz = vz / magnitude
    }
    prevX = p.x
    prevZ = p.z
    const side = dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)
    const forward = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)
    const gait = (p.steps + p.stepDistance / (p.sprinting ? 2.08 : poses[p.stance].stride)) * Math.PI
    phase += angleDelta(phase, gait) * (1 - Math.exp(-dt * 29))
    moving += ((p.grounded && p.moving ? 1 : 0) - moving) * (1 - Math.exp(-dt * 19))
    const a = 1 - Math.exp(-dt * 24)
    stanceY += (target - stanceY) * a
    flatten += ((p.stance === 'prone' ? 1 : fall) - flatten) * a
    const h = stanceY,
      duck = T.MathUtils.clamp((poses.stand.eye - h) / 0.58, 0, 1) * (1 - flatten)
    const stride = Math.sin(phase) * moving
    const bounce = (1 - Math.cos(2 * phase)) * 0.017 * moving * (1 - flatten)
    const low = 0.22 + rise * 0.43
    const pelvis = (0.878 - 0.44 * duck - bounce) * (1 - flatten) + low * flatten
    const rear = sign * length * 0.43 * flatten
    const slope = Math.atan2(rise, Math.max(length, 0.2)) * flatten
    const age = Math.max(0, t - p.hurtTime)
    const flinch = Math.max(0, 1 - age * 4.3) ** 2 * (1 - fall)
    const lateral = p.impulse.x * Math.cos(p.yaw) - p.impulse.z * Math.sin(p.yaw)
    const thrust = p.impulse.x * Math.sin(p.yaw) + p.impulse.z * Math.cos(p.yaw)
    const lean = Math.max(-0.19, Math.min(0.19, lateral * 0.043)) * flinch
    const recoilTorso = Math.max(-0.19, Math.min(0.19, thrust * 0.05)) * flinch
    const head = p.wound === 'head' ? 1.94 : 1
    body.position.set(stride * 0.018 + lean * 0.13, pelvis, rear + duck * 0.113)
    body.rotation.set(
      (-0.09 - 0.41 * duck) * (1 - flatten) -
        sign * ((1.3 + 0.18 * fall) * flatten + slope) +
        recoilTorso -
        flee * 0.27,
      -lean * 0.4 + signal * 0.19,
      stride * 0.04 + fall * 0.26 - lean + flail * 0.27,
    )
    body.scale.y = 1 - 0.07 * duck
    mask.position.set(
      lean * 0.48 * head,
      h - bounce - 0.086 * flee,
      -0.063 - flee * 0.13 + flatten * 0.07 + recoilTorso * 0.51,
    )
    mask.rotation.set(
      p.pitch * 0.64 * (1 - fall) + recoilTorso * head - sign * fall * 0.53 - flee * 0.41,
      lean * 0.6,
      -fall * 0.9 - lean * head,
    )
    const weapon = weaponOf(p).key,
      prop = mounts[weapon]
    if (weapon !== key) {
      if (held) gun.remove(held)
      key = weapon
      if (!stock.has(key)) stock.set(key, model(key))
      held = stock.get(key)!
      gun.add(held)
    }
    const since = p.lastWeapon === weapon ? t - p.shotTime : 10
    const pump = cycleWeapon(held!, weapon, since)
    const recoil = Math.max(0, 1 - since * 8.5)
    gun.visible = !!p.hp
    gun.position.set(
      0.082 + lean * 0.31,
      h - 0.224 + 0.138 * flatten - bounce - signal * 0.094 - flee * 0.184,
      -0.394 + 0.08 * flatten + recoil * 0.052,
    )
    gun.rotation.x =
      p.pitch * 0.78 - (p.reload ? 0.56 : 0) + recoil * 0.108 - fall * 0.28 - signal * 0.42 - flee * 0.81
    gun.rotation.z = p.reload ? 0.31 : fall
    if (urgent) {
      cue ??= warningLight()
      const scope = action === 'scope'
      const mount = scope ? mask : gun
      if (cue.parent !== mount) mount.add(cue)
      if (scope) cue.position.set(-0.063, 0.005, -0.291)
      else cue.position.set(0, 0, prop.muzzle - 0.056)
      const power = 1 - Math.min(1, left / (scope ? 0.64 : 1.22))
      const size = scope ? 0.42 + power * 0.55 : 0.58 + 0.47 * power + 0.16 * Math.sin(t * 26)
      cue.scale.set(size, size * (scope ? 0.67 : 1), 1)
      cue.visible = true
    } else if (cue) cue.visible = false
    gun.updateMatrix()
    animateFlash(flash, weapon, prop.muzzle, p.shots, since)
    for (const { s, thigh, shin, shoe, upper, fore, hand } of limbs) {
      const cycle = s * stride
      const sway = 0.119 * cycle * side * (1 - flatten)
      const lift = Math.max(0, Math.cos(phase) * s) * moving * (1 - flatten)
      hip.set(0.122 * s, pelvis, body.position.z)
      knee.set(
        s * (0.148 + 0.065 * flatten) + sway * 0.65,
        pelvis * 0.52 + duck * (s > 0 ? 0.175 : -0.083) + flatten * (0.04 + rise * 0.49) + lift * 0.059,
        0.21 * cycle * forward * (1 - flatten) -
          duck * (s > 0 ? 0.294 : 0.122) +
          sign * length * 0.712 * flatten -
          lift * 0.07,
      )
      foot.set(
        s * (0.155 + 0.098 * flatten) + sway,
        0.145 + lift * 0.149 + (0.072 + rise) * flatten,
        0.336 * cycle * forward * (1 - flatten) + duck * (s > 0 ? -0.15 : 0.19) + sign * length * flatten,
      )
      knee.x += s * fall * 0.103 + flail * 0.07
      knee.y += Math.abs(flail) * 0.16 + Math.max(0, fall * s) * 0.072
      foot.y += Math.abs(flail) * 0.146 + (!p.grounded && p.hp ? (s > 0 ? 0.12 : 0.2) : 0)
      link(thigh, hip, knee, 0.445)
      link(shin, knee, foot, 0.32)
      shoe.position.copy(foot)
      shoe.rotation.set(-sign * (1.21 * flatten + slope) + cycle * 0.21, s * -0.12, s * fall * 0.52)
      hand.position.fromArray(s > 0 ? prop.grip : prop.support)
      if (s < 0) hand.position.z += pump
      hand.position.applyMatrix4(gun.matrix)
      if (s < 0 && p.hp) {
        // Wind up with a fist overhead, then sweep the hand out toward
        // the flank. A panicking recruit instead covers the side of its head.
        const point = signal ? T.MathUtils.smoothstep(0.48 - left, 0, 0.33) : 0
        if (signal > 0.001)
          hand.position.lerp(
            gesture.set(-0.39 - 0.291 * point, h + 0.423 - 0.313 * point, -0.159 - 0.204 * point),
            signal,
          )
        if (flee > 0.001) hand.position.lerp(gesture.set(-0.162, h + 0.058 - bounce, -0.17), flee)
      }
      if (!p.hp) {
        const release = Math.min(1, down * 2.35)
        hand.position.lerp(
          v().set(
            s * (0.49 + 0.12 * flail),
            0.116 + Math.abs(flail) * (0.64 + s * 0.2) + rise * 0.15,
            sign * (0.16 + s * 0.33),
          ),
          release,
        )
      }
      hand.quaternion.copy(gun.quaternion)
      if (s < 0) {
        hand.rotateX(-1.13 + signal * 1.29 + flee * 1.83)
        hand.rotateZ(-1.27 * signal - 0.44 * flee)
      }
      shoulder.set(
        0.229 * s + lean * 0.38,
        h - 0.217 + flatten * 0.196 - bounce,
        -0.012 + sign * flatten * 0.159 + recoilTorso * 0.37,
      )
      elbow.copy(shoulder).lerp(hand.position, 0.48)
      elbow.x += s * (0.086 + fall * 0.128)
      elbow.y = Math.max(0.1, elbow.y - 0.183 + 0.04 * cycle * flatten)
      elbow.z += s > 0 ? 0.146 : 0.041
      if (s < 0 && p.hp) {
        if (signal > 0.001) {
          const lift = T.MathUtils.clamp((hand.position.y - h + 0.217) * 0.5, 0.062, 0.321)
          elbow.lerp(gesture.set(-0.513, h - 0.217 + lift, -0.094), signal)
        }
        if (flee > 0.001) elbow.lerp(gesture.set(-0.447, h - 0.197 - bounce, -0.273), flee)
      }
      link(upper, shoulder, elbow, 0.33)
      linkFore(fore, elbow, hand.position)
    }
  }
  return { root, pose, gun }
}
