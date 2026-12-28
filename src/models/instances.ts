import * as T from 'three'

// Soldiers and fallen weapons use copies of the same rigid parts. Pose
// the originals first, then draw identical visible parts together. Keep
// sockets, sprites, translucent shadows and the first-person rig separate.
type Batch = { material: T.Material; parts: T.Mesh[]; instances?: T.InstancedMesh }
export class ModelBatches {
  readonly source = new T.Group()
  private copies = new T.Group()
  private batches = new Map<T.BufferGeometry, Batch>()
  private frustum = new T.Frustum()
  private matrix = new T.Matrix4()

  constructor(scene: T.Scene) {
    scene.add(this.source, this.copies)
    // Three updates world matrices before this hook and draws after it.
    scene.onBeforeRender = (_renderer, _scene, camera) => this.prepare(camera)
    scene.onAfterRender = () => this.restore()
  }

  private prepare(camera: T.Camera) {
    this.frustum.setFromProjectionMatrix(
      this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    this.source.traverseVisible(part => {
      if (
        !(part instanceof T.Mesh) ||
        part.children.length ||
        part instanceof T.InstancedMesh ||
        !part.layers.test(camera.layers)
      )
        return
      const { geometry, material } = part
      if (Array.isArray(material) || material.transparent || !material.visible) return
      if (part.frustumCulled && !this.frustum.intersectsObject(part)) return
      let group = this.batches.get(geometry)
      if (!group) {
        group = { material, parts: [] }
        this.batches.set(geometry, group)
      }
      if (group.material === material) group.parts.push(part)
    })
    for (const [geometry, batch] of this.batches) {
      const { parts, material } = batch
      if (parts.length < 2) continue
      let draw = batch.instances
      if (!draw || draw.instanceMatrix.count < parts.length) {
        draw?.removeFromParent()
        draw?.dispose()
        const capacity = Math.max(8, T.MathUtils.ceilPowerOfTwo(parts.length))
        draw = batch.instances = new T.InstancedMesh(geometry, material, capacity)
        draw.instanceMatrix.setUsage(T.DynamicDrawUsage)
        // Each part was already culled against the current camera above.
        draw.frustumCulled = false
        this.copies.add(draw)
      }
      draw.visible = true
      draw.count = parts.length
      for (let i = 0; i < parts.length; i++) {
        draw.setMatrixAt(i, parts[i].matrixWorld)
        parts[i].visible = false
      }
      draw.instanceMatrix.needsUpdate = true
    }
  }

  private restore() {
    for (const batch of this.batches.values()) {
      if (batch.instances) batch.instances.visible = false
      for (const part of batch.parts) part.visible = true
      batch.parts.length = 0
    }
  }

  clear() {
    this.source.clear()
    this.copies.clear()
    for (const batch of this.batches.values()) batch.instances?.dispose()
    this.batches.clear()
  }
}
