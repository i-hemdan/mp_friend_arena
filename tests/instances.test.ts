import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { ModelBatches } from '../src/models/instances.ts'

// Exercise the world render hooks without needing a GPU or a canvas.
function sceneWithActors() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(75, 1, 0.05, 30)
  const parts = new ModelBatches(scene)
  const shape = new T.BoxGeometry(0.2, 0.2, 0.2),
    paint = new T.MeshBasicMaterial()
  const add = (x: number, material = paint) => {
    const actor = new T.Group()
    const gun = new T.Mesh(shape, material)
    gun.position.set(0.16, 0.2, 0)
    actor.position.set(x, 0, -4)
    actor.add(gun)
    parts.source.add(actor)
    return gun
  }
  const draw = (check: (visible: T.InstancedMesh[]) => void) => {
    scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    Reflect.apply(scene.onBeforeRender, scene, [null, scene, camera])
    try {
      const visible: T.InstancedMesh[] = []
      scene.traverseVisible(child => {
        if (child instanceof T.InstancedMesh) visible.push(child)
      })
      check(visible)
    } finally {
      Reflect.apply(scene.onAfterRender, scene, [null, scene, camera])
    }
  }
  return { parts, add, draw }
}

test('repeated body parts and guns retain per-actor poses, visibility, materials and camera culling', () => {
  const { parts, add, draw } = sceneWithActors()
  const a = add(-1),
    b = add(1),
    hidden = add(0),
    outside = add(24)
  const other = add(0.33, new T.MeshBasicMaterial({ color: 0xff3d08 }))
  const shadow = add(0.6, new T.MeshBasicMaterial({ transparent: true, opacity: 0.5 }))
  hidden.visible = false
  b.parent!.rotation.y = 0.81
  draw(active => {
    assert.equal(active.length, 1)
    assert.equal(active[0].count, 2)
    for (const [i, p] of [a, b].entries()) {
      assert.equal(p.visible, false)
      const at = new T.Matrix4()
      active[0].getMatrixAt(i, at)
      assert.deepEqual(at.elements, p.matrixWorld.elements.map(Math.fround))
    }
    for (const p of [other, shadow, outside]) assert.ok(p.visible)
  })
  assert.ok(a.visible && b.visible && !hidden.visible)
  b.parent!.visible = false
  draw(active => {
    assert.equal(active.length, 0)
    assert.ok(a.visible)
  })
  parts.clear()
})

test('the renderer grows the group for a surge and releases instance buffers on map changes', () => {
  const { parts, add, draw } = sceneWithActors()
  add(0)
  add(1)
  let disposals = 0
  draw(([draw]) => draw.addEventListener('dispose', () => disposals++))
  for (let i = 0; i < 23; i++) add(Math.cos(i))
  draw(([draw]) => {
    assert.equal(draw.count, 25)
    draw.addEventListener('dispose', () => disposals++)
  })
  assert.equal(disposals, 1)
  parts.clear()
  assert.equal(disposals, 2)
  assert.equal(parts.source.children.length, 0)
  draw(active => assert.equal(active.length, 0))
})
