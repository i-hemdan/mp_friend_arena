import * as T from 'three'
import { Effects } from '../src/effects.ts'
import { Match } from '../src/game.ts'
import { environment } from '../src/environment.ts'
import { maps, type MapId } from '../src/maps/index.ts'
import { warmSurfaces } from '../src/arenas/materials.ts'
import { foundationHalf, shaftHalf } from '../src/maps/turbine.ts'
import { direction, inside, poses, radius, rayMap, topAt } from '../src/physics.ts'

// Run in the same headless WebGL browser as the other rendering checks.
// Test actual triangles so a decorative mesh can’t silently block a known shot.
export function checkArt() {
  const scene = new T.Scene()
  const ray = new T.Raycaster()
  const failures: string[] = []
  for (const plan of Object.values(maps)) {
    const dispose = environment(
      scene,
      plan,
      Array.from({ length: 4 }, () => new T.Vector4(0, 0, 0, 0)),
    )
    scene.updateMatrixWorld()
    const meshes = scene.children[0].children.filter(
      m => m instanceof T.Mesh && !m.material.transparent && m.material.depthWrite,
    )
    for (const mesh of meshes) {
      if (!(mesh instanceof T.Mesh)) continue
      mesh.geometry.computeBoundingSphere()
      if (!Number.isFinite(mesh.geometry.boundingSphere.radius)) failures.push(plan.id + ' invalid geometry')
    }
    for (const r of plan.routes) {
      if (r.kind !== 'sight') continue
      const path = r.points.map(([x, z, y]) => {
        const slabs = plan.blocks.filter(b => (b.up || b.kind === 'deck') && inside({ x, z }, b, 0.001))
        const floor = y ?? Math.max(0, ...slabs.map(b => topAt(b, { x, z })))
        return new T.Vector3(x, floor + poses.stand.eye, z)
      })
      for (let i = 1; i < path.length; i++) {
        const d = path[i].clone().sub(path[i - 1])
        ray.far = d.length()
        ray.set(path[i - 1], d.normalize())
        const hit = ray.intersectObjects(meshes, false)[0]
        if (hit) failures.push(plan.id + ' obstructed sightline at ' + hit.point.toArray())
      }
    }
    // Check the actual openings at the standing and crouched eye lines.
    // A shell or the old safe door can otherwise leave an invisible passage.
    const checkPassage = (x: number, from: number, to: number) => {
      for (const stance of [poses.stand, poses.crouch]) {
        ray.far = to - from
        ray.set(new T.Vector3(x, stance.eye, from), new T.Vector3(0, 0, 1))
        const hit = ray.intersectObjects(meshes, false)[0]
        if (hit)
          failures.push(plan.id + ' blocked opening at ' + hit.point.toArray() + ' by ' + hit.object.name)
      }
    }
    if (plan.id === 'vault') {
      checkPassage(0, -18.84, -14)
      // The lock is outside the left jamb. Check from the approach, where
      // a one-sided transparent stain can cover the opening in mid-air.
      const overlays = scene.children[0].children.filter(
        m => m instanceof T.Mesh && m.material.transparent && m.material.blending === T.NormalBlending,
      )
      for (const x of [-1.4, -1.2, -1]) {
        ray.set(new T.Vector3(x, poses.stand.eye, -15), new T.Vector3(0, 0, -1))
        ray.far = 2.4
        const hit = ray.intersectObjects(overlays, false)[0]
        if (hit) failures.push('Vault overlay across the doorway at ' + hit.point.toArray())
      }
    }
    if (plan.id === 'switchyard') for (const x of [-7.05, 7.05]) checkPassage(x, -3, 3)
    if (plan.id === 'metro') {
      for (const x of [-5.9, 10.15]) checkPassage(x, -26, -19)
      for (const h of [poses.stand.eye, poses.crouch.eye]) {
        ray.set(new T.Vector3(-11, h, 3.5), new T.Vector3(1, 0, 0))
        ray.far = 16
        if (ray.intersectObjects(meshes, false).length)
          failures.push('Last Stop obstructed baggage underpass')
      }
    }
    if (plan.id === 'court') checkPassage(-18, -20, -14)
    if (plan.id === 'storm') {
      ray.set(new T.Vector3(3, poses.crouch.eye, -24.5), new T.Vector3(0, 0, 1))
      ray.far = 5
      if (ray.intersectObjects(meshes, false).length) failures.push('Stormwatch tail blocks crouched travel')
      for (const [z, y] of [
        [-6, 1],
        [7, 1],
        [0.5, 1],
      ]) {
        ray.set(new T.Vector3(0, y, z), new T.Vector3(0, -1, 0))
        ray.far = 5
        if (ray.intersectObjects(meshes, false).length) failures.push('Stormwatch water filled at ' + z)
      }
    }
    if (plan.id === 'turbine') {
      // Sample both warning bands, their corner joints and the adjoining
      // floor. Two upward faces at the same height flicker from the gallery.
      const down = new T.Vector3(0, -1, 0)
      const checkRim = (x: number, z: number) => {
        ray.set(new T.Vector3(x, 0.1, z), down)
        ray.far = 0.16
        const [top, next] = ray.intersectObjects(meshes, false)
        const stripe = Math.max(Math.abs(x), Math.abs(z)) < shaftHalf
        if (!top || (stripe && (top.object.name !== 'hazard' || top.point.y < 0.002)))
          failures.push('Missing raised Turbine rim or floor at ' + [x, z])
        else if (next && next.distance - top.distance < 0.002)
          failures.push('Overlapping Turbine rim surfaces at ' + [x, z])
      }
      for (const side of [-1, 1]) {
        for (const [u, v] of [
          [3.327, foundationHalf + 0.04],
          [3.327, shaftHalf - 0.04],
          [shaftHalf - 0.12, shaftHalf - 0.045],
          [3.327, shaftHalf + 0.13],
        ]) {
          checkRim(u * side, v * side)
          checkRim(v * side, -u * side)
        }
      }
      // The bars need both opaque steel and a real opening to the shaft.
      const depths: number[] = []
      for (let i = 0; i < 12; i++) {
        ray.set(new T.Vector3(3.83 + i * 0.019, 1, 7.08), down)
        ray.far = 19
        const hit = ray.intersectObjects(meshes, false)[0]
        if (hit) depths.push(hit.point.y)
      }
      if (!depths.some(y => y < -1) || !depths.some(y => Math.abs(y) < 0.05))
        failures.push('Turbine grate ' + depths)
    }
    for (const p of plan.spawns) {
      // Plane vertices may lie a fraction of a millimetre below zero after rotation.
      ray.far = poses.stand.height + 0.001
      ray.set(new T.Vector3(p.x, p.y + poses.stand.height, p.z), new T.Vector3(0, -1, 0))
      const hit = ray.intersectObjects(meshes, false)[0]
      if (!hit || hit.distance < poses.stand.height - 0.06)
        failures.push(plan.id + ' spawn floor at ' + [p.x, p.z])
      // Props against a wall can protrude up to the player's stand-off.
      // The rest of the initial view must be as clear as the plan allows.
      const eye = { x: p.x, y: p.y + poses.stand.eye, z: p.z }
      const forward = direction(p.yaw, 0)
      ray.far = Math.min(3, rayMap(plan, eye, forward)) - radius
      ray.set(new T.Vector3().copy(eye), new T.Vector3().copy(forward))
      const obstruction = ray.intersectObjects(meshes, false)[0]
      if (obstruction)
        failures.push(
          plan.id +
            ' obstructed spawn view at ' +
            [p.x, p.z] +
            ' by ' +
            obstruction.object.name +
            ' at ' +
            obstruction.point.toArray(),
        )
    }
    dispose()
    if (scene.children.length) failures.push(plan.id + ' left geometry behind')
  }
  const fx = new Effects()
  const camera = new T.PerspectiveCamera()
  const { state } = new Match([{ id: 'one', name: 'Player', bot: false }], { map: 'spillway', mode: 'ffa' })
  const p = state.players[0]
  Object.assign(p, { x: 0, z: 0, y: 0, hp: 100 })
  state.time = 12
  const draw = () => {
    fx.update(state, p, camera, () => {
      throw Error('unexpected shot')
    })
    return fx.root.children.reduce((sum, m) => sum + (m instanceof T.InstancedMesh ? m.count : 0), 0)
  }
  const first = draw()
  p.steps++
  const splash = draw()
  if (splash <= first || draw() !== splash) failures.push('Spillway must splash once per step')
  p.y = 3.35
  p.steps++
  if (draw() !== splash) failures.push('Spillway splashed on the bridge')
  fx.reset()
  if (draw()) failures.push('Particles survived reset')
  return failures
}

