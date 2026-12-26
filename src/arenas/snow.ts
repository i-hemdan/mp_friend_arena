import * as T from 'three'
import type { XYZ } from './stage.ts'
import relay from '../maps/relay.ts'

// Use the same centre lines for the plough cut, tread decals and thrown
// snow. Both halves of the pass are built from the same three roads.
const roads: XYZ[][] = [
  [
    [42.92, 0, 1.88],
    [36.18, 0, 2.748],
    [31.147, 0, 3.425],
  ],
  [
    [25.79, 0, 2.835],
    [22.36, 0, 5.009],
    [17.633, 0, 5.666],
    [12.39, 0, 6.821],
    [11.234, 0, 9.65],
    [8.825, 0, 11.653],
    [6.874, 0, 17.535],
    [4.929, 0, 22.539],
    [0.936, 0, 25.008],
  ],
  [
    [3.564, 0, -25.451],
    [6.321, 0, -20.388],
    [9.111, 0, -15.426],
    [12.326, 0, -11.23],
    [18.512, 0, -10.541],
    [22.358, 0, -12.811],
    [23.124, 0, -20.127],
  ],
]
export const tracks = roads.map(points => new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))))

let roadMask: T.Texture | undefined
function ploughed() {
  if (roadMask) return roadMask
  const size = 1024
  const surface = document.createElement('canvas')
  surface.width = surface.height = size
  const c = surface.getContext('2d')!
  c.fillStyle = '#fff'
  c.fillRect(0, 0, size, size)
  c.translate(size / 2, size / 2)
  c.scale(size / (relay.halfX * 2), size / (relay.halfZ * 2))
  c.lineCap = c.lineJoin = 'round'
  for (let k = 0; k < 2; k++) {
    // The turn-out in front of the mess is shovelled by hand. It joins
    // the truck road at the garage but has no wheel grooves of its own.
    c.beginPath()
    c.moveTo(42, 2)
    c.lineTo(40, -5)
    c.lineTo(40, -20.9)
    c.lineTo(33, -20.9)
    c.lineTo(33, -10.6)
    c.moveTo(31, 3.5)
    c.lineTo(28.3, 4.49)
    c.lineTo(25.6, 4.19)
    for (const curve of tracks) {
      const [start, ...rest] = curve.getSpacedPoints(50)
      c.moveTo(start.x, start.z)
      for (const p of rest) c.lineTo(p.x, p.z)
    }
    // The intermediate tones become broken edges in the fragment shader.
    for (const [width, tone] of [
      [5.5, 209],
      [4.83, 156],
      [4.34, 102],
      [3.94, 54],
      [3.47, 12],
    ]) {
      c.lineWidth = width
      c.strokeStyle = 'rgb(' + tone + ',' + tone + ',' + tone + ')'
      c.stroke()
    }
    c.scale(-1, -1)
  }
  roadMask = new T.CanvasTexture(surface)
  roadMask.flipY = false
  return roadMask
}

