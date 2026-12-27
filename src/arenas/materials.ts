import * as T from 'three'
import surfaces from './art/surfaces.webp'
import details from './art/details.webp'
import relay from './art/relay.webp'
import spillway from './art/spillway.webp'
import switchyard from './art/switchyard.webp'
import pine from './art/pine.webp'
import rush from './art/rush.webp'
import brush from './art/brush.webp'
import rubble from './art/rubble.webp'

import bank from './art/bank.webp'
import works from './art/works.webp'
import field from './art/field.webp'
import service from './art/service.webp'
import ornament from './art/ornament.webp'
import transit from './art/transit.webp'
import hotel from './art/hotel.webp'
import court from './art/canyon.webp'
import storm from './art/squall.webp'
import type { Sunlight } from './sunlight.ts'
import { spindrift } from './snow.ts'
import { waterProgram } from './flow.ts'
import { makeWear, weathering, movement, noise } from './weathering.ts'

const sheets = [
  [surfaces, ['concrete', 'paint', 'wood', 'gravel', 'metal', 'tile']],
  [details, ['crate', 'chest', 'controls', 'siding', 'vent', 'grate']],
  [bank, ['lockers', 'marble', 'ledgers', 'brass', 'blued', 'grille']],
  [works, ['floodwall', 'patina', 'glass', 'brick', 'shutter', 'plate']],
  [field, ['bags', 'granite', 'canvas', 'duff', 'clapboard', 'zinc']],
  [service, ['breaker', 'dial', 'radio', 'ends', 'forms', 'amber']],
  [ornament, ['sandstone', 'solar', 'wing', 'carpet', 'inlay', 'mosaic']],
  [transit, ['ceramic', 'cabinGlass', 'lines', 'travel', 'seaPlate', 'cargo']],
  [hotel, ['resort', 'peacock', 'lake', 'fanlight', 'keys', 'plaster']],
] as const
type Tile = (typeof sheets)[number][1][number]
const cutout = { pine, rush, brush, rubble }
export type Finish =
  | Tile
  | 'lamp'
  | 'hazard'
  | keyof typeof cutout
  | 'glow'
  | 'wire'
  | 'frond'
  | 'dirt'
  | 'shade'
  | 'leak'
  | 'tread'
  | 'scuff'
  | 'windscreen'
  | 'trainWindow'
  | 'plates'
  | 'rotor'
  | 'fall'
  | 'ripples'
  | 'sock'
  | 'beacon'
  | 'plume'
  | 'exhaust'
  | 'trace'
  | 'train'
  | 'supply'
  | 'crossing'
  | 'gate'
  | 'warning'
  | 'torrent'
  | 'spray'
  | 'snow'
  | 'drift'
const terrain = { relay, spillway, switchyard, court, storm }

function canvas(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const sheet = document.createElement('canvas')
  sheet.width = width
  sheet.height = height
  draw(sheet.getContext('2d')!)
  const t = new T.CanvasTexture(sheet)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}

// Split the sheets once so mipmaps and anisotropic filtering never bleed
// neighbouring tiles into a distant surface. The canvases survive map changes.
const maps = new Map<Finish, T.CanvasTexture>()
function loadSheet([url, keys]: (typeof sheets)[number]) {
  if (maps.has(keys[0])) return
  const cells = keys.map(key => {
    const t = canvas(512, 512, c => {
      c.fillStyle = '#bbb'
      c.fillRect(0, 0, 512, 512)
    })
    if (
      ![
        'grate',
        'metal',
        'tile',
        'plate',
        'glass',
        'brick',
        'amber',
        'ends',
        'lockers',
        'grille',
        'ledgers',
        'granite',
        'ceramic',
        'inlay',
        'mosaic',
        'seaPlate',
      ].includes(key)
    )
      t.wrapS = t.wrapT = T.MirroredRepeatWrapping
    maps.set(key, t)
    return t
  })
  new T.ImageLoader().load(url, img => {
    cells.forEach((t, i) => {
      const inset = url === surfaces ? 1 : url === ornament ? 5 : 2
      const split = url === ornament ? 488 : 512
      // The brass drawers occupy four whole columns on the bank sheet.
      const start = keys[i] === 'marble' ? 606 : (i % 3) * 512
      const end = keys[i] === 'lockers' ? 604 : ((i % 3) + 1) * 512
      t.image
        .getContext('2d')!
        .drawImage(
          img,
          start + inset,
          Math.floor(i / 3) * split + inset,
          end - start - 2 * inset,
          (i < 3 ? split : img.height - split) - 2 * inset,
          0,
          0,
          512,
          512,
        )
      t.needsUpdate = true
    })
  })
}

