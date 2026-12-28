import * as T from 'three'
import { noise, sequence, underRoof } from './weathering.ts'
import { Stage, half, sides, type XYZ } from './stage.ts'
import { steel, dark, gold } from './structure.ts'

// The rain follows a common wind vector with variation in drop speed.
// Clip under the hangar or bridge, including when viewed from outside.
function rain(s: Stage) {
  const rand = sequence(797)
  const g = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(1, 1)
  g.setIndex(quad.index)
  g.setAttribute('position', quad.attributes.position)
  const offsets = []
  for (let i = 0; i < 7850; i++) offsets.push(rand(), rand(), rand(), rand())
  g.setAttribute('drift', new T.InstancedBufferAttribute(new Float32Array(offsets), 4))
  g.instanceCount = offsets.length / 4
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { clock: s.clock },
    vertexShader: `
      attribute vec4 drift;
      uniform float clock;
      varying float fade;
      void main() {
        float age = fract(drift.y + clock*(.88 + .36*drift.w));
        vec3 center = vec3(drift.x*81. - 43. + age*6., (1.-age)*15., drift.z*94. - 47.5 + age*1.56);
        bool covered = ${underRoof('center')};
        float dist = distance(cameraPosition,center);
        fade = (covered ? 0. : 1.) * smoothstep(.84,3.,dist) * (1.-smoothstep(14.,32.,dist)) * (.15 + drift.w*.34);
        vec3 dir = vec3(-.4,1.,-.104)*(.24+drift.w*.43);
        vec4 point = viewMatrix * vec4(center+dir*position.y,1.);
        point.x+=position.x*min(.046,.008+dist*.0019);
        gl_Position = projectionMatrix * point;
      }`,
    fragmentShader: `
      varying float fade;
      void main(){
        gl_FragColor=vec4(.42,.64,.86,fade);
        #include <colorspace_fragment>
      }`,
  })
  const drops = new T.Mesh(g, mat)
  drops.frustumCulled = false
  drops.renderOrder = 4
  s.root.add(drops)
}

