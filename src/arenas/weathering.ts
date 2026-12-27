import * as T from 'three'
import { gateLift, trainX, trainLength, crossing, railZ, railHeight } from '../cycles.ts'
import { snowCover, frostedBranches } from './snow.ts'
import { direction, type Sunlight } from './sunlight.ts'
import storm from '../maps/storm.ts'

// Both falling drops and the rings they leave on the deck follow the
// real roof spans. Generate the test once, including the short west eave.
export const underRoof = (position: string) =>
  storm.blocks
    .filter(b => b.bottom > 0 && (b.model === 'hangar' || b.kind === 'deck'))
    .map(b => {
      const centre = [b.x, b.z].map(v => v.toFixed(3)).join(',')
      const half = [b.w, b.d].map(v => (v * 0.5).toFixed(3)).join(',')
      return `(${position}.y < ${b.top.toFixed(3)} && all(lessThan(abs(${position}.xz - vec2(${centre})), vec2(${half}))))`
    })
    .join(' || ')

// Local seed per object. Moving a set of cables won't reshuffle all the
// plants, tire marks or loose paperwork in the rest of the level.
export function sequence(seed: number) {
  let n = Math.round(seed * 8159) >>> 0
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0
    return n / 0x100000000
  }
}

export function makeWear(c: CanvasRenderingContext2D, mark: string) {
  const rand = sequence(421)
  c.fillStyle = c.strokeStyle = '#fff'
  if (mark === 'wire') {
    // Interlocking strands of a chain link fence. Repeat in both axes.
    c.lineWidth = 4.7
    for (let i = -8; i <= 8; i++) {
      for (const dy of [-256, 256]) {
        c.beginPath()
        c.moveTo(0, i * 32)
        c.lineTo(256, i * 32 + dy)
        c.stroke()
      }
    }
    return
  }
  if (mark === 'shade') {
    const g = c.createRadialGradient(128, 128, 2, 128, 128, 128)
    g.addColorStop(0, '#ffffffc0')
    g.addColorStop(0.44, '#ffffff85')
    g.addColorStop(0.78, '#ffffff22')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
    return
  }
  if (mark === 'leak') {
    for (let i = 0; i < 120; i++) {
      const x = rand() * 236 + 10,
        y = (0.12 + rand() ** 2 * 0.86) * 250
      const g = c.createLinearGradient(x, 0, x, y)
      g.addColorStop(0, '#ffffff9e')
      g.addColorStop(0.16, '#ffffff55')
      g.addColorStop(1, '#ffffff00')
      c.globalAlpha = 0.1 + rand() * 0.4
      c.fillStyle = g
      c.fillRect(x, 0, rand() ** 2 * 17 + 1, y)
    }
    return
  }
  if (mark === 'tread') {
    for (let i = 0; i < 20; i++) {
      for (const k of [-1, 1]) {
        c.globalAlpha = 0.2 + rand() * 0.32
        c.beginPath()
        c.lineWidth = 6 + rand() * 3
        c.moveTo(128 + k * 8, i * 12 + 9)
        c.lineTo(128 + k * (84 + rand() * 16), i * 12 + 19)
        c.stroke()
      }
    }
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 3000; i++) {
      c.globalAlpha = rand()
      c.fillRect(rand() * 256, rand() * 256, rand() * 7, rand() * 7)
    }
    return
  }
  const streak = mark === 'scuff'
  for (let i = 0; i < (streak ? 56 : 2200); i++) {
    const angle = rand() * Math.PI * 2
    const r = rand() * 118,
      size = rand() ** 4 * (streak ? 55 : 12) + 1
    const x = 128 + Math.cos(angle) * r
    const y = 128 + Math.sin(angle) * r
    c.globalAlpha = (0.06 + rand() * 0.48) * (1 - r / 125)
    c.beginPath()
    c.ellipse(
      x,
      y,
      size,
      streak ? 0.4 + rand() ** 3 * 4 : size * (0.4 + rand() * 0.6),
      streak ? (rand() - 0.5) * 0.11 : angle,
      0,
      Math.PI * 2,
    )
    c.fill()
  }
}