export function warmSurfaces(id: string) {
  for (const sheet of sheets) {
    const url = sheet[0]
    if (url === ornament && id !== 'grand' && id !== 'court') continue
    if (url === hotel && id !== 'grand') continue
    if (url === transit && id !== 'metro' && id !== 'storm' && id !== 'grand') continue
    if (url === bank && id !== 'vault' && id !== 'grand') continue
    if (url === field && id !== 'relay' && id !== 'switchyard') continue
    if (url === works && id === 'vault') continue
    loadSheet(sheet)
  }
}
function patterns() {
  if (maps.has('glow')) return
  maps.set(
    'windscreen',
    canvas(256, 256, c => {
      const g = c.createLinearGradient(0, 0, 0, 256)
      g.addColorStop(0, '#151928')
      g.addColorStop(0.44, '#393b55')
      g.addColorStop(0.76, '#755961')
      g.addColorStop(0.82, '#352b38')
      g.addColorStop(1, '#1b202b')
      c.fillStyle = g
      c.fillRect(0, 0, 256, 256)
      c.transform(1, 0, -0.56, 1, 86, 0)
      c.fillStyle = '#ffdec527'
      for (const [x, w] of [
        [11, 7],
        [25, 25],
        [107, 4],
        [164, 27],
        [198, 6],
      ])
        c.fillRect(x, 0, w, 256)
    }),
  )
  for (const mark of ['shade', 'dirt', 'leak', 'tread', 'scuff', 'wire'] as const) {
    maps.set(
      mark,
      canvas(256, 256, c => makeWear(c, mark)),
    )
  }
  maps.set(
    'hazard',
    canvas(256, 128, c => {
      c.fillStyle = '#20212a'
      c.fillRect(0, 0, 256, 128)
      c.fillStyle = '#ffb62f'
      c.transform(1, 0, -0.72, 1, 0, 0)
      for (let i = 0; i < 4; i++) c.fillRect(i * 128, 0, 64, 128)
    }),
  )
  maps.set(
    'glow',
    canvas(128, 128, c => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      g.addColorStop(0, '#ffffff85')
      g.addColorStop(0.42, '#ffffff20')
      g.addColorStop(1, '#ffffff00')
      c.fillStyle = g
      c.fillRect(0, 0, 128, 128)
    }),
  )
}
export function material(
  finish: Finish,
  flashes: T.Vector4[],
  id: string,
  clock: T.Uniform<number>,
  daylight?: Sunlight,
) {
  patterns()
  const sheet = sheets.find(([, tiles]) => tiles.some(key => key === finish))
  if (sheet) loadSheet(sheet)
  if (finish === 'plates' && !maps.has('plates')) {
    // One atlas for the engraved tags. Each locker gets its own number
    // and all the faces share a single material.
    maps.set(
      'plates',
      canvas(2048, 512, c => {
        c.fillStyle = '#c79b56'
        c.fillRect(0, 0, 2048, 512)
        c.font = 'bold 14px Arial'
        c.textAlign = 'center'
        c.fillStyle = '#302219'
        for (let i = 0; i < 1024; i++) {
          const x = (i % 32) * 64,
            y = Math.floor(i / 32) * 16
          c.fillText(String(i + 1).padStart(4, '0'), x + 32, y + 13)
          for (const a of [5, 59]) c.fillRect(x + a - 1, y + 7, 2, 2)
        }
      }),
    )
  }
  if (finish in cutout) {
    const map = new T.TextureLoader().load(
      cutout[finish as keyof typeof cutout],
      finish === 'pine' ? daylight?.refresh : undefined,
    )
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = finish === 'rubble' ? 4 : 1
    const mat = new T.MeshBasicMaterial({
      map,
      vertexColors: true,
      alphaTest: finish === 'rush' ? 0.38 : 0.5,
      side: T.DoubleSide,
    })
    if (finish === 'pine') mat.name = finish
    if (finish === 'rush' || finish === 'brush' || finish === 'pine')
      movement(mat, finish, clock, id === 'relay' && finish === 'pine')
    return mat
  }
  const mat = new T.MeshBasicMaterial({
    map: maps.get(finish === 'trainWindow' ? 'windscreen' : finish) ?? null,
    vertexColors: true,
  })
  mat.name = finish
  if (finish === 'trainWindow') {
    mat.transparent = true
    mat.depthWrite = false
    mat.opacity = 0.23
    return mat
  }
  if (finish === 'drift') {
    spindrift(mat, clock, noise)
    return mat
  }
  if (['gate', 'warning', 'torrent', 'spray'].includes(finish)) {
    waterProgram(mat, clock, noise)
    return mat
  }
  if (
    [
      'fall',
      'ripples',
      'rotor',
      'sock',
      'beacon',
      'plume',
      'exhaust',
      'trace',
      'train',
      'crossing',
      'supply',
    ].includes(finish)
  ) {
    movement(mat, finish, clock)
    return mat
  }
  if (finish === 'glow') {
    mat.transparent = true
    mat.depthWrite = false
    mat.blending = T.AdditiveBlending
    return mat
  }
  if (['dirt', 'shade', 'tread', 'leak', 'scuff'].includes(finish)) {
    mat.transparent = true
    mat.depthWrite = false
    mat.polygonOffset = true
    mat.polygonOffsetFactor = -1
    mat.polygonOffsetUnits = -1
    return mat
  }
  if (finish === 'wire') {
    mat.alphaTest = 0.25
    mat.side = T.DoubleSide
  }
  if (!['lamp', 'amber', 'glass', 'forms', 'windscreen', 'cabinGlass', 'fanlight'].includes(finish)) {
    mat.customProgramCacheKey = () =>
      id +
      (daylight ? '-sun' : '-baked') +
      (finish === 'wing' ? '-cloth' : finish === 'frond' ? '-frond' : '')
    mat.onBeforeCompile = shader => {
      weathering(shader, finish, id, clock, daylight)
      if (finish === 'frond') {
        shader.vertexShader =
          'uniform float siteTime;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
          #include <begin_vertex>
          float gust=sin(1.72*siteTime-position.x*.71+position.z*.42);
          float flutter=sin(4.1*siteTime+position.x*3.1+position.y*2.12);
          transformed+=uv.x*vec3(.069*gust,.066*gust+.027*flutter,.038*gust);
        `,
          )
      }
      if (finish === 'wing') {
        shader.vertexShader =
          'uniform float siteTime;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
          #include <begin_vertex>
          float wave = sin(2.35*siteTime + position.x*1.7 + position.z*.54) + .42*sin(3.72*siteTime+position.z*2.94);
          float pinned = sin(uv.y*3.14159) * sin(uv.x*3.14159);
          float pennant = step(13., max(abs(position.x),abs(position.z)));
          transformed.y += wave * .064 * pinned;
          transformed.xz += (1.-uv.y)*pennant*wave*vec2(.055,.071);
        `,
          )
      }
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
  return mat
}

export function stencil(text: string) {
  const map = canvas(512, 128, c => {
    c.fillStyle = '#fff'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '900 110px Arial'
    c.fillText(text, 256, 68, 500)
  })
  return new T.MeshBasicMaterial({ map, vertexColors: true, alphaTest: 0.46 })
}

// Keep the horizon centred on the viewer. Fold at the panorama's edges
// and fade the top into a solid zenith to avoid a pinch over the player.
export function sky(id: string) {
  const yard = id === 'switchyard'
  const tex = new T.TextureLoader().load(terrain[id as keyof typeof terrain])
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = T.MirroredRepeatWrapping
  const sphere = new T.SphereGeometry(id === 'court' || id === 'storm' ? 143 : 90, 64, 36)
  const { uv } = sphere.attributes
  for (let i = 0; i < uv.count; i++) {
    const altitude = (uv.getY(i) - 0.5) * Math.PI
    const u = uv.getX(i)
    if (id === 'storm') uv.setXY(i, u * 2 - 0.07, altitude / 1.04 + 0.048)
    else if (id === 'court') uv.setXY(i, u * 2 + 0.12, altitude / 1.37 + 0.069)
    else
      uv.setXY(
        i,
        yard ? u * 2 - 0.173 : u * 2 + 0.16,
        altitude / (yard ? 1.12 : 1.01) + (yard ? 0.031 : 0.105),
      )
  }
  const mat = new T.MeshBasicMaterial({ map: tex, side: T.BackSide, fog: false, depthWrite: false })
  if (yard) mat.defines = { HARBOUR: 1 }
  const zenith = new T.Color(
    id === 'storm' ? 0x11243d : yard ? 0x513650 : id === 'relay' || id === 'court' ? 0x1142aa : 0x75889e,
  )
  mat.onBeforeCompile = shader => {
    shader.uniforms.zenith = { value: zenith }
    shader.fragmentShader =
      'uniform vec3 zenith;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      #ifdef HARBOUR
        // Sample adjacent cloud colour at the reflected sun on the return arc.
        float sun=length((vMapUv-vec2(.553,.258))*vec2(3.,1.));
        diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(map,vMapUv+vec2(.068,0.)).rgb,1.-smoothstep(.066,.116,sun));
        diffuseColor.rgb=mix(vec3(.175,.062,.063),diffuseColor.rgb,smoothstep(-.015,.084,vMapUv.y));
      #endif
      ${id === 'storm' ? 'diffuseColor.rgb=mix(vec3(.014,.035,.066),diffuseColor.rgb,smoothstep(-.012,.044,vMapUv.y));' : ''}
      ${id === 'court' ? 'diffuseColor.rgb=mix(vec3(.48,.268,.154),diffuseColor.rgb,smoothstep(-.15,.045,vMapUv.y));' : ''}
      diffuseColor.rgb=mix(diffuseColor.rgb,zenith,smoothstep(.84,1.,vMapUv.y));`,
      )
  }
  const dome = new T.Mesh(sphere, mat)
  dome.renderOrder = 1
  dome.frustumCulled = false
  dome.onBeforeRender = (_renderer, _scene, camera) => {
    dome.matrixWorld.copyPosition(camera.matrixWorld)
  }
  return dome
}