function ocean(s: Stage) {
  const g = new T.PlaneGeometry(252, 252, 110, 110).rotateX(-half).translate(0, -5.7, 0)
  const mat = new T.ShaderMaterial({
    uniforms: { clock: s.clock, grain: { value: noise }, launch: s.wake },
    vertexShader: `
      uniform float clock;
      varying vec3 sea;
      void main(){
        sea=position;
        sea.y+=.41*sin(position.x*.59+position.z*.31-clock*1.66)+.2*cos(position.z*.73-clock*.97);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(sea,1.);
      }`,
    fragmentShader: `
      varying vec3 sea;
      uniform sampler2D grain;
      uniform vec4 launch;
      uniform float clock;
      // Break up the reflected windows into short, wind-blown streaks.
      float lamps(vec2 site, vec2 ray, float d, float chop) {
        vec2 offset=site-cameraPosition.xz;
        float along=dot(offset,ray);
        float crossSea=abs(dot(offset,vec2(-ray.y,ray.x))+chop*5.);
        float range=d/max(1.,along);
        float peak=clamp((cameraPosition.y+5.7)/(cameraPosition.y+18.),.18,.62);
        float fade=1.-smoothstep(.08,.54,abs(range-peak));
        return (1.-smoothstep(2.,10.,crossSea))*fade;
      }
      void main(){
        vec2 p=sea.xz;
        float n=texture2D(grain,p*.017+clock*vec2(.014,.004)).r;
        float waves=texture2D(grain,p*vec2(.081,.176)+vec2(n*.028,-clock*.035)).r;
        float rim=pow(smoothstep(.45,.98,waves*.7+n*.3),3.);
        vec3 water=mix(vec3(.006,.017,.036),vec3(.043,.113,.183),waves);
        water+=vec3(.16,.37,.51)*rim;
        water+=vec3(.028,.01,.009)*smoothstep(.57,.88,n);
        float crest=smoothstep(.37,.67,sea.y+5.7+waves*.34-.12);
        water+=vec3(.106,.24,.32)*crest*smoothstep(.38,.86,waves);
        // Churn around the boarding cutter, then dissipate in its wake.
        vec2 boat=p-vec2(22.,34.5);
        float wake=1.-smoothstep(.3,2.6,abs(length(boat/vec2(3.5,1.)) - 1.84 - n*.57));
        float drift=1.-smoothstep(0.,4.,abs(boat.y)-max(0.,boat.x-6.)*.13);
        float wash=smoothstep(3.,9.,boat.x)*(1.-smoothstep(10.,32.,boat.x))*drift;
        float spray=texture2D(grain,boat*vec2(.061,.137)-vec2(.1*clock,0.)).r;
        water+=vec3(.45,.82,.97)*(wake+wash*.67)*smoothstep(.31,.8,spray);
        // Foam from the moving launch belongs to the displaced water.
        // Use its local heading so the bow wave turns into the berth.
        if(launch.w>0.){
          vec2 f=vec2(sin(launch.z),cos(launch.z));
          vec2 delta=p-launch.xy;
          vec2 local=vec2(dot(delta,vec2(f.y,-f.x)),dot(delta,f));
          float stern=max(0.,local.y-3.);
          float edge=abs(length(local/vec2(1.78,4.84))-.95-n*.34);
          float foam=1.-smoothstep(.0,.59,edge);
          float channel=abs(local.x)-1.02-stern*.163;
          float trail=smoothstep(2.3,5.5,local.y)*(1.-smoothstep(5.,21.,local.y));
          float ripple=texture2D(grain,local*vec2(.18,.083)+vec2(.08*waves,-clock*.35)).r;
          foam+=trail*(1.-smoothstep(.1,1.28+stern*.12,abs(channel)))*launch.w;
          water+=vec3(.58,.87,.92)*foam*smoothstep(.21,.76,ripple)*launch.w;
        }
        vec2 v=p-cameraPosition.xz;
        float d=max(length(v),.001);
        vec2 ray=v/d;
        float gleam=lamps(vec2(8.,-68.),ray,d,n-.5)+lamps(vec2(-42.,-55.),ray,d,n-.5)
          +lamps(vec2(63.,-47.),ray,d,n-.5)+lamps(vec2(28.,67.),ray,d,n-.5)
          +lamps(vec2(-66.,-9.),ray,d,n-.5);
        water+=vec3(.52,.265,.071)*gleam*pow(smoothstep(.48,.88,waves),3.);
        gl_FragColor=vec4(mix(water,vec3(.014,.035,.066),smoothstep(29.,113.,length(p))),1.);
        #include <colorspace_fragment>
      }`,
  })
  s.root.add(new T.Mesh(g, mat))
}