// A small, filtered noise map provides one consistent scale of weathering
// across adjoining mesh faces. It is independent of the base UV tiling.
function grain() {
  const rand = sequence(101)
  const pixels = Uint8Array.from({ length: 128 * 128 }, () => rand() * 256)
  const noise = new T.DataTexture(pixels, 128, 128, T.RedFormat)
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.minFilter = T.LinearMipmapLinearFilter
  noise.magFilter = T.LinearFilter
  noise.generateMipmaps = true
  noise.needsUpdate = true
  return noise
}
export const noise = grain()

// A shallow, front-facing decal behind the broken lock. Shade the actual
// wall and curved collar so no part of the stain can float across the gap.
const lockScorch = `
    vec3 lockOffset=vSite-vec3(-2.14,1.48,-16.59);
    float depthMask=1.-smoothstep(.16,.29,abs(lockOffset.z));
    if(depthMask>0. && dot(lockOffset.xy,lockOffset.xy)<2.56) {
      vec2 q=lockOffset.xy;
      q.x+=.24*max(0.,q.y);
      float r=length(q);
      float plume=texture2D(grainMap,q*.043).r;
      float grit=texture2D(grainMap,q*.187).r;
      float dust=texture2D(grainMap,q*.81).r;
      // Soot fans out from the torn socket in broken radial streaks.
      float streak=texture2D(grainMap,q*(.092/max(.09,r)+.012)).r;
      float edge=r+.33*(plume-.5)+.17*(grit-.5)+.33*(streak-.5)+.085*(dust-.5);
      float charred=1.-smoothstep(.23,.92,edge);
      float ash=1.-smoothstep(.47,1.18,edge);
      float facing=smoothstep(-.15,.83,vFace.z);
      float soot=depthMask*facing*(.71*charred+.27*ash)*(.88+.21*dust);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.079,.055,.049),soot);
    }
`

