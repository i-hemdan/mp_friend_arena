import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { panFrom, soundFiles, stepTrim, Variations } from '../src/audio.ts'
import { distanceGain, footstep } from '../src/acoustics.ts'
import { point } from '../src/maps/plan.ts'
import { poses, materialAt } from '../src/physics.ts'
import { maps } from '../src/maps/index.ts'
import { weapons } from '../src/rules.ts'
import { advance, dt, game, input, place, seed } from './common.ts'

test('falloff is monotone with distinct cutoffs and quiet crouch and prone mixes', () => {
  for (const stance of ['stand', 'crouch', 'prone'] as const) {
    const start = footstep(stance, false, 0),
      radius = poses[stance].reach
    assert.ok(start > 0)
    assert.ok(footstep(stance, false, radius * 0.5) < start / 2)
    assert.ok(footstep(stance, false, radius * 0.85) > 0)
    assert.equal(footstep(stance, false, radius), 0)
    assert.equal(footstep(stance, false, 100), 0)
    for (let d = 0; d < radius; d += 0.05)
      assert.ok(distanceGain(d + 0.05, radius) <= distanceGain(d, radius))
  }
  for (const d of [0, 1, 2, 3, 4]) {
    assert.ok(footstep('stand', true, d) > footstep('stand', false, d))
    assert.ok(footstep('stand', false, d) > footstep('crouch', false, d))
    assert.ok(footstep('crouch', false, d) > footstep('prone', false, d))
  }
  assert.equal(footstep('prone', true, 4), 0)
  assert.equal(footstep('crouch', true, 8), 0)
})

test('stereo panning rotates with the listener', () => {
  const origin = point(0, 0),
    source = point(4, 0)
  assert.ok(panFrom(origin, 0, source) > 0.8)
  assert.ok(panFrom(origin, Math.PI, source) < -0.8)
  assert.ok(Math.abs(panFrom(origin, Math.PI / 2, source)) < 0.01)
  assert.equal(panFrom(origin, 1, origin), 0)
})

test('all clips are playable WAV files and each surface avoids immediate repeats', () => {
  const rng = seed()
  const variation = new Variations()
  const files = new Set(soundFiles)
  assert.equal(files.size, soundFiles.length)
  for (const w of Object.values(weapons)) assert.ok(files.has(w.sound))
  for (const surface of ['concrete', 'wood', 'gravel', 'metal', 'crawl'] as const) {
    let previous = ''
    const set = new Set()
    for (let n = 0; n < 80; n++) {
      const name = variation.choose(surface, 'one', rng)
      assert.ok(name.startsWith(surface))
      assert.notEqual(name, previous)
      previous = name
      set.add(name)
      files.add(name)
    }
    assert.ok(set.size >= 3)
  }
  for (const name of ['freight', 'current', 'dynamo', 'summit', 'splash', 'alarm', 'sluice'])
    assert.ok(files.has(name))
  assert.equal(files.size, 167)
  assert.equal([...files].filter(key => key.startsWith('raid-')).length, 56)
  for (const effect of ['flyby', 'rotor', 'pin', 'hiss', 'steel', 'plate'])
    assert.ok(files.has('tac-' + effect))
  for (const name of [
    'entry-stone',
    'entry-train',
    'entry-lift',
    'entry-boat',
    'layer-charge',
    'layer-break',
    'layer-full',
  ])
    assert.ok(files.has(name))
  assert.equal([...files].filter(key => key.startsWith('voice-')).length, 42)
  const takes: Buffer[] = []
  const levels: number[] = [],
    shuffles: number[] = []
  for (const name of files) {
    const path = 'audio/' + name
    const data = readFileSync(new URL('../public/' + path + '.wav', import.meta.url))
    assert.equal(data.toString('ascii', 0, 4), 'RIFF')
    assert.equal(data.toString('ascii', 8, 12), 'WAVE')
    assert.ok(data.length > 4000)
    assert.equal(data.readUInt16LE(20), 1)
    assert.equal(data.readUInt16LE(34), 16)
    const offset = data.indexOf('data')
    assert.ok(offset >= 36)
    const pcm = data.subarray(offset + 8, offset + 8 + data.readUInt32LE(offset + 4))
    assert.ok(!takes.some(t => pcm.equals(t)), name + ' repeats another take')
    takes.push(pcm)
    const samples = Float32Array.from({ length: pcm.length / 2 }, (_, i) => pcm.readInt16LE(i * 2) / 32768)
    const rms = Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length)
    assert.ok(rms > 0.005, name + ' too quiet')
    if (!/\d$/.test(name)) continue
    assert.equal(data.readUInt16LE(22), 1)
    const shuffle = name.startsWith('crawl')
    const level = rms * stepTrim(samples, shuffle)
    if (shuffle) shuffles.push(level)
    else levels.push(level)
  }
  assert.equal(levels.length, 17)
  assert.equal(shuffles.length, 3)
  const loudestCrawl = (Math.max(...shuffles) + 0.2 * Math.max(...levels)) * poses.prone.volume
  assert.ok(loudestCrawl < Math.min(...levels) * poses.crouch.volume)
  assert.ok(Math.max(...levels) * poses.crouch.volume < Math.min(...levels) * poses.stand.volume)
})

test('floor boundaries and elevated materials drive steps, standing still produces none', () => {
  assert.equal(materialAt(maps.vault, point(0, 0)), 'metal')
  assert.equal(materialAt(maps.vault, point(0, -13.5)), 'wood')
  assert.equal(materialAt(maps.vault, point(0, 5.25)), 'concrete')
  assert.equal(materialAt(maps.spillway, point(0, 19.5, (3.35 * 3) / 7)), 'metal')
  assert.equal(materialAt(maps.spillway, point(13.5, 19.5)), 'gravel')
  assert.equal(materialAt(maps.switchyard, point(0, -18, 2.4)), 'wood')
  const m = game()
  const p = m.state.players[0]
  place(p, 0, 4.25)
  advance(m, 1)
  assert.equal(p.steps, 0)
  input(m, p, { forward: 1 })
  advance(m, 0.4)
  assert.equal(p.steps, 1)
  assert.equal(p.material, 'metal')
  assert.equal(p.stepStance, 'stand')
  input(m, p, { forward: 1, stance: 'prone' })
  advance(m, 1)
  assert.equal(p.stepStance, 'prone')
  const steps = p.steps
  input(m, p, { stance: 'crouch' })
  advance(m, 1.3)
  assert.equal(p.steps, steps)
  input(m, p, { forward: 1, stance: 'crouch' })
  advance(m, 0.5)
  assert.equal(p.stepStance, 'crouch')
  place(p, 0, m.plan.halfZ - 0.34)
  input(m, p, { forward: -1 })
  advance(m, 1)
  assert.equal(p.moving, false)
  const blocked = p.steps
  advance(m, 1)
  assert.equal(p.steps, blocked)
  input(m, p, { jump: true })
  m.tick(dt)
  advance(m, 0.22)
  assert.equal(p.steps, blocked)
  advance(m, 0.8)
  assert.equal(p.steps, blocked + 1)
})
