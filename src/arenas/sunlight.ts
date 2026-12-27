import * as T from 'three'
import type { Plan } from '../maps/plan.ts'
import { indoors } from '../physics.ts'

// Ambient, key and distance haze, shared by the baked lighting and the
// moving models. Keep a neutral fill on players to preserve team colours.
export const light = {
  interior: [0x93afa0, 0xe9ffcf, 0x637a67],
  overcast: [0xd3ddea, 0xfff4df, 0xb8cedc],
  sunset: [0xebbbbf, 0xffbb76, 0xe48e71],
  night: [0x9da9e5, 0xffede6, 0x535781],
  day: [0xb1cbfc, 0xffedc9, 0xc2d5f1],
  station: [0x6886ae, 0xb0e7ee, 0x336276],
  atrium: [0xa998b6, 0xffdda3, 0xba8361],
  oasis: [0xffeee0, 0xffefc7, 0xffdac0],
  squall: [0x8daecc, 0x93c4f1, 0x335681],
}

export function direction(id: string) {
  if (id === 'court') return new T.Vector3(-0.93, 1.1, -0.46).normalize()
  if (id === 'storm') return new T.Vector3(0.62, 0.86, -0.69).normalize()
  return (id === 'switchyard' ? new T.Vector3(-0.48, 0.43, -1) : new T.Vector3(0.63, 1, -0.52)).normalize()
}

function modelLights(scene: T.Scene) {
  const key = new T.DirectionalLight(0xfff2db, 1.64)
  const rim = new T.DirectionalLight(0xc8e6ff, 1.34)
  const fill = new T.HemisphereLight(0xfffcf1, 0xa5bbd2, 1.91)
  scene.add(fill, key, rim)
  return { key, rim, fill }
}

export function movingLights(scene: T.Scene, armsScene: T.Scene) {
  const world = modelLights(scene),
    arms = modelLights(armsScene)
  const inverse = new T.Quaternion()
  return {
    setup(plan: Plan) {
      const [ambient, sun] = light[plan.light]
      for (const { key, rim, fill } of [world, arms]) {
        if (indoors(plan)) key.position.set(-4, 6, 2)
        else key.position.copy(direction(plan.id))
        key.color.set(sun).lerp(new T.Color(0xfff6ec), 0.18)
        rim.position.set(-key.position.x, Math.max(key.position.y * 0.68, 0.64), -key.position.z)
        rim.color.set(0xc8e6ff).lerp(new T.Color(ambient), 0.52)
        fill.color.set(0xfffcf1).lerp(new T.Color(ambient), 0.28)
        fill.groundColor.set(0xa5bbd2).lerp(new T.Color(sun), 0.27)
      }
    },
    // The hands render in camera space. Cancel the view rotation on
    // their lights so highlights on the gun stay tied to the room.
    orient(camera: T.Camera) {
      inverse.copy(camera.quaternion).invert()
      arms.key.position.copy(world.key.position).applyQuaternion(inverse)
      arms.rim.position.copy(world.rim.position).applyQuaternion(inverse)
      arms.fill.position.copy(world.fill.position).applyQuaternion(inverse)
    },
  }
}

// Outdoor geometry is static, so the light needs one depth pass per map.
// A fixed, texel-aligned projection stays still as the player pans the camera.
// This also catches the small casters absent from the collision plan, such as
// roof overhangs, the dish support, open trusses and lifting equipment.
export class Sunlight {
  private target: T.WebGLRenderTarget
  private camera: T.OrthographicCamera
  private projection = new T.Matrix4()
  private group?: T.Group
  private size: number
  constructor(
    private renderer: T.WebGLRenderer,
    plan: Plan,
  ) {
    this.size = plan.id === 'spillway' ? 1536 : 2048
    const { size } = this
    const depth = new T.DepthTexture(size, size)
    depth.compareFunction = T.LessEqualCompare
    depth.minFilter = depth.magFilter = T.LinearFilter
    this.target = new T.WebGLRenderTarget(size, size, { depthTexture: depth, format: T.RedFormat })
    const r = Math.hypot(plan.halfX, plan.halfZ) + 1
    const camera = (this.camera = new T.OrthographicCamera(-r, r, r, -r, 1, 137))
    camera.position.copy(direction(plan.id)).multiplyScalar(68)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    this.projection
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse)
    renderer.domElement.addEventListener('webglcontextrestored', this.refresh)
  }
  capture(group: T.Group) {
    this.group = group
    this.refresh()
  }
  // Pine cutouts may finish decoding just after the opaque buildings.
  refresh = () => {
    if (!this.group) return
    const scene = new T.Scene()
    const opaque = new T.MeshDepthMaterial({ side: T.DoubleSide, colorWrite: false })
    const temporary = [opaque]
    for (const m of this.group.children) {
      if (!(m instanceof T.Mesh)) continue
      const mat = m.material as T.MeshBasicMaterial
      if (!mat.name || mat.transparent || mat.name === 'lamp' || mat.name === 'train' || mat.name === 'gate')
        continue
      let depth = opaque
      if (mat.alphaTest) {
        if (!mat.map?.image) continue
        depth = new T.MeshDepthMaterial({
          map: mat.map,
          alphaTest: mat.alphaTest,
          side: T.DoubleSide,
          colorWrite: false,
        })
        temporary.push(depth)
      }
      scene.add(new T.Mesh(m.geometry, depth))
    }
    const { renderer } = this
    const prev = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(this.target)
      renderer.clearDepth()
      renderer.render(scene, this.camera)
    } finally {
      renderer.setRenderTarget(prev)
      for (const m of temporary) m.dispose()
    }
  }
  // Remove only directional light. Ambient fill, warm local lamps and
  // reflections still read on the shaded side of a truck or building.
  shader(shader: T.WebGLProgramParametersWithUniforms, cloudy: boolean) {
    shader.uniforms.shadowMapStatic = { value: this.target.depthTexture }
    shader.uniforms.worldToSun = { value: this.projection }
    shader.uniforms.pixelStep = { value: (cloudy ? 1.23 : 0.66) / this.size }
    shader.uniforms.sunShade = { value: new T.Vector3(...(cloudy ? [0.42, 0.36, 0.27] : [0.68, 0.58, 0.39])) }
    shader.vertexShader =
      'uniform mat4 worldToSun; varying vec3 vLightCoord;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vLightCoord=(worldToSun*vec4(position+normal*.053,1.)).xyz;
      `,
      )
    shader.fragmentShader =
      `
      varying vec3 vLightCoord;
      uniform sampler2DShadow shadowMapStatic;
      uniform float pixelStep;
      uniform vec3 sunShade;
    ` + shader.fragmentShader
    return `
      vec3 sc=vLightCoord-vec3(0.,0.,.000115);
      float facingSun=clamp(dot(vFace,sunDir),0.,1.);
      if (facingSun>.001 && all(lessThan(abs(sc.xy-.5),vec2(.499)))) {
        vec2 d=vec2(.89,.44)*pixelStep;
        sunlit=.25*(
          texture(shadowMapStatic,sc+vec3(d,0.))+
          texture(shadowMapStatic,sc-vec3(d,0.))+
          texture(shadowMapStatic,sc+vec3(d.y,-d.x,0.))+
          texture(shadowMapStatic,sc-vec3(d.y,-d.x,0.)));
      }
      diffuseColor.rgb*=1.-sunShade*(1.-sunlit)*facingSun/(.28+.72*facingSun);
    `
  }
  dispose() {
    this.group = undefined
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.refresh)
    this.target.dispose()
  }
}