export function weathering(
  shader: T.WebGLProgramParametersWithUniforms,
  finish: string,
  id: string,
  time: T.Uniform<number>,
  daylight?: Sunlight,
) {
  if (id === 'switchyard')
    shader.uniforms.trainFront = {
      get value() {
        return trainX(time.value)
      },
    }
  const shade = daylight?.shader(shader, id === 'spillway' || id === 'storm') ?? ''
  const snow = id === 'relay' ? snowCover(shader, finish) : ''
  const polished = ['brass', 'blued', 'marble', 'tile', 'ceramic', 'mosaic', 'inlay', 'seaPlate'].includes(
    finish,
  )
  const metal = ['paint', 'metal', 'siding', 'zinc', 'shutter', 'plate', 'patina'].includes(finish)
  const wet =
    (id === 'spillway' && ['metal', 'concrete', 'gravel', 'plate'].includes(finish)) ||
    (id === 'storm' && ['seaPlate', 'plate', 'metal'].includes(finish))
  shader.uniforms.grainMap = { value: noise }
  shader.uniforms.siteTime = time
  shader.uniforms.sheen = { value: polished ? 0.24 : metal ? 0.1 : 0 }
  shader.uniforms.damp = { value: wet ? 1 : 0 }
  shader.uniforms.lights = {
    value: new T.Vector3(
      ...(id === 'vault'
        ? [6, 5.7, 4.25]
        : id === 'turbine'
          ? [7, 8, 7.66]
          : id === 'metro'
            ? [7, 6, 6.6]
            : id === 'grand'
              ? [8, 8, 5.84]
              : [1, 1, 0]),
    ),
  }
  shader.uniforms.sunDir = { value: direction(id) }
  const varyings = 'varying vec3 vSite; varying vec3 vFace;\n'
  shader.vertexShader =
    varyings +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    vSite=position;
    vFace=normal;
  `,
    )
  shader.fragmentShader =
    varyings +
    `
    uniform sampler2D grainMap;
    ${id === 'switchyard' ? 'uniform float trainFront;' : ''}
    uniform float sheen;
    uniform float damp;
    uniform float siteTime;
    uniform vec3 sunDir;
    uniform vec3 lights;
  ` +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    float sunlit=1.;
    ${shade}
    ${
      id === 'switchyard'
        ? `
    // Project the moving consist along the same low sun as the gantry.
    float trackDistance=vSite.z-(${railZ});
    float alongRail=trainFront-vSite.x+.48*trackDistance;
    float trainShade=smoothstep(-1.,.6,alongRail)*(1.-smoothstep(${trainLength - 0.4},${trainLength + 0.6},alongRail));
    float roof=${railHeight}+(alongRail<12.?4.48:3.91);
    trainShade*=step(0.,trackDistance)*(1.-smoothstep(roof-.29,roof+.41,vSite.y+.43*trackDistance));
    diffuseColor.rgb*=1.-trainShade*sunlit*vec3(.42,.35,.25);
    `
        : ''
    }
    vec2 p=vSite.xz+vSite.y*vec2(.68,-.83);
    float n=texture2D(grainMap,p*.025).r;
    float fine=texture2D(grainMap,p*.29).r;
    float wash=.65*texture2D(grainMap,p*.0058).r+.25*n+.1*fine;
    float dusty=(1.-smoothstep(0.,.54+.38*wash,vSite.y))*(.57+.43*n);
    diffuseColor.rgb*=mix(vec3(.67,.71,.73),vec3(1.0),smoothstep(.06,.75,wash));
    diffuseColor.rgb*=1.+.21*(fine-.5)-.36*dusty;
    ${snow}
    // The emergency lights at the back of the vault spill through its breach.
    if(lights.z==4.25 && vSite.z< -12. && abs(vSite.x)<5.7) {
      float pulse=smoothstep(.09,.93,sin(siteTime*2.237));
      vec3 delta=(vSite-vec3(0.,3.4,-20.4))*vec3(.9,.75,.54);
      diffuseColor.rgb+=vec3(.26,.012,.003)*pulse*pow(1.-smoothstep(0.,5.2,length(delta)),2.);
    }
    if(sheen>0. || damp>0.) {
      vec3 N=normalize(vFace);
      vec3 E=normalize(cameraPosition-vSite);
      float grazing=pow(1.-max(0.,min(1.,dot(N,E))),3.);
      float glint=sunlit*pow(max(dot(reflect(-E,N),sunDir),0.),22.);
      vec3 ambient=vec3(.094,.122,.14)*(1.+grazing*3.) + vec3(.63,.52,.41)*glint;
      diffuseColor.rgb+=ambient*sheen*(.7+.5*fine);
      if(damp>.5 && N.y>.999 && vSite.y<.13) {
        // Runoff collects along the low side of the grates. Smooth the
        // transition into damp gravel and darken it beneath the bridge.
        float gutter=1.-smoothstep(.07,.71,abs(abs(p.y)-.78));
        float pond=(1.-smoothstep(.03,.13,vSite.y))*(1.-smoothstep(.29,.407,wash-.104*gutter));
        vec2 wave=vec2(.0028,-.0076)*siteTime;
        float eddy=texture2D(grainMap,p*.077+wave).r+.52*texture2D(grainMap,p*.213-wave).r;
        float sparkle=pow(clamp(eddy-.42,0.,1.),4.)*.29;
        ${
          id === 'storm'
            ? `
        bool dry = ${underRoof('vSite')};
        float covered = dry ? .31 : 1.;
        if(dry) pond*=.18;
        `
            : `
        float covered=1.-.69*(1.-smoothstep(1.71,2.47,abs(p.x)))*(1.-smoothstep(8.64,9.37,abs(p.y)));
        `
        }
        vec3 sky=vec3(.168,.214,.241)*(.38+.65*sunlit)*covered;
        diffuseColor.rgb*=1.-.45*pond;
        diffuseColor.rgb+=pond*(sky*(.51+1.68*grazing+sparkle)+ambient*.16);
        ${
          id === 'storm'
            ? `
        // Small expanding rain rings on the exposed deck.
        if (!dry) {
          vec2 cell=p*1.67;
          float seed=texture2D(grainMap,floor(cell)*.183).r;
          float age=fract(1.38*siteTime+seed*31.);
          float r=length(fract(cell)-.5+vec2(.18*seed,.13-seed*.26));
          float drop=1.-smoothstep(.012,.048,abs(r-age*.26));
          float near=1.-smoothstep(5.,17.,distance(cameraPosition,vSite));
          diffuseColor.rgb+=vec3(.061,.115,.157)*drop*(1.-age)*near*(.24+pond);
        }`
            : ''
        }
      }
      // Gloss on the terrazzo and steel floors picks up broad, broken
      // reflections from the rows of lamps overhead.
      if(lights.z>0. && N.y>.995 && sheen>0. && vSite.y<.14){
        vec2 source=vSite.xz-E.xz*(lights.z-vSite.y)/max(E.y,.04);
        vec2 cell=floor(source/lights.xy+.5);
        vec2 center=cell*lights.xy;
        if(lights.z<5. && abs(cell.y)==1.) center.y=cell.y*4.395;
        vec2 delta=(source-center+vec2(n-.5,fine-.5)*.54)*vec2(.71,1.56);
        float hotspot=1.-smoothstep(0.,2.25,length(delta));
        float visible=step(max(abs(cell.x),abs(cell.y)),2.5);
        float reflection=(.38+.62*fine)*hotspot*visible;
        vec3 lampTint=lights.z<5.?vec3(.87,1.,.78):lights.z<6.?vec3(1.,.65,.22):vec3(.79,.9,1.);
        diffuseColor.rgb+=lampTint*reflection*sheen*(.76+.73*hotspot);
      }
    }
    ${id === 'vault' ? lockScorch : ''}
  `,
    )
}

