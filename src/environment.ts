import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { zoneAt, type Plan, type Surface, type Block } from './maps/plan.ts'
import { clamp, indoors, materialAt, topAt } from './physics.ts'

const moods = {
  interior: { floor: 0x818c8e, wall: 0xb6bdb8, sky: 0x324748, haze: 0x5d7472, sun: 0xffead5, ambient: 0.54 },
  overcast: { floor: 0x9ba6aa, wall: 0xc7d0ce, sky: 0xa8c9d7, haze: 0xcbe0e4, sun: 0xfff9ed, ambient: 0.83 },
  sunset: { floor: 0xb7a090, wall: 0xd6c1a6, sky: 0x9d96ac, haze: 0xffd5aa, sun: 0xffbd76, ambient: 0.71 },
  night: { floor: 0x78849b, wall: 0xabb3c7, sky: 0x282841, haze: 0x646989, sun: 0xe1deff, ambient: 0.48 },
  day: { floor: 0xc3bca6, wall: 0xd4d6c9, sky: 0x8ab6d6, haze: 0xdde8e2, sun: 0xffebbb, ambient: 0.88 },
}
const blues = 0x1d9ed1,
  reds = 0xea4d36
const surfaceInk = { concrete: 0xffffff, metal: 0x9daeb8, wood: 0xcb9968, gravel: 0xab9e8a }

export function painted(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}

