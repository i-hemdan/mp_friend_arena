import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import standard from '../../docs/art/standard.png'
import operative from '../../docs/art/operative.png'
import objectives from '../../docs/art/objectives.png'
import field from '../../docs/art/field.png'

const sources = { standard, operative, objectives, field }
const finishes = { steel: 0, silver: 1, wood: 2, olive: 3, brass: 4, grip: 5 }
export type FinishName = keyof typeof finishes
export type Sheet = keyof typeof sources
type Finish = Sheet | 'paint' | 'glow' | 'cloth' | 'camo' | 'lens'
type XYZ = [number, number, number]
export type Crop = [number, number, number, number]
const dims = (sheet: Sheet) => (sheet === 'objectives' ? [1672, 941] : [1536, 1024])
const mats = new Map<Finish, T.Material>()
const images = new Map<Sheet, T.Texture>()
export function reference(sheet: Sheet) {
  if (!images.has(sheet)) {
    const texture = new T.TextureLoader().load(sources[sheet])
    texture.colorSpace = T.SRGBColorSpace
    texture.anisotropy = 4
    images.set(sheet, texture)
  }
  return images.get(sheet)!
}
export function warmTextures() {
  for (const k of Object.keys(sources) as Sheet[]) reference(k)
}

// Low-resolution fabric and scuffed finish for surfaces the art sheets do
// not show. Only neutral detail is stored here, palette comes from vertices.
function detailTexture(name: 'paint' | 'camo' | 'cloth') {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 128
  const c = tile.getContext('2d')!
  let n = 215
  const rand = () => {
    n = (n * 16807) % 2147483647
    return n / 2147483647
  }
  c.fillStyle = '#e4e1dc'
  c.fillRect(0, 0, 128, 128)
  if (name === 'camo') {
    for (let i = 0; i < 220; i++) {
      const x = rand() * 128,
        y = rand() * 128
      const shade = rand()
      c.fillStyle = shade < 0.35 ? '#95968d' : shade > 0.73 ? '#f9f5de' : '#c4c2b1'
      c.beginPath()
      for (let j = 0; j < 7; j++) {
        const a = (j * 2 * Math.PI) / 7,
          r = rand() * 16 + 4
        c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
      }
      c.fill()
    }
  }
  if (name !== 'paint') {
    c.fillStyle = '#16171328'
    for (let i = 0; i < 128; i += 3) {
      c.fillRect(0, i, 128, 1)
      c.fillRect(i, 0, 1, 128)
    }
  } else {
    c.strokeStyle = '#ffffff88'
    c.lineWidth = 0.8
    for (let j = 0; j < 110; j++) {
      const x = rand() * 128,
        y = rand() * 128
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + rand() * 7, y + rand() * 6 - 3)
      c.stroke()
    }
    c.strokeStyle = '#ffffffd0'
    c.strokeRect(0.5, 0.5, 127, 127)
    c.strokeStyle = '#00000020'
    c.strokeRect(1.5, 1.5, 125, 125)
  }
  for (let i = 0; i < 11000; i++) {
    c.fillStyle = rand() > 0.48 ? '#ffffff20' : '#15181b15'
    c.fillRect(rand() * 128, rand() * 128, 1, 1)
  }
  const tex = new T.CanvasTexture(tile)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  return tex
}
// A coated glass reflection painted in local lens space. The small bevel
// and catch light on the lens are separate geometry.
function optic() {
  const c = document.createElement('canvas')
  c.width = c.height = 96
  const ctx = c.getContext('2d')!
  const sky = ctx.createLinearGradient(19, 0, 70, 96)
  sky.addColorStop(0, '#071417')
  sky.addColorStop(0.37, '#477071')
  sky.addColorStop(0.54, '#293835')
  sky.addColorStop(0.57, '#121d21')
  sky.addColorStop(0.86, '#091419')
  sky.addColorStop(1, '#133238')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 96, 96)
  const rim = ctx.createRadialGradient(48, 48, 23, 48, 48, 48)
  rim.addColorStop(0, '#000a0c00')
  rim.addColorStop(1, '#060e11ee')
  ctx.fillStyle = rim
  ctx.fillRect(0, 0, 96, 96)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshPhongMaterial({ map, specular: 0x4c6364, shininess: 84 })
}
function material(kind: Finish) {
  let m = mats.get(kind)
  if (!m) {
    if (kind === 'lens') m = optic()
    else if (kind === 'glow') m = new T.MeshBasicMaterial({ vertexColors: true })
    else {
      const fabric = kind === 'cloth' || kind === 'camo'
      const map = kind === 'paint' || fabric ? detailTexture(kind) : reference(kind)
      m = new T.MeshPhongMaterial({
        map,
        vertexColors: true,
        flatShading: true,
        shininess: fabric ? 6 : 26,
        specular: fabric ? 0x0b0d0e : 0x353632,
      })
    }
    mats.set(kind, m)
  }
  return m
}
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