function crane(s: Stage, x: number, z: number, yaw: number, reach: number) {
  s.at([x, 0, z], yaw, () => {
    const paint = 0xff9f17
    s.rod([0, -7, 0], [0, 7.4, 0], 1.41, dark, 'metal', 12, 1.25)
    s.rod([0, 4.8, 0], [0, 7.32, 0], 1.43, paint, 'paint', 16)
    s.rod([0, 7.32, 0], [0, 7.73, 0], 1.56, steel, 'metal', 16)
    s.box(0, 8.34, -0.1, 4.6, 1.22, 6.52, paint)
    s.box(0, 8.63, -3.4, 4.79, 2.48, 2.48, dark, 'zinc')
    s.box(1.49, 10.03, 0.88, 1.87, 2.38, 3.26, paint)
    s.box(1.49, 10.47, 1.16, 1.99, 1.03, 2.846, 0xffc176, 'amber')
    s.box(1.49, 11.234, 0.88, 2.17, 0.186, 3.51, navy)
    for (const k of sides) {
      const x = 1.028 * k
      s.beam([x, 8.7, -2.32], [x, 15.87, -0.66], 0.37, paint)
      s.beam([x, 8.76, 1.22], [x, 15.87, -0.66], 0.27, paint)
      s.rod([x, 15.84, -0.66], [x, 9.51, -4.16], 0.064, steel)
      s.rod([x, 15.84, -0.66], [x, 13.38, reach], 0.041, steel)
      for (const y of [0, 1.21]) s.beam([x, 8.79 + y, 2], [x, 13.78 + y, reach], 0.188, paint)
      for (let i = 0; i < 14; i++) {
        const p = (j: number): XYZ => [x, 8.79 + (4.99 * j) / 14 + (j % 2) * 1.21, 2 + (j * (reach - 2)) / 14]
        s.beam(p(i), p(i + 1), 0.14, paint)
        if (k > 0) s.box(0, p(i)[1], p(i)[2], 2.1, 0.129, 0.16, paint)
      }
      s.rod([k * 0.24, 14, reach], [k * 0.24, 6.1, reach], 0.046, dark)
    }
    s.box(0, 15.76, -0.66, 2.69, 0.39, 0.58, paint)
    s.box(0, 14.39, reach, 2.56, 1.83, 1.39, paint)
    s.box(0, 14.39, reach + 0.722, 2.29, 0.541, 0.092, 0xffffff, 'hazard')
    s.box(0, 15.48, reach, 0.27, 0.34, 0.27, 0xff441b, 'beacon')
    s.box(0, 5.99, reach, 0.89, 0.79, 0.544, paint)
    s.ring(0, 5.33, reach, 0.339, 0.108, dark)
    s.box(0, 7.66, 2.87, 2.8, 0.42, 0.72, 0xffdfb4, 'lamp')
  })
}
const navy = 0x173448
function supplyBoat(s: Stage) {
  const white = 0xe6eadb,
    rust = 0xba4530
  s.mechanism('supply', () =>
    s.at([8, -5.7, -68], -0.24, () => {
      // Narrow waterline, raised forecastle, rubber rail and flared bow.
      s.cut(0, -0.126, 0, 26.5, 3.62, 7.24, 2.86, navy)
      s.cut(0, 1.44, 0, 28.56, 1.99, 7.86, 3.017, rust)
      s.cut(0, 2.37, 0, 28.8, 0.507, 8.04, 3.17, dark)
      s.cut(0, 2.636, 0, 28.36, 0.257, 7.842, 3.075, white)
      s.cut(-8.95, 3.155, 0, 11.4, 1.44, 7.83, 3.32, rust)
      s.cut(-8.96, 3.913, 0, 11.46, 0.194, 7.9, 3.36, white)
      s.cut(-6.16, 4.394, 0, 7.9, 3.44, 6.273, 0.793, white)
      s.cut(-6.23, 6.041, 0, 9.14, 0.31, 7.86, 0.867, dark)
      s.cut(-6.23, 6.838, 0, 8.51, 1.57, 7.23, 0.664, white)
      s.cut(-6.23, 7.724, 0, 9.023, 0.282, 7.764, 0.784, navy)
      for (const k of sides) {
        for (let i = -3; i <= 3; i++)
          s.box(-6.21 + i, 6.864, 3.655 * k, 0.883, 0.84, 0.121, i === 1 ? 0x455468 : 0xffdf9e, 'lamp')
        for (let i = -2; i <= 2; i++)
          s.box(-6.21 + i * 1.16, 5.163, 3.149 * k, 0.732, 0.553, 0.176, i === -1 ? dark : 0xffcb88, 'lamp')
        s.box(-2.32, 7.874, 3.37 * k, 0.356, 0.277, 0.276, k > 0 ? 0xff4624 : 0x35f2c2, 'lamp')
        s.rod([-7.437, 7.84, k * 1.72], [-7.437, 8.521, k * 1.72], 0.19, white)
        s.mesh(new T.SphereGeometry(0.721, 8, 6).translate(-7.437, 8.972, k * 1.72), white)
        for (let i = -4; i <= 5; i++)
          s.rod([i * 2, 1.45, 3.892 * k], [i * 2, 1.45, 4.212 * k], 0.562, rubberBlack, 'paint', 10)
        s.rod([-3.16, 8.006, 0], [-5.575, 12.41, k * 1.138], 0.054, dark)
        s.box(10.35, 3.16, 2.18 * k, 1.237, 0.949, 1.04, gold)
      }
      s.rod([-5.575, 7.814, 0], [-5.575, 14.7, 0], 0.198, white, 'paint', 8, 0.064)
      for (let i = 0; i < 3; i++)
        s.box(-5.575, 10.692 + i * 1.293, 0, 2.541 - i * 0.49, 0.13, 3.122 - i * 0.81, white)
      s.box(-5.575, 14.801, 0, 0.26, 0.313, 0.246, 0xff4e25, 'lamp')
      for (const side of sides) {
        s.box(-0.576, 5.021, side * 1.66, 1.678, 4.713, 1.517, rust)
        s.box(-0.576, 7.139, side * 1.66, 1.727, 0.966, 1.614, dark)
      }
      for (let i = 0; i < 3; i++) {
        s.box(2.742 + i * 2.518, 3.651, 0, 2.342, 1.873, 4.68, [0xe5863d, teal, steel][i])
        for (const k of sides) s.box(2.742 + i * 2.518 + k * 0.823, 3.721, 0, 0.146, 1.857, 4.76, silver)
      }
      s.rod([11.224, 2.72, 0], [11.224, 7.41, 0], 0.121, white)
      s.box(11.224, 7.471, 0, 0.307, 0.381, 0.316, 0xffebc9, 'lamp')
    }),
  )
}
const rubberBlack = 0x181822,
  teal = 0x21757b

