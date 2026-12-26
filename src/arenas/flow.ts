import * as T from 'three'
import { channelWidth, eastSill, flowSpeed, gateTimes, releasePeriod } from '../cycles.ts'
import type { Stage } from './stage.ts'
import { sequence } from './weathering.ts'

// Flood only the lower trench. The gate front, breaking foam and footfall
// test follow the same delayed curve from the east inlet to the west drain.
export function flood(s: Stage) {
  const flow = new T.PlaneGeometry(eastSill * 2, channelWidth * 2, 116, 26)
  s.mesh(flow.rotateX(-Math.PI / 2).translate(0, 0.064, 0), 0xffffff, 'torrent')
  const rand = sequence(2917)
  // Camera-facing flecks at the teeth of the gate, the two barriers and
  // above the far plunge pool. No opaque fog in the playable sightlines.
  for (const [x, y, z, width, n] of [
    [22.97, 0.093, 0, 4.54, 66],
    [-22.56, 0.092, 0, 4.31, 26],
    [7.953, 0.06, 1.566, 3.221, 18],
    [-6.105, 0.06, -1.633, 3.266, 18],
    [43.61, 5.478, -8, 5.67, 45],
    [43.61, 5.478, 16, 5.482, 46],
  ]) {
    for (let j = 0; j < n; j++) {
      const startX = x - rand() * 0.62,
        startZ = z + (rand() - 0.5) * width
      const g = new T.PlaneGeometry(1, 1),
        p = g.attributes.position
      for (let i = 0; i < 4; i++) p.setXYZ(i, startX, y, startZ)
      s.mesh(g, 0xc8e7ef, 'spray')
    }
  }
}

// The wireframe and collision stay fixed behind the pair of sliding leaves.
const timing = `
  uniform float now;
  float lift(float offset){
    vec4 ends=vec4(${gateTimes.join(',')});
    float t=mod(now-offset,${releasePeriod}.0);
    return smoothstep(ends.x,ends.y,t)*(1.-smoothstep(ends.z,ends.w,t));
  }
  float delayAt(float x){ return max(0.,(${eastSill}-x)/${flowSpeed}.0); }
`

export function waterProgram(mat: T.MeshBasicMaterial, time: T.Uniform<number>, noise: T.Texture) {
  const type = mat.name
  mat.customProgramCacheKey = () => type
  if (type === 'torrent' || type === 'spray') {
    mat.transparent = true
    mat.depthWrite = false
  }
  mat.onBeforeCompile = shader => {
    shader.uniforms.now = time
    shader.uniforms.grainMap = { value: noise }
    function animate(body: string, vary = '', fragment = '') {
      shader.vertexShader =
        timing +
        vary +
        '\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + body)
      if (fragment)
        shader.fragmentShader =
          'uniform sampler2D grainMap;\n' +
          vary +
          timing +
          shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + fragment)
    }
    if (type === 'gate')
      animate(
        `
      float rise=lift(delayAt(position.x));
      transformed.y+=rise*(position.y>10.?2.46:1.62);
      vSteel=position.zy;
    `,
        'varying vec2 vSteel;',
        `
      float patina=texture2D(grainMap,vSteel*.08).r;
      float stain=texture2D(grainMap,vSteel*vec2(.117,.015)).r;
      diffuseColor.rgb*=.48+.46*patina+.38*stain;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.172,.078,.043),smoothstep(.76,.989,patina*stain)*.83);
    `,
      )
    if (type === 'warning')
      animate(`
      float phase=mod(now,${releasePeriod}.0);
      float warning=step(.96,phase)*(1.-step(5.5,phase))*smoothstep(-.25,.15,sin(phase*9.75));
      vColor.rgb*=.045+warning*2.9+lift(delayAt(position.x))*.71;
    `)
    if (type === 'torrent')
      animate(
        `
      float f=lift(delayAt(position.x));
      float wave=sin(position.x*3.2+now*7.1+position.z*.87)+.56*sin(position.x*6.3+now*9.1-position.z*3.7);
      float roll=pow(max(0.,1.-abs(f-.25)*2.),2.);
      float source=smoothstep(20.,23.4,position.x);
      transformed.y=-.012+f*(.102+.016*wave+.31*source*source)+.103*roll;
      vRun=vec4(transformed,f);
    `,
        'varying vec4 vRun;',
        `
      vec2 p=vRun.xz;
      float f=vRun.w;
      if(f<.012)discard;
      float bank=texture2D(grainMap,p*.027).r;
      float edge=abs(p.y)+.48*(bank-.5)+.79*smoothstep(20.,23.4,abs(p.x));
      float width=${channelWidth}-.63*(1.-f);
      float shore=1.-smoothstep(width-.72,width,edge);
      if(shore<.012)discard;
      vec2 q=p+vec2(now*3.83,0.);
      q.y+=.094*sin(p.x*1.37+now*2.72+p.y)+.13*sin(p.x*.78+p.y*2.43+now*1.77);
      float wave=texture2D(grainMap,q*vec2(.016,.082)).r;
      float tumbling=texture2D(grainMap,q*vec2(.044,.12)+vec2(-now*.074,wave*.017)).r;
      float crest=texture2D(grainMap,q*.28+wave*.015).r;
      float froth=.54*wave+.34*tumbling+.12*crest;
      float lip=1.-smoothstep(.056,.32,abs(.26-f));
      float jet=smoothstep(19.,23.,p.x);
      vec2 delta=vec2(abs(p.x)-7.05,p.y*sign(p.x));
      float curl=1.-smoothstep(.11,.94,abs(length(vec2(delta.x*.89,delta.y*1.57))-1.1));
      float churn=max(max(lip,jet),max(.84*curl,.56*(1.-shore)));
      float foam=smoothstep(.61,.902,froth+.378*churn);
      float covered=1.-.56*(1.-smoothstep(2.91,3.87,abs(p.x)));
      vec3 N=normalize(vec3(.28*(wave-.5),1.,.32*(tumbling-.5)));
      vec3 E=normalize(cameraPosition-vRun.xyz);
      float grazing=pow(1.-clamp(dot(E,N),0.,1.),2.);
      float gleam=pow(max(.0,dot(reflect(-E,N),normalize(vec3(.63,1.,-.52)))),35.);
      vec3 water=mix(vec3(.025,.109,.136),vec3(.237,.431,.477),froth*froth);
      water+=vec3(.36,.435,.472)*grazing+gleam*.32;
      diffuseColor.rgb=mix(water,vec3(.804,.932,.955),foam)*covered;
      diffuseColor.a*=shore*smoothstep(.012,.235,f)*(.55+.24*grazing+.19*foam);
    `,
      )
    if (type === 'spray')
      animate(
        `
      float seed=dot(position,vec3(8.12,.78,4.723));
      float age=fract(now*(1.32+.48*cos(seed))+seed);
      float f=lift(delayAt(position.x));
      float dam=step(36.,position.x);
      float speed=(1.04+.545*sin(seed))*mix(.7,1.78,dam);
      float w=(.162+.644*age)*speed;
      transformed+=vec3(-age*1.74,4.*age*(1.-age),.51*age*sin(seed))*speed*f;
      transformed+=vec3((uv-.5)*w,0.)*mat3(viewMatrix);
      vMist=vec4(uv-.5,age,f);
    `,
        'varying vec4 vMist;',
        `
      float n=texture2D(grainMap,vMist.xy*.081+vMist.z*.073).r;
      diffuseColor.a*=vMist.w*(.57-.46*vMist.z)*(1.-smoothstep(.023,.476,length(vMist.xy)+.31*(n-.5)));
    `,
      )
  }
}
