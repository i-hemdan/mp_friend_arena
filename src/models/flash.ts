import * as T from 'three'
import type { Weapon } from '../rules.ts'

// Four small, cached flame shapes. A transparent edge lets the bore and
// nearby sights silhouette against the hot centre for just a few frames.
const variants: T.SpriteMaterial[] = []
function flare(seed: number) {
  const surface = document.createElement('canvas')
  surface.width = surface.height = 192
  const c = surface.getContext('2d')!
  c.translate(96, 96)
  c.rotate(seed * 1.1)
  const gradient = c.createRadialGradient(0, 0, 3, 0, 0, 95)
  for (const [r, color] of [
    [0, '#fffdf3'],
    [0.18, '#fffad8'],
    [0.34, '#ffca66eb'],
    [0.68, '#ff73281f'],
    [1, '#fd793100'],
  ] as const)
    gradient.addColorStop(r, color)
  c.fillStyle = gradient
  c.fillRect(-136, -136, 272, 272)
  c.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 9; i++) {
    c.rotate(0.7 + Math.sin(i + seed) * 0.18)
    const length = 65 + Math.sin(seed + i * 7.8) * 26
    const streak = c.createLinearGradient(0, 0, 0, length)
    streak.addColorStop(0, '#ffe4c2')
    streak.addColorStop(0.45, '#ff9b34be')
    streak.addColorStop(1, '#e3540800')
    c.fillStyle = streak
    c.beginPath()
    c.moveTo(-12, 5)
    c.quadraticCurveTo(-3, length * 0.58, 2, length)
    c.lineTo(3, length * 0.59)
    c.lineTo(12, 4)
    c.fill()
  }
  const tex = new T.CanvasTexture(surface)
  tex.colorSpace = T.SRGBColorSpace
  return new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false })
}

export function flashModel() {
  if (!variants.length) for (let i = 0; i < 4; i++) variants.push(flare(i))
  return new T.Sprite(variants[0])
}
const sizes: Record<Weapon, number> = {
  rifle: 0.258,
  pistol: 0.154,
  shotgun: 0.366,
  scout: 0.342,
  launcher: 0.25,
}
export function animateFlash(flash: T.Sprite, key: Weapon, muzzle: number, count: number, age: number) {
  flash.visible = age >= 0 && age < 0.052
  flash.position.set(key === 'launcher' ? (count % 2 ? -0.043 : 0.043) : 0, 0, muzzle - 0.048)
  if (!flash.visible) return
  flash.material = variants[count % 4]
  flash.scale.setScalar(sizes[key] * (1 - (0.88 * age) / 0.052))
}
