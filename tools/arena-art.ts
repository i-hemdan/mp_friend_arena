import * as T from 'three'
import { environment } from '../src/environment.ts'
import { maps } from '../src/maps/index.ts'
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
  return failures
}