// A ring is y, x-radius, z-radius, optional centre X and centre Z.
// Non-uniform rings retain faceted silhouettes around elbows, collars, etc.
export type Ring = [number, number, number, number?, number?]
function loft(rings: Ring[], sides: number) {
  const pos: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  for (const [j, [y, rx, rz, x = 0, z = 0]] of rings.entries()) {
    for (let i = 0; i <= sides; i++) {
      const a = ((i + 0.5) * Math.PI * 2) / sides
      pos.push(x + rx * Math.cos(a), y, z + rz * Math.sin(a))
      uv.push(i / sides, j / (rings.length - 1))
      const n = j * (sides + 1) + i
      if (j > 0 && i > 0) indices.push(n - 1, n, n - sides - 1, n - 1, n - sides - 1, n - sides - 2)
    }
  }
  const last = (rings.length - 1) * (sides + 1)
  for (let i = 1; i < sides - 1; i++) indices.push(0, i, i + 1, last, last + i + 1, last + i)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

// Each rigid part is batched by finish. Parts that animate independently
// (hands, bolt, magazine, joints) have their own parent transform.
export class Kit {
  private batches = new Map<Finish, T.BufferGeometry[]>()
  part(
    geometry: T.BufferGeometry,
    color: number,
    kind: Finish = 'paint',
    at: XYZ = [0, 0, 0],
    rot: XYZ = [0, 0, 0],
  ) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2])
    g.translate(...at)
    const colors = new Float32Array(g.attributes.position.count * 3)
    const tint = new T.Color(color)
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    if (!this.batches.has(kind)) this.batches.set(kind, [])
    this.batches.get(kind)!.push(g)
    return g
  }
  box(color: number, at: XYZ, dims: XYZ, rot: XYZ = [0, 0, 0], kind: Finish = 'paint') {
    return this.part(new T.BoxGeometry(...dims), color, kind, at, rot)
  }
  // The field sheet is a 3 x 2 atlas. Fold adjacent UV strips together
  // without a discontinuity at the back of a cylindrical part.
  clad(
    g: T.BufferGeometry,
    name: FinishName,
    at: XYZ,
    rot: XYZ = [0, 0, 0],
    style: 'panel' | 'plate' | 'wrap' | 'band' = 'plate',
    color = 0xffffff,
  ) {
    const tile = finishes[name],
      uv = g.attributes.uv
    const u0 = tile % 3,
      v0 = 1 - Math.floor(tile / 3)
    for (let i = 0; i < uv.count; i++) {
      let u = uv.getX(i),
        v = uv.getY(i)
      const wrap = style === 'wrap' || style === 'band'
      const cap = wrap && Math.abs(g.attributes.normal.getY(i)) > 0.98
      if (wrap && !cap) u = 1 - Math.abs(((u * (style === 'wrap' ? 2 : 4)) % 2) - 1)
      const inset = cap || style === 'plate' || style === 'band' ? 0.155 : 0.012
      u = inset + (1 - 2 * inset) * u
      const rim = cap || style === 'plate' ? inset : 0.012
      v = rim + (1 - 2 * rim) * v
      uv.setXY(i, (u0 + u) / 3, (v0 + v) / 2)
    }
    return this.part(g, color, 'field', at, rot)
  }
  // Cylinder axis is +Y unless rotated. Top radius may differ for tapered pieces.
  tube(
    color: number,
    at: XYZ,
    r: number,
    h: number,
    rot: XYZ = [0, 0, 0],
    sides = 12,
    kind: Finish = 'paint',
    top = r,
  ) {
    return this.part(new T.CylinderGeometry(top, r, h, sides), color, kind, at, rot)
  }
  loft(color: number, rings: Ring[], sides = 10, kind: Finish = 'cloth') {
    return this.part(loft(rings, sides), color, kind)
  }
  ball(color: number, at: XYZ, r: XYZ, kind: Finish = 'paint') {
    return this.part(new T.SphereGeometry(1, 12, 7).scale(...r), color, kind, at)
  }
  panel(sheet: Sheet, crop: Crop, at: XYZ, w: number, h: number, yaw = 0, color = 0xffffff) {
    const g = new T.PlaneGeometry(w, h),
      uv = g.attributes.uv
    const [sw, sh] = dims(sheet)
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (crop[0] + uv.getX(i) * crop[2]) / sw, 1 - (crop[1] + (1 - uv.getY(i)) * crop[3]) / sh)
    return this.part(g, color, sheet, at, [0, yaw, 0])
  }
  finish() {
    const obj = new T.Group()
    for (const [kind, geos] of this.batches) {
      const geometry = mergeGeometries(geos)
      const mesh = new T.Mesh(geometry, material(kind))
      mesh.castShadow = kind !== 'glow'
      obj.add(mesh)
      for (const geo of geos) geo.dispose()
    }
    this.batches.clear()
    return obj
  }
}

export const ZAXIS: XYZ = [Math.PI / 2, 0, 0]
export const XAXIS: XYZ = [0, 0, Math.PI / 2]
export const dark = 0x28282b,
  iron = 0x555457,
  rubber = 0x1e2025,
  edge = 0xa9a19a
export const teamColor = { blue: 0x19bfff, red: 0xff422b, free: 0xff841b }
export const uniform = { blue: 0x348cb0, red: 0xb74732, free: 0x8a9150 }