export function snowCover(shader: T.WebGLProgramParametersWithUniforms, finish: string) {
  shader.uniforms.packedSnow = { value: ploughed() }
  shader.uniforms.powder = { value: finish === 'snow' ? 1 : 0 }
  shader.uniforms.stone = { value: finish === 'granite' ? 1 : 0 }
  shader.fragmentShader =
    'uniform sampler2D packedSnow; uniform float powder, stone;\n' + shader.fragmentShader
  return `
    // Cover ledges according to slope and exposure. Snow takes colour from
    // skylight and the baked contact shadows, independent of the rock below.
    if(vFace.y>.19 || powder>.5){
      float mass=smoothstep(.64,.91,vFace.y+.52*(wash-.51)+stone*.19);
      float fresh=powder;
      float bank=0.;
      if(vSite.y<.003 && vFace.y>.99) {
        float mask=texture2D(packedSnow,vSite.xz/vec2(${2 * relay.halfX}.,${2 * relay.halfZ}.)+.5).r;
        float ruts=texture2D(grainMap,vSite.xz*vec2(.015,.076)).r;
        float slush=mask+.63*(wash-.52)+.24*(ruts-.5)+.13*(fine-.5);
        float timber=step(8.25,abs(vSite.x))*step(abs(vSite.x),36.75)*step(abs(abs(vSite.z)-22.5),4.5)*step(0.,vSite.x*vSite.z);
        fresh=.09+.91*smoothstep(.12,.65,slush-.58*timber);
        bank=smoothstep(.1,.6,mask)*(1.-smoothstep(.65,.98,mask));
        diffuseColor.rgb=diffuseColor.rgb*vec3(.7,.78,.85)+vec3(.034,.044,.055)*ruts;
      } else if(powder<.5 && vSite.y>.046){
        // The fort and the steel inclines stay worn clear down the middle.
        float lane=min(abs(vSite.x),abs(vSite.z));
        float ramp=step(9.7,max(abs(vSite.x),abs(vSite.z)))*step(lane,3.75);
        float deck=step(abs(vSite.y-3.8),.065)*step(max(abs(vSite.x),abs(vSite.z)),9.8);
        float path=ramp*smoothstep(1.7,3.55,lane)+deck*.44;
        float coverage=mix(.51,path-.12,clamp(deck+ramp,0.,1.));
        fresh=mass*smoothstep(.24,.54,wash+coverage-.31);
      } else if(powder>.5) {
        bank=1.-smoothstep(.05,.29,vSite.y);
      }
      float contact=clamp(dot(vColor.rgb,vec3(.48,.47,.44)),.16,1.);
      vec3 light=mix(vec3(.33,.5,.77),vec3(.93,.96,1.),sunlit);
      vec3 white=light*(.65+.31*wash+.113*n+.14*(fine-.5))*contact;
      white*=1.-bank*(.14+.36*(1.-n))*vec3(.95,1.,1.04);
      diffuseColor.rgb=mix(diffuseColor.rgb,white,clamp(fresh,0.,1.));
    }
  `
}

// Catch fresh snow on the exposed edges of each branch. The original
// cutout still supplies the silhouette and casts the tree shadow.
export function frostedBranches(shader: T.WebGLProgramParametersWithUniforms) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <map_fragment>',
    `
    #include <map_fragment>
    float openSky=1.-texture2D(map,vMapUv+vec2(.001,.008)).a;
    float needled=dot(diffuseColor.rgb,vec3(.26,.67,.07));
    float cover=smoothstep(.044,.225,needled+.164*openSky+.025*vMapUv.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.58,.73,.89)*(.56+needled),cover*.91);
  `,
  )
}

// Billboards are seeded in world space. A low sheet scuds along the
// ground while small crystals break free above the crest of each bank.
export function spindrift(mat: T.MeshBasicMaterial, clock: T.Uniform<number>, noise: T.Texture) {
  mat.transparent = true
  mat.depthWrite = false
  mat.customProgramCacheKey = () => 'drift'
  mat.onBeforeCompile = shader => {
    shader.uniforms.now = clock
    shader.uniforms.grainMap = { value: noise }
    shader.vertexShader =
      'uniform float now; varying vec4 vSnow;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float seed=dot(position,vec3(.517,1.42,.363));
      float flake=step(.24,fract(seed*13.));
      float age=fract(now*(.24+.18*fract(seed*5.24))+seed);
      float gust=.5+.5*sin(now*1.19+position.z*.235);
      vec3 wind=vec3(10.*(age-.46),sin(3.14159*age)*(.13+flake*1.29)*gust,.6*sin(age*4.+seed));
      vec2 size=mix(vec2(5.4,1.13),vec2(.059,.031),flake);
      transformed+=wind+vec3((uv-.5)*size,0.)*mat3(viewMatrix);
      vSnow=vec4(uv-.5,age,seed);
      vColor.rgb*=.73+.3*gust;
    `,
      )
    shader.fragmentShader =
      'varying vec4 vSnow; uniform sampler2D grainMap;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float flake=step(.24,fract(vSnow.w*13.));
      float t=vSnow.z;
      vec2 q=vSnow.xy;
      float lace=texture2D(grainMap,q*vec2(.071,.048)+vec2(vSnow.w-t*.063,vSnow.w)).r;
      float falloff=1.-smoothstep(.06,.5,length(q)+.22*(lace-.5));
      diffuseColor.a*=falloff*sin(3.14159*t)*mix(.23,.89,flake)*smoothstep(1.4,4.,1./gl_FragCoord.w);
    `,
      )
  }
}
