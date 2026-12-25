import * as T from 'three'
import { Kit, type Sheet, type Crop, type FinishName } from './kit.ts'

// Model in coordinates of the painted side elevation. Extrude each component
// separately, projecting only the two flat faces into its original UV island.
// Edges get their own bevels, normals and worn-metal finish instead of streaks.
export class Profile {
  sheet: Sheet
  k: Kit
  cx: number
  cy: number
  scale: number
  constructor(k: Kit, sheet: 'standard', cx: number, cy: number, scale: number) {
    this.k = k
    this.sheet = sheet
    this.cx = cx
    this.cy = cy
    this.scale = scale
  }
  // The right cap mirrors the silhouette. Place a separate UV patch here
  // so the small painted lettering reads correctly on both faces.
  lettering(crop: Crop, depth: number) {
    const [x, y, w, h] = crop,
      s = this.scale
    this.k.panel(
      this.sheet,
      crop,
      [(depth + 0.75) * s, (this.cy - y - h / 2) * s, (x + w / 2 - this.cx) * s],
      w * s,
      h * s,
      Math.PI / 2,
    )
  }
  part(coords: number[], depth: number, tint: number | FinishName, bevel = 3, offset = 0) {
    const s = this.scale
    const vertices: T.Vector2[] = []
    for (let i = 0; i < coords.length; i += 2)
      vertices.push(new T.Vector2((coords[i] - this.cx) * s, (this.cy - coords[i + 1]) * s))
    const shape = new T.Shape(vertices)
    const g = new T.ExtrudeGeometry(shape, {
      depth: depth * s,
      bevelEnabled: bevel > 0,
      bevelSegments: 1,
      bevelSize: bevel * s,
      bevelThickness: bevel * s,
      curveSegments: 1,
    })
    g.translate(0, 0, -(depth / 2 + offset) * s)
    const pos = g.attributes.position,
      normal = g.attributes.normal
    const bounds = new T.Box3().setFromBufferAttribute(pos as T.BufferAttribute)
    const size = bounds.getSize(new T.Vector3())
    const sides: number[] = [],
      caps: number[] = [],
      uvSides: number[] = [],
      uvCaps: number[] = []
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i)
      if (Math.abs(normal.getZ(i)) > 0.999) {
        caps.push(x, y, z)
        uvCaps.push((this.cx + x / s) / 1536, 1 - (this.cy - y / s) / 1024)
      } else {
        sides.push(x, y, z)
        const u =
          Math.abs(normal.getY(i)) > Math.abs(normal.getX(i))
            ? (x - bounds.min.x) / size.x
            : (y - bounds.min.y) / size.y
        uvSides.push(u, (z - bounds.min.z) / size.z)
      }
    }
    for (const [pp, uv, top] of [
      [caps, uvCaps, true],
      [sides, uvSides, false],
    ] as const) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(pp, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      geo.computeVertexNormals()
      if (!top && typeof tint === 'string') this.k.clad(geo, tint, [0, 0, 0], [0, -Math.PI / 2, 0], 'panel')
      else
        this.k.part(
          geo,
          top ? 0xffffff : (tint as number),
          top ? this.sheet : 'paint',
          [0, 0, 0],
          [0, -Math.PI / 2, 0],
        )
    }
    g.dispose()
  }
}