// Purposefully simple measuring grid. Secondary materials keep a distinct
// pattern and value, even when desaturated, to preview their sound footprint.
function greybox(kind: Surface) {
  return painted(160, 160, c => {
    c.fillStyle = '#f7f7f7'
    c.fillRect(0, 0, 160, 160)
    if (kind === 'concrete') {
      c.fillStyle = '#eeeeee'
      c.fillRect(0, 0, 80, 80)
      c.fillRect(80, 80, 80, 80)
      c.strokeStyle = '#cfcfcf'
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) {
          c.strokeRect(80 * i, 80 * j, 80, 80)
          c.fillStyle = '#c1c1c1'
          c.fillRect(i * 80 + 38, j * 80 + 40, 5, 1)
          c.fillRect(i * 80 + 40, j * 80 + 38, 1, 5)
        }
    }
    if (kind === 'metal') {
      c.fillStyle = '#dfdfdf'
      c.fillRect(0, 0, 160, 160)
      for (let i = 0; i < 16; i++)
        for (let j = 0; j < 16; j++) {
          c.save()
          c.translate(i * 10 + 5, j * 10 + 5)
          c.rotate((i + j) % 2 ? 0.7 : -0.7)
          c.fillStyle = '#989898'
          c.fillRect(-1, -3, 3, 7)
          c.fillStyle = '#ffffff'
          c.fillRect(-1, -4, 2, 7)
          c.restore()
        }
      c.strokeStyle = '#888'
      c.lineWidth = 2
      c.strokeRect(0, 0, 160, 160)
    }
    if (kind === 'wood') {
      for (let i = 0; i < 8; i++) {
        c.fillStyle = i % 2 ? '#ededed' : '#ddd'
        c.fillRect(0, i * 20, 160, 19)
        c.fillStyle = '#9d9d9d'
        c.fillRect(0, i * 20 + 19, 160, 1)
        c.fillRect((i % 2) * 80, i * 20, 1, 19)
      }
    }
    let seed = 393
    const random = () => {
      seed = (seed * 48271) % 2147483647
      return seed / 2147483647
    }
    for (let i = 0; i < 6200; i++) {
      const grit = kind === 'gravel'
      c.fillStyle = grit ? (random() < 0.5 ? '#00000043' : '#ffffff63') : '#00000009'
      c.fillRect(
        random() * 160,
        random() * 160,
        grit ? random() * 3.4 : kind === 'wood' ? random() * 12 : 1.4,
        grit ? random() * 3 : 1,
      )
    }
  })
}
function signTexture(label: string) {
  return painted(384, 192, c => {
    const [id, area] = label.split('|')
    c.font = '900 138px Arial'
    c.fillStyle = 'white'
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.fillText(id, 192, 80, 356)
    c.font = 'bold 38px Arial'
    c.fillText(area.toUpperCase(), 192, 158, 348)
  })
}
const halfPI = Math.PI / 2
export function environment(scene: T.Scene, plan: Plan, flashes: T.Vector4[]) {
  const { halfX: X, halfZ: Z, height: H } = plan
  const indoor = indoors(plan)
  const mood = moods[plan.light],
    accent = new T.Color(plan.accent)
  const world = new T.Group()
  world.name = plan.name
  scene.add(world)
  scene.background = new T.Color(mood.sky)
  scene.fog = new T.FogExp2(mood.haze, indoor ? 0.024 : 0.013)
  const batches = new Map<T.Material, T.BufferGeometry[]>()
  const wallMat = new T.MeshBasicMaterial({ map: greybox('concrete'), vertexColors: true })
  const floorMats: Record<Surface, T.MeshBasicMaterial> = {
    concrete: wallMat,
    metal: new T.MeshBasicMaterial({ map: greybox('metal'), vertexColors: true }),
    wood: new T.MeshBasicMaterial({ map: greybox('wood'), vertexColors: true }),
    gravel: new T.MeshBasicMaterial({ map: greybox('gravel'), vertexColors: true }),
  }
  const flat = new T.MeshBasicMaterial({ vertexColors: true })
  // The greybox uses baked colour. Add brief, warm direct illumination at
  // the existing vertices without re-baking the level or changing draw calls.
  for (const mat of Object.values(floorMats)) {
    mat.onBeforeCompile = shader => {
      shader.uniforms.bursts = { value: flashes }
      shader.vertexShader =
        'uniform vec4 bursts[4];\n' +
        shader.vertexShader.replace(
          '#include <color_vertex>',
          `
        #include <color_vertex>
        for(int i=0;i<4;i++){
          if(bursts[i].w<=0.)continue;
          vec3 toLight=bursts[i].xyz-position;
          float d2=dot(toLight,toLight);
          float facing=clamp(dot(normal,toLight)*3.,0.,1.);
          float falloff=1.-smoothstep(0.,i==3?5.:26.,d2);
          vColor.rgb+=vec3(1.,.385,.092)*bursts[i].w*facing*falloff/(.78+d2);
        }`,
        )
    }
  }
  const lettering = new Map<string, T.Material>()
  const getLabel = (id: string) => {
    if (!lettering.has(id))
      lettering.set(
        id,
        new T.MeshBasicMaterial({ map: signTexture(id), vertexColors: true, alphaTest: 0.47 }),
      )
    return lettering.get(id)!
  }
  const add = (m: T.Material, g: T.BufferGeometry) => {
    if (!batches.has(m)) batches.set(m, [])
    batches.get(m)!.push(g.index ? g.toNonIndexed() : g)
  }
  const temp = new T.Color()
  function solid(g: T.BufferGeometry, color: T.ColorRepresentation, m: T.Material = flat) {
    const colors = new Float32Array(g.attributes.position.count * 3)
    temp.set(color)
    for (let i = 0; i < colors.length; i += 3) temp.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    add(m, g)
  }
  function line(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: T.ColorRepresentation,
  ) {
    solid(new T.BoxGeometry(w, h, d).translate(x, y, z), color)
  }
  function label(
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    yaw: number,
    color: T.ColorRepresentation = 0xffffff,
  ) {
    solid(new T.PlaneGeometry(w, h).rotateY(yaw).translate(x, y, z), color, getLabel(text))
  }

  // Bake contact shadows and light pools into vertex colours. Surface patches
  // are split at their real boundaries, so metal never sounds like concrete.
  const near = (x: number, z: number, b: Block) => {
    const a = Math.max(0, Math.abs(x - b.x) - b.w / 2),
      c = Math.max(0, Math.abs(z - b.z) - b.d / 2)
    return a * a + c * c
  }
  const sun = new T.Color(mood.sun),
    shade = new T.Color(0xc6d8ff)
  function bake(g: T.BufferGeometry, m: T.Material, tint: T.ColorRepresentation, b?: Block) {
    const pos = g.attributes.position,
      n = g.attributes.normal,
      uv = g.attributes.uv
    const base = new T.Color(tint),
      colors = new Float32Array(pos.count * 3)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i)
      const nx = n.getX(i),
        ny = n.getY(i),
        nz = n.getZ(i)
      uv.setXY(i, (Math.abs(nx) > 0.5 ? z : x) * 0.5, (Math.abs(ny) > 0.5 ? z : y) * 0.5)
      let light = mood.ambient
      const floor = ny > 0.65
      const lit = clamp(nx * 0.55 + ny * 0.61 + nz * 0.4, 0, 1)
      if (indoor) {
        const intensity = Math.pow(Math.cos(((x - 3.5) * Math.PI) / 7) * Math.cos((z * Math.PI) / 8), 2)
        light += 0.65 * intensity + 0.23 * lit
      } else light += 0.65 * lit
      if (floor) {
        let ao = 4,
          shaded = false
        for (const o of plan.blocks) {
          if (o === b || o.top <= y + 0.12 || o.kind === 'ramp') continue
          if (o.bottom <= y + 0.1) ao = Math.min(ao, near(x, z, o))
          if (!indoor && !shaded && o.kind !== 'edge') {
            const h = (o.top - y) * 0.69
            shaded = near(x + h * 0.6, z + h * 0.41, o) < 0.04
          }
          if (o.bottom > y + 0.8 && near(x, z, o) < 0.09) light *= 0.69
        }
        light *= (0.39 + 0.61 * clamp(Math.sqrt(ao) * 0.97, 0, 1)) * (shaded ? 0.59 : 1)
      } else {
        light *= ny < 0 ? 0.51 : 0.64 + 0.36 * clamp(y, 0, 1)
        if (b?.kind === 'edge') light *= 0.72
        if (b?.kind === 'cover') light *= 0.75
      }
      temp
        .copy(shade)
        .lerp(sun, indoor ? 0.43 : lit)
        .multiply(base)
        .multiplyScalar(light)
      temp.toArray(colors, i * 3)
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    add(m, g)
  }
  const patchEdges = (axis: 'x' | 'z', bound: number) => {
    const cuts = new Set([-bound, bound])
    for (const floor of plan.floors) {
      for (const sign of [-1, 1])
        cuts.add(clamp(floor[axis] + (sign * (axis === 'x' ? floor.w : floor.d)) / 2, -bound, bound))
    }
    return [...cuts].sort((a, b) => a - b)
  }
  const xs = patchEdges('x', X),
    zs = patchEdges('z', Z)
  for (let i = 1; i < xs.length; i++)
    for (let j = 1; j < zs.length; j++) {
      const w = xs[i] - xs[i - 1],
        d = zs[j] - zs[j - 1],
        x = xs[i] - w / 2,
        z = zs[j] - d / 2
      const type = materialAt(plan, { x, z, y: 0 })
      const g = new T.PlaneGeometry(w, d, Math.ceil(w * 2.5), Math.ceil(d * 2.5))
        .rotateX(-halfPI)
        .translate(x, 0, z)
      bake(g, floorMats[type], type === 'concrete' ? mood.floor : surfaceInk[type])
    }
  if (indoor) {
    bake(
      new T.PlaneGeometry(X * 2, Z * 2, X * 3, Z * 3).rotateX(halfPI).translate(0, H, 0),
      wallMat,
      0x838b90,
    )
    for (let x = 3.5; x < X; x += 7)
      for (const sign of [-1, 1])
        for (let z = -Math.floor((Z - 2) / 8) * 8; z < Z - 1; z += 8) {
          line(x * sign, H - 0.096, z, 0.8, 0.17, 2.5, 0x27323a)
          for (const t of [-1, 1]) line(x * sign + t * 0.163, H - 0.187, z, 0.266, 0.035, 2.33, 0xf5fffc)
        }
  } else {
    const skyTex = painted(4, 256, c => {
      const grad = c.createLinearGradient(0, 0, 0, 256)
      grad.addColorStop(0, '#112c4c')
      grad.addColorStop(0.38, '#' + mood.sky.toString(16))
      grad.addColorStop(0.5, '#' + mood.haze.toString(16))
      grad.addColorStop(1, '#' + mood.haze.toString(16))
      c.fillStyle = grad
      c.fillRect(0, 0, 4, 256)
    })
    world.add(
      new T.Mesh(
        new T.SphereGeometry(85, 32, 20),
        new T.MeshBasicMaterial({ map: skyTex, side: T.BackSide, fog: false }),
      ),
    )
    // Distant massing breaks up the horizon while the play area stays bare.
    for (const side of [-1, 1])
      for (let i = -5; i <= 5; i++) {
        const h = H + (Math.sin(i * 14 + side * 5) + 1) * 3
        line(i * 7, h / 2, (Z + 10 + Math.abs(i)) * side, 5, h, 6, mood.sky)
        line((X + 12) * side, h * 0.63, i * 8, 5, h * 1.26, 5, mood.sky)
      }
  }
  for (const b of plan.blocks) {
    const { x, z, w, d, top, bottom } = b,
      h = top - bottom
    const y = (top + bottom) / 2
    const g = new T.BoxGeometry(
      w,
      h,
      d,
      Math.ceil(w * 1.25),
      Math.ceil(h * 1.4),
      Math.ceil(d * 1.25),
    ).translate(x, y, z)
    if (b.up) {
      const pos = g.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const topY = topAt(b, { x: pos.getX(i), z: pos.getZ(i) })
        pos.setY(i, (pos.getY(i) * topY) / top)
      }
      g.computeVertexNormals()
    }
    const surface = b.surface
    bake(
      g,
      floorMats[surface],
      b.kind === 'cover' ? 0x939ba0 : surface === 'concrete' ? mood.wall : surfaceInk[surface],
      b,
    )
    const stripe = Math.abs(x) > X * 0.56 ? (x < 0 ? blues : reds) : accent
    if (b.kind === 'wall' || b.kind === 'edge') {
      const stripeY = Math.min(1.41, h * 0.56)
      line(x, stripeY, z, w + 0.014, 0.32, d + 0.014, stripe)
      line(x, stripeY - 0.249, z, w + 0.017, 0.06, d + 0.017, stripe)
      line(x, 0.136, z, w + 0.024, 0.272, d + 0.024, 0x414748)
      if (b.kind === 'wall' && h >= 3.35 && Math.max(w, d) > 3.8) {
        const letter = zoneAt(plan, { x, z, y: 0 })
        const y = Math.min(2.69, h - 0.77)
        for (const s of [-1, 1]) {
          // Only the route-facing surface carries the area identifier.
          if (d > 3.8 && (x === 0 || x * s < 0))
            label(letter, x + s * (w / 2 + 0.016), y, z, 2.75, 1.42, s * halfPI)
          if (w > 3.8 && (z === 0 || z * s < 0))
            label(letter, x, y, z + s * (d / 2 + 0.016), 2.75, 1.42, s < 0 ? Math.PI : 0)
        }
      }
    } else if (b.kind === 'cover') {
      line(x, top - 0.11, z, w + 0.012, 0.08, d + 0.012, h > 1.7 ? 0x3c454a : 0xe7ece6)
    } else if (b.kind === 'deck') {
      line(x, top - 0.099, z, w + 0.008, 0.13, d + 0.008, accent)
    } else if (b.up) {
      const isX = b.up === 'E' || b.up === 'W',
        side = b.up === 'E' || b.up === 'S' ? 1 : -1
      const slope = Math.atan2(h, isX ? w : d)
      for (const edge of [-1, 1]) {
        const tape = new T.PlaneGeometry(0.13, Math.hypot(h, isX ? w : d)).rotateX(-halfPI - side * slope)
        if (isX) tape.rotateY(halfPI)
        solid(
          tape.translate(
            x + (isX ? 0 : edge * (w / 2 - 0.19)),
            y + 0.018,
            z + (isX ? edge * (d / 2 - 0.19) : 0),
          ),
          0xffba54,
        )
      }
    }
  }
  for (const s of [-1, 1]) {
    const base = plan.flags[s < 0 ? 'blue' : 'red']
    const c = s < 0 ? blues : reds
    label(
      s < 0 ? 'A|Blue base' : 'B|Red base',
      s * (X - 0.025),
      Math.min(H - 1.33, 3.2),
      base.z,
      4.7,
      2.76,
      -s * halfPI,
      c,
    )
    label(
      zoneAt(plan, { x: 0, z: s * Z, y: 0 }),
      0,
      Math.min(H - 1.24, 3.2),
      s * (Z - 0.025),
      4.7,
      2.37,
      s < 0 ? 0 : Math.PI,
    )
    for (const a of [-1, 1]) {
      line(base.x + 1.36 * a, 0.006, base.z, 0.093, 0.012, 3.2, c)
      line(base.x, 0.006, base.z + 1.55 * a, 2.7, 0.012, 0.092, c)
    }
  }
  for (const [mat, geos] of batches) {
    const merged = new T.Mesh(mergeGeometries(geos), mat)
    world.add(merged)
    for (const g of geos) g.dispose()
  }
  return () => {
    world.traverse(obj => {
      if (obj instanceof T.Mesh) {
        obj.geometry.dispose()
        obj.material.map?.dispose()
        obj.material.dispose()
      }
    })
    scene.remove(world)
  }
}