// Capture the level itself, without pickups, weapons or HUD. Wait for
// atlases too, since their texture canvases exist before the WebPs load.
export async function captureMap(id: MapId, [x, y, z, tx, ty, tz, fov, time]: number[]) {
  const loader = T.DefaultLoadingManager
  const ready = new Promise<void>((resolve, reject) => {
    loader.onLoad = resolve
    loader.onError = url => reject(new Error('Unable to load ' + url))
  })
  loader.itemStart('capture')
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(fov, 5 / 4, 0.038, 148)
  camera.position.set(x, y, z)
  camera.lookAt(tx, ty, tz)
  const renderer = new T.WebGLRenderer({ antialias: true })
  renderer.setSize(1100, 880)
  warmSurfaces(id)
  const dispose = environment(
    scene,
    maps[id],
    Array.from({ length: 4 }, () => new T.Vector4(0, 0, 0, 0)),
    renderer,
    new T.Uniform(time),
  )
  loader.itemEnd('capture')
  await ready
  renderer.render(scene, camera)
  const small = document.createElement('canvas')
  small.width = 550
  small.height = 440
  const brush = small.getContext('2d')!
  brush.imageSmoothingQuality = 'high'
  brush.drawImage(renderer.domElement, 0, 0, small.width, small.height)
  const data = small.toDataURL('image/webp', 0.89)
  dispose()
  renderer.dispose()
  renderer.forceContextLoss()
  return data
}
