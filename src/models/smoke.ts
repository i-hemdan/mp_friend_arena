import * as T from 'three'
import { cloudShape } from '../equipment.ts'
import type { State } from '../rules.ts'

// View-aligned slices through the host's expanding cloud. Each fragment
// samples the same world-space density field. Geometry in front, inside
// and behind the cloud receives only the layers between it and the eye.
const layers = 16
function bank() {
  const geometry = new T.PlaneGeometry(2, 2)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    uniforms: { age: { value: 0 }, density: { value: 0 }, color: { value: new T.Color() } },
    vertexShader: `
  varying vec3 local;
  void main(){
    local=(instanceMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(local,1.);
  }`,
    fragmentShader: `
  varying vec3 local;
  uniform vec3 color;
  uniform float age;
  uniform float density;
  float hash(vec3 p){
    p=fract(p*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yxz+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float noise(vec3 p){
    vec3 i=floor(p),d=fract(p);
    d=d*d*(3.-2.*d);
    vec3 a=vec3(1,0,0),b=a.yxz,c=a.yzx;
    return mix(mix(mix(hash(i),hash(i+a),d.x),mix(hash(i+b),hash(i+a+b),d.x),d.y),
               mix(mix(hash(i+c),hash(i+c+a),d.x),mix(hash(i+c+b),hash(i+a+b+c),d.x),d.y),d.z);
  }
  void main(){
    float rr=dot(local,local);
    if(rr>1.)discard;
    vec3 p=local*3.5+vec3(.13,-.54,.079)*age;
    p+=.23*sin(p.zxy*1.7-.47*age);
    float billow=.68*noise(p)+.32*noise(p*2.82+vec3(age*.25,0.,0.));
    float edge=(1.-smoothstep(.34,.9,rr+.95*(.55-billow)))*(1.-smoothstep(.83,1.,rr));
    float a=1.-exp(-density*edge*(.13+billow*1.76));
    gl_FragColor=vec4(color*(.211+.99*billow+.265*local.y),a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
  })
  const mesh = new T.InstancedMesh(geometry, material, layers)
  mesh.frustumCulled = false
  mesh.renderOrder = 6
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return mesh
}
export function smokeBanks(scene: T.Scene) {
  const pool: ReturnType<typeof bank>[] = []
  const matrix = new T.Matrix4()
  return (s: State, camera: T.Camera) => {
    const clouds = s.wave?.smoke
    while (pool.length < (clouds?.length ?? 0)) {
      const next = bank()
      scene.add(next)
      pool.push(next)
    }
    for (let i = 0; i < pool.length; i++) {
      const mesh = pool[i],
        c = clouds?.[i]
      mesh.visible = !!c
      if (!c) continue
      const { x, y, z, radius, alpha } = cloudShape(c, s.time)
      mesh.position.set(x, y, z)
      mesh.scale.setScalar(radius)
      const u = mesh.material.uniforms
      u.age.value = s.time - c.time
      u.density.value = (alpha * radius * 4.7) / layers
      u.color.value.setHex(s.map === 'court' ? 0xe1cfb1 : s.map === 'storm' ? 0xa6b4c1 : 0xb6bdb5)
      for (let j = 0; j < layers; j++) {
        matrix.makeRotationFromQuaternion(camera.quaternion)
        const d = ((j + 0.5) * 2) / layers - 1
        const m = matrix.elements
        matrix.setPosition(m[8] * d, m[9] * d, m[10] * d)
        mesh.setMatrixAt(j, matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    }
  }
}