function rig(s: Stage, x: number, z: number, yaw: number) {
  s.at([x, 0, z], yaw, () => {
    const rand = sequence(119 + x)
    for (const a of sides)
      for (const b of sides) {
        const u = 9 * a,
          w = 5 * b
        s.rod([u, -7, w], [u, 6, w], 1.07, 0xd38b2f)
        s.beam([u, -4, w], [-u, 5, w], 0.38, steel)
        s.beam([u, -4, w], [u, 5, -w], 0.38, steel)
      }
    s.box(0, 5, 0, 25, 2.7, 14, navy, 'siding')
    for (const y of [5.1, 7.4, 9.7]) {
      s.box(0, y, 0, 24, 0.37, 14.43, 0xc97232)
      for (let i = 0; i < 16; i++) {
        const x = (i - 7.5) * 1.46
        s.box(x, y + 1, 0, 1.44, 2.05, 12, rand() < 0.35 ? steel : dark)
        if (rand() < 0.46) s.box(x, y + 1.25, 6.1, 0.89, 0.54, 0.18, 0xffc17b, 'lamp')
      }
      for (const k of sides) s.box(k * 12, y, 7, 0.27, 0.26, 0.252, 0xff633f, 'beacon')
    }
    const h = 17 + 12 * rand()
    for (const side of sides)
      for (const k of sides) {
        const point = (i: number): XYZ => [side * (5 - 0.46 * i), 10 + (h * i) / 9, k * (4.43 - 0.4 * i)]
        s.beam(point(0), point(9), 0.363, 0xa25535)
        for (let i = 0; i < 9; i++) {
          const a = point(i),
            b = point(i + 1)
          s.beam(a, [-b[0], b[1], b[2]], 0.187, steel)
          if (side > 0) s.beam(a, [-a[0], a[1], a[2]], 0.12, 0xcf8350)
        }
      }
    s.box(0, 10 + h, 0, 3.226, 0.73, 2.73, 0xff672e)
    s.box(0, 10 + h + 0.65, 0, 0.39, 0.68, 0.39, 0xff4317, 'beacon')
    s.panel(0, 10 + h + 0.6, 0.244, 4.3, 4.3, 0xff4733, 'glow')
    s.rod([-9, 10, 1], [-9, 23, 1], 0.314, steel)
    for (const k of sides) s.box(-9, 16 + 3 * k, 1, 3.31, 0.31, 0.27, silver)
    s.box(-9, 23.4, 1, 0.42, 0.67, 0.44, 0xff6247, 'beacon')
  })
}
const silver = 0xb9c1c2
export function offshore(s: Stage) {
  ocean(s)
  rain(s)
  supplyBoat(s)
  // Keep the two moving approaches clear of crane columns and booms.
  crane(s, 42.2, -8.8, -1.23, 19)
  crane(s, -41, 30.8, 1.46, 15)
  for (const [x, z, yaw] of [
    [-42, -55, 0.34],
    [63, -47, -0.78],
    [28, 67, 3.2],
    [-66, -9, 1.43],
  ])
    rig(s, x, z, yaw)
}