// Small movements stay anchored to the model. They follow match time,
// including a pause, without attaching a separate update loop to each prop.
export function movement(mat: T.MeshBasicMaterial, finish: string, time: T.Uniform<number>, frosted = false) {
  mat.customProgramCacheKey = () => (frosted ? 'snowyPine' : finish)
  const smoke = finish === 'plume' || finish === 'exhaust'
  if (smoke) {
    mat.transparent = true
    mat.depthWrite = false
  }
  if (finish === 'trace') {
    mat.transparent = true
    mat.depthWrite = false
    mat.blending = T.AdditiveBlending
  }
  if (finish === 'fall' || finish === 'ripples') {
    mat.transparent = true
    mat.depthWrite = false
    mat.side = T.DoubleSide
  }
  if (finish === 'rotor' || finish === 'sock') mat.side = T.DoubleSide
  mat.onBeforeCompile = shader => {
    shader.uniforms.now = time
    if (frosted) frostedBranches(shader)
    const vertex = (body: string, extra = '') => {
      shader.vertexShader =
        'uniform float now;\n' +
        extra +
        '\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + body)
    }
    if (finish === 'supply') {
      shader.uniforms.grainMap = { value: noise }
      // The supply boat lies to a mooring in the swell. Rock every part
      // about the same waterline so the deck cargo stays fixed to the hull.
      vertex(
        `
        vec3 pivot = position.z>0. ? vec3(22.,-5.7,34.5) : vec3(8.,-5.7,-68.);
        vec3 q = position - pivot;
          vHull = q;
        float roll=.048*sin(.95*now+.4);
        float pitch=.027*sin(1.21*now);
        q.xy=mat2(cos(pitch),sin(pitch),-sin(pitch),cos(pitch))*q.xy;
        q.yz=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*q.yz;
        transformed=q+pivot+vec3(0.,.39*sin(1.48*now),0.);
        `,
        'varying vec3 vHull;',
      )
      // Keep salt streaks in hull space as the boat rolls in the swell.
      shader.fragmentShader =
        'varying vec3 vHull; uniform sampler2D grainMap;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec2 hullUv=vHull.xz+vec2(.36,-.65)*vHull.y;
        float grit=texture2D(grainMap,hullUv*.226).r;
        float salt=texture2D(grainMap,hullUv*.049).r;
        diffuseColor.rgb*=vec3(.81,.83,.84)+grit*.22+salt*.11;
        diffuseColor.rgb*=.83+.17*smoothstep(.59,2.76,vHull.y);
      `,
        )
    } else if (finish === 'train') {
      shader.uniforms.front = {
        get value() {
          return trainX(time.value)
        },
      }
      shader.uniforms.grainMap = { value: noise }
      vertex(
        'transformed.x+=front; vBody=position.xy+vec2(.31,-.5)*position.z;',
        'uniform float front; varying vec2 vBody;',
      )
      shader.fragmentShader =
        'varying vec2 vBody; uniform sampler2D grainMap;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        float grit=texture2D(grainMap,vBody*.074).r;
        float rain=texture2D(grainMap,vBody*vec2(.23,.024)).r;
        diffuseColor.rgb*=.65+.37*grit+.31*rain;
      `,
        )
    } else if (finish === 'crossing') {
      shader.uniforms.crossing = {
        get value() {
          return crossing(time.value) ? 1 : 0
        },
      }
      vertex(
        `
        float light=step(0.,sin(now*6.28)*sign(abs(position.x)-12.));
        vColor.rgb*=.045+crossing*light*1.8;
      `,
        'uniform float crossing;',
      )
    } else if (finish === 'rotor') {
      vertex(
        `
        float a=hub.w*now;
        vec3 spoke=position-hub.xyz;
        transformed=hub.xyz+spoke*cos(a)+cross(axis,spoke)*sin(a)+axis*dot(axis,spoke)*(1.-cos(a));
      `,
        'attribute vec4 hub; attribute vec3 axis;\n',
      )
    } else if (finish === 'trace') {
      vertex('vScope=uv-.5;', 'varying vec2 vScope;\n')
      shader.fragmentShader =
        'varying vec2 vScope; uniform float now;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        // A slow phase drift and a brighter leading edge leave a persistent
        // phosphor trace. Filter the line when the bench is seen at a distance.
        float phase=vScope.x*16.58+.41+now*1.16;
        float distanceY=vScope.y-.323*sin(phase)-.045*sin(phase*2.+.72);
        float span=max(.012,fwidth(distanceY)*.50);
        float trail=fract(now*.71-vScope.x);
        float ink=1.-smoothstep(.006,.018+span,abs(distanceY));
        diffuseColor.a*=ink*(.74+.41*exp(-trail*6.))*.044/(.032+span);
      `,
        )
    } else if (smoke) {
      const diesel = finish === 'exhaust'
      if (diesel)
        shader.uniforms.front = {
          get value() {
            return trainX(time.value)
          },
        }
      shader.uniforms.grainMap = { value: noise }
      vertex(
        `
        float seed=dot(position,vec3(.273,.199,.087));
        float age=fract(now*${diesel ? '.536' : '.216'}+drift.x+seed);
        float gust=sin(4.8*age-now*1.8+seed);
        float span=drift.y*(.47+2.84*age);
        vec3 wind=vec3(3.3*age*age+.21*age*gust,3.08*age-.6*age*age,.35*age*gust);
        ${diesel ? `transformed.x+=front;wind.x=-13.47*age+wind.x*.41;wind.y*=1.26;span*=1.38;` : ''}
        transformed+=drift.y*wind;
        transformed+=(vec3((uv-.5)*span,0.)*mat3(viewMatrix));
        vSmoke=vec4(uv-.5,age,drift.x+seed);
      `,
        (diesel ? 'uniform float front;' : '') + 'attribute vec2 drift; varying vec4 vSmoke;\n',
      )
      shader.fragmentShader =
        'varying vec4 vSmoke; uniform sampler2D grainMap;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        float t=vSmoke.z;
        vec2 q=vSmoke.xy;
        float weather=texture2D(grainMap,q*.054+vSmoke.w+vec2(.038,-.02)*t).r;
        float edge=texture2D(grainMap,q*.164+vSmoke.w).r;
        float puff=1.-smoothstep(.031,.44,length(q)+.213*(weather-.5)+.084*(edge-.5));
        diffuseColor.a*=puff*.235*smoothstep(.0,.107,t)*pow(1.-t,1.55);
      `,
        )
    } else if (finish === 'fall') {
      shader.uniforms.grainMap = { value: noise }
      shader.uniforms.release = {
        get value() {
          return gateLift(time.value)
        },
      }
      vertex(
        `
        vChannel=uv;
        vDischarge=1.;
        if(position.x>41.) {
          vDischarge=smoothstep(.0,.28,release)-.28*(1.-release);
          transformed.x+=(1.-release)*(1.-uv.y)*2.86;
          transformed.y+=release*1.87*uv.y;
        }`,
        'uniform float release; varying float vDischarge; varying vec2 vChannel;\n',
      )
      shader.fragmentShader =
        'varying float vDischarge; varying vec2 vChannel; uniform float now; uniform sampler2D grainMap;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec2 q=vChannel;
        // The water accelerates away from the lip of the spill gate.
        float travel=1.-sqrt(1.1-q.y)+now*.46;
        float wide=texture2D(grainMap,vec2(q.x*.116,travel*.123)).r;
        float lace=texture2D(grainMap,vec2(q.x*.343,travel*.04+wide*.009)).r;
        float spray=texture2D(grainMap,vec2(q.x*.661,travel*.26)).r;
        float white=smoothstep(.13,.94,.54*wide+.38*lace+.21*spray);
        float rim=smoothstep(.01,.084,min(q.x,1.-q.x)+.037*(spray-.5));
        diffuseColor.rgb*=.49+.55*white;
        diffuseColor.a*=(.69+.31*white)*rim*max(0.,vDischarge);
      `,
        )
    } else if (finish === 'ripples') {
      shader.uniforms.grainMap = { value: noise }
      vertex('vPool=uv*2.-1.; vWater=position.xz;', 'varying vec2 vPool, vWater;\n')
      shader.fragmentShader =
        'varying vec2 vPool, vWater; uniform float now; uniform sampler2D grainMap;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        float edge=texture2D(grainMap,vWater*.031).r;
        float foam=texture2D(grainMap,vWater*.239+vec2(.018,-.033)*now).r;
        float dist=length(vPool);
        // The outline of the wet patch stays fixed. Wave crests travel
        // out from the point where the stream hits the concrete.
        float crest=sin(dist*34.-now*9.+foam*2.);
        float rim=smoothstep(.71,1.,crest)*(.24+.76*foam);
        float spray=(1.-smoothstep(.04,.31,dist))*(.61+.49*foam);
        float shore=1.-smoothstep(.44,.96,dist+.31*(edge-.5));
        diffuseColor.rgb*=.135+.113*edge+.227*rim+spray;
        diffuseColor.a*=shore*(.47+.39*rim+.32*spray);
      `,
        )
    } else if (finish === 'beacon') {
      vertex('vPulse=.28+.87*smoothstep(.63,.97,sin(now*2.237+position.x*.257));', 'varying float vPulse;\n')
      shader.fragmentShader =
        'varying float vPulse;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\ndiffuseColor.rgb*=vPulse;',
        )
    } else if (finish === 'sock') {
      vertex(`
        float gust=uv.x*uv.x;
        transformed.z+=gust*(.236*sin(now*2.11+uv.x*4.)+.058*cos(now*5.-uv.x*9.));
        transformed.y+=gust*(.152*sin(now*2.48-uv.x*5.)+.041*cos(now*6.-uv.x*11.));
      `)
    } else {
      vertex(`
        float breeze=sin(now*1.494+position.x*.469+position.z*.344);
        transformed.x+=uv.y*uv.y*(.024*breeze+.014*sin(now*3.11+position.x*.817));
        transformed.z+=uv.y*.023*breeze;
      `)
    }
  }
}
