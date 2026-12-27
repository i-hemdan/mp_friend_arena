import * as T from 'three'
import type { Plan } from '../maps/plan.ts'
import type { Wave } from '../holdout.ts'
import { Kit, dark, iron } from './kit.ts'

// Each light is mounted on the architecture above an actual entrance.
// The storm gantry can be spotted all the way from the opposite pier.
const housings = new Map<boolean, T.Group>()
function housing(stone: boolean) {
  if (!housings.has(stone)) {
    const k = new Kit()
    if (stone) {
      k.tube(0xb07d43, [0, 0.046, 0], 0.394, 0.147, undefined, 10, 'paint', 0.276)
      k.tube(0x694125, [0, 0.243, 0], 0.268, 0.304, undefined, 10, 'paint', 0.493)
      k.tube(0xffc463, [0, 0.388, 0], 0.524, 0.071, undefined, 12)
      k.tube(0x613429, [0, 0.42, 0], 0.454, 0.089, undefined, 12)
      k.tube(0xd56826, [0, 0.461, 0], 0.384, 0.029, undefined, 12, 'glow')
    } else {
      k.box(iron, [0, 0.059, 0], [0.72, 0.118, 0.36])
      k.tube(dark, [0, 0.28, 0], 0.079, 0.432)
      k.tube(iron, [0, 0.502, 0], 0.244, 0.11)
      k.tube(0x96331a, [0, 0.739, 0], 0.162, 0.381, undefined, 8)
      k.tube(dark, [0, 0.954, 0], 0.176, 0.071)
      for (const x of [-0.161, 0.161])
        for (const z of [-0.116, 0.116]) k.box(iron, [x, 0.723, z], [0.027, 0.437, 0.033])
    }
    housings.set(stone, k.finish())
  }
  return housings.get(stone)!.clone()
}

let lamp: T.SpriteMaterial | undefined
function flare() {
  if (!lamp) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 96
    const c = canvas.getContext('2d')!,
      g = c.createRadialGradient(48, 48, 0, 48, 48, 48)
    g.addColorStop(0, '#fff8b8')
    g.addColorStop(0.11, '#ffbc54')
    g.addColorStop(0.21, '#ff561ae6')
    g.addColorStop(0.49, '#ff3e0b79')
    g.addColorStop(1, '#ff2f0700')
    c.fillStyle = g
    c.fillRect(0, 0, 96, 96)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    lamp = new T.SpriteMaterial({ map, blending: T.AdditiveBlending, depthWrite: false, transparent: true })
  }
  return new T.Sprite(lamp)
}

export function arrivals(plan: Plan, parent: T.Group) {
  if (!plan.front) return
  const lights = plan.front.gates.map(({ beacon, cue }) => {
    const brazier = cue === 'stone'
    const base = housing(brazier),
      lamp = flare()
    base.position.set(beacon.x, beacon.y, beacon.z)
    base.add(lamp)
    parent.add(base)
    lamp.visible = false
    return { lamp, brazier }
  })
  return (inbound: Wave['inbound'], time: number) => {
    lights.forEach(({ lamp, brazier }, i) => {
      lamp.visible = inbound?.gate === i && time <= inbound.at
      if (!inbound || !lamp.visible) return
      const age = time - inbound.since
      const pulse = brazier
        ? 0.84 + 0.089 * Math.sin(34 * age) + 0.071 * Math.cos(51 * age)
        : 0.41 + 0.59 * Math.sin(age * 7.15) ** 2
      const size = (brazier ? 2.73 : 3.11) * pulse
      lamp.position.set(0, brazier ? 0.44 + size * 0.17 : 0.73, 0)
      lamp.scale.set(size, size * (brazier ? 1.55 : 1), 1)
    })
  }
}
