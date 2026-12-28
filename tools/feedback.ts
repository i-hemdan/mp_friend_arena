import assert from 'node:assert/strict'
import { createServer } from 'vite'
import type { Browser, Page } from 'playwright-core'

// A separate, local Vite page can import the live game modules directly.
// No simulation hooks, globals or test fixtures ship in the production game.
export async function feedback(browser: Browser) {
  const server = await createServer({
    logLevel: 'error',
    server: { host: '127.0.0.1', hmr: false, watch: null, open: false, port: 0 },
  })
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } })
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', entry => {
    if (entry.type() === 'error') errors.push(entry.text())
  })
  try {
    await server.listen()
    const url = server.resolvedUrls!.local[0]
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.requestPointerLock = async () => {
        throw Error('Unexpected pointer lock in feedback test')
      }
    })
    await page.goto(url)
    await page.waitForSelector('#solo svg')
    const artErrors = await page.evaluate(async () => {
      const root = '/tools/'
      const { checkArt } = (await import(root + 'arena-art.ts')) as typeof import('./arena-art.ts')
      return checkArt()
    })
    assert.deepEqual(artErrors, [])
    console.log(
      'Rendered geometry passed all marked sightlines, spawn floors, spawn views and arena teardown.',
    )
    await page.evaluate(async () => {
      const root = '/src/'
      const { soundOn, soundFiles } = (await import(root + 'audio.ts')) as typeof import('../src/audio.ts')
      const source = new WeakMap<ArrayBuffer, string>(),
        samples = new WeakMap<AudioBuffer, string>()
      const probe = {
        sounds: [] as string[],
        decoded: 0,
        total: soundFiles.length,
        loops: new Set<AudioBufferSourceNode>(),
      }
      Object.assign(window, { probe })
      const read = Response.prototype.arrayBuffer
      Response.prototype.arrayBuffer = async function () {
        const data = await read.call(this)
        source.set(data, this.url.split('/').at(-1)!.split('.')[0])
        return data
      }
      const decode = BaseAudioContext.prototype.decodeAudioData
      BaseAudioContext.prototype.decodeAudioData = async function (data) {
        const clip = await decode.call(this, data)
        samples.set(clip, source.get(data)!)
        probe.decoded++
        return clip
      }
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.loop) probe.loops.add(this)
        probe.sounds.push(samples.get(this.buffer!)!)
        start.apply(this, args)
      }
      const stop = AudioBufferSourceNode.prototype.stop
      AudioBufferSourceNode.prototype.stop = function (...args) {
        probe.loops.delete(this)
        stop.apply(this, args)
      }
      document.querySelector('#solo')!.addEventListener('click', () => soundOn(0), { once: true })
    })
    await page.click('#solo')
    await page.waitForFunction(
      () => Reflect.get(window, 'probe').decoded === Reflect.get(window, 'probe').total,
    )
    const result = await page.evaluate(async () => {
      const root = '/src/'
      const { sounds } = Reflect.get(window, 'probe') as { sounds: string[] }
      const { ArenaAudio } = (await import(root + 'audio.ts')) as typeof import('../src/audio.ts')
      const { Match } = (await import(root + 'game.ts')) as typeof import('../src/game.ts')
      const { View } = (await import(root + 'view.ts')) as typeof import('../src/view.ts')
      const { Hud, get } = (await import(root + 'hud.ts')) as typeof import('../src/hud.ts')
      const { equip, idle } = (await import(root + 'rules.ts')) as typeof import('../src/rules.ts')
      const m = new Match(
        [
          { name: 'Host', id: 'one', bot: false },
          { name: 'Guest', id: 'two', bot: false },
        ],
        { mode: 'ffa', map: 'vault' },
        () => 0.125,
      )
      const s = m.state,
        [a, b] = s.players
      const view = new View(get('world') as HTMLCanvasElement),
        hud = new Hud(),
        audio = new ArenaAudio()
      const cues: string[] = []
      const place = (p: typeof a, x: number, z: number) =>
        Object.assign(p, { x, z, y: 0, shield: 0, hp: 100, respawn: 0, cooldown: 0 })
      place(a, 0, 5)
      place(b, 0.61, -4)
      view.setup(s)
      const draw = () => {
        audio.update(s, a, 0, true)
        const before = sounds.length
        audio.update(s, a, 0, true)
        if (before !== sounds.length) throw Error('Duplicate playback from an identical snapshot')
        view.draw(s, a, a, 0, a.pitch, false, 1 / 60, 78, undefined, (cue, pos, surface) =>
          audio.contact(cue, pos, surface, s, a, 0),
        )
        hud.draw(view, s, a, 0, false)
      }
      const shoot = (p: typeof a, weapon: Parameters<typeof equip>[0], pitch = 0) => {
        p.slots[0] = equip(weapon)
        p.cooldown = 0
        m.input(p.id, { ...idle(), shoot: true, pitch, yaw: p === a ? 0 : Math.PI })
        m.tick(1 / 60)
        m.input(p.id, { ...idle(), pitch, yaw: p === a ? 0 : Math.PI })
        draw()
      }
      const advance = (frames: number) => {
        for (let i = 0; i < frames; i++) {
          m.tick(1 / 60)
          if (i % 5 === 0 || i === frames - 1) draw()
        }
      }
      const hit = () => cues.push(get('hit').className)
      draw()
      shoot(b, 'rifle')
      advance(8)
      place(b, 0, 1)
      b.shield = 0.8
      shoot(a, 'pistol')
      hit()
      b.shield = 0
      shoot(a, 'rifle')
      hit()
      shoot(a, 'pistol', -0.14)
      hit()
      place(b, 0, 2.6)
      shoot(a, 'shotgun', -0.22)
      hit()
      advance(71)
      place(b, 0, -6)
      shoot(a, 'scout')
      advance(37)
      place(b, 0, -1)
      shoot(a, 'launcher', -0.16)
      advance(23)
      const blasts = s.blasts.length
      advance(45)
      // Face the metal trolley from two metres away.
      place(a, 10.95, -2.4)
      place(b, -4, 0)
      const before = sounds.length
      shoot(a, 'shotgun', -0.29)
      const impacts = sounds.slice(before).filter(name => name === 'steel' || name === 'ping').length
      advance(34)
      // Render the receiving player's first death, including the close-up
      // blast, dropped gun and the handoff back to first-person control.
      place(a, 0, 5)
      place(b, 0, -2)
      const incident = s.time
      const received = sounds.length
      shoot(b, 'launcher', -0.17)
      advance(20)
      const eliminated = !a.hp && a.wound === 'blast' && get('info').textContent.includes('Eliminated')
      const dropped = s.drops.find(d => d.time === a.hurtTime && d.key === 'shotgun')
      advance(165)
      const gl = view.renderer.getContext()
      const recovered =
        a.spawnTime > incident &&
        a.hp === 100 &&
        !get('reticle').hidden &&
        !gl.isContextLost() &&
        gl.getError() === gl.NO_ERROR
      const receivedBlasts = sounds.slice(received).filter(name => name === 'detonation').length
      const paused = sounds.length,
        fired = a.shots
      audio.stop()
      a.cooldown = 0
      m.input(a.id, { ...idle(), shoot: true })
      m.tick(1 / 60)
      audio.update(s, a, 0, false)
      const muted = a.shots === fired + 1 && sounds.length === paused
      // Collect from the real death above with the Pump in the other
      // slot. The prompt and confirmation must agree on a partial refill.
      if (!dropped?.normal) throw Error('No settled Pump survived the respawn')
      place(a, dropped.x, dropped.z)
      a.y = dropped.y - 0.064
      a.slots[1] = { key: 'shotgun', ammo: 5, reserve: 10 }
      const beforePickup = dropped.rounds
      const pickupId = hud.draw(view, s, a, 0, false)
      if (pickupId !== dropped.id) throw Error('Prompt failed to select the fallen weapon')
      const prompt = get('info').textContent
      m.input(a.id, { ...idle(), pickup: true, pickupId })
      m.tick(1 / 60)
      hud.draw(view, s, a, 0, false)
      const confirmed = get('scavenged').textContent
      const refill =
        a.active === 0 &&
        a.slots[1].ammo === 6 &&
        a.slots[1].reserve === 12 &&
        dropped.rounds === beforePickup - 3
      // The guest can turn before the host acknowledges the new yaw.
      // Aim down on either side of a working pad without a new snapshot.
      const pile = structuredClone(s)
      const guest = place(pile.players[0], 0, 0)
      guest.slots = [equip('rifle'), equip('pistol')]
      guest.pitch = guest.yaw = 0
      pile.drops = [-1, 1].map((x, i) => ({
        ...dropped,
        id: 90 + i,
        x,
        y: 0.064,
        z: 0,
        key: i === 0 ? 'shotgun' : 'scout',
        rounds: 3,
      }))
      view.camera.rotation.x = -1
      if (
        hud.draw(view, pile, guest, Math.PI / 2, false) !== 90 ||
        !get('info').textContent?.includes('Pump') ||
        hud.draw(view, pile, guest, -Math.PI / 2, false) !== 91 ||
        !get('info').textContent?.includes('Scout')
      )
        throw Error('The guest pickup prompt followed stale aim')
      return {
        cues,
        sounds,
        blasts,
        impacts,
        muted,
        eliminated,
        recovered,
        receivedBlasts,
        prompt,
        confirmed,
        refill,
      }
    })
    assert.deepEqual(result.cues, ['protected', 'head', 'body', 'kill'])
    for (const key of [
      'carbine',
      'voice-ffa',
      'sidearm',
      'buckshot',
      'longrifle',
      'grenade',
      'detonation',
      'flyby',
      'hull',
      'fall',
      'armor',
      'eliminate',
      'critical',
      'protected',
      'rack',
      'cycle',
    ])
      assert.ok(result.sounds.includes(key), 'Missing ' + key)
    assert.equal(result.sounds.filter(k => k === 'flyby').length, 1)
    assert.equal(result.blasts, 1)
    assert.equal(result.sounds.filter(k => k === 'detonation').length, 2)
    assert.equal(result.receivedBlasts, 1)
    assert.ok(result.eliminated && result.recovered, 'Grenade victim did not die and respawn cleanly')
    assert.match(result.prompt, /F\s+Pump ammo\s+\+3/)
    assert.match(result.confirmed, /Pump\s+\+3/)
    assert.ok(result.refill)
    assert.equal(result.impacts, 1)
    assert.ok(result.muted)
    const lines = await page.evaluate(async () => {
      const root = '/src/'
      const { ArenaAudio } = (await import(root + 'audio.ts')) as typeof import('../src/audio.ts')
      const { call } = (await import(root + 'announcer.ts')) as typeof import('../src/announcer.ts')
      const { Match } = (await import(root + 'game.ts')) as typeof import('../src/game.ts')
      const { sounds } = Reflect.get(window, 'probe') as { sounds: string[] }
      const start = sounds.length
      const audio = new ArenaAudio()
      const { state } = new Match([{ name: 'Host', id: 'one', bot: false }], {
        map: 'storm',
        mode: 'holdout',
      })
      const me = state.players[0]
      const update = (level = 85) => audio.update(state, me, 0, true, level)
      update()
      update()
      call(state, 'revenge', 2, me.id)
      update(0)
      update()
      call(state, 'warden', 5)
      update()
      state.winner = 'blue'
      update()
      update()
      audio.stop()
      return sounds.slice(start).filter(name => name.startsWith('voice-'))
    })
    assert.deepEqual(lines, ['voice-holdout', 'voice-warden', 'voice-complete'])
    const raid = await page.evaluate(async () => {
      const root = '/src/'
      const { ArenaAudio } = (await import(root + 'audio.ts')) as typeof import('../src/audio.ts')
      const { Match } = (await import(root + 'game.ts')) as typeof import('../src/game.ts')
      const { sounds } = Reflect.get(window, 'probe') as { sounds: string[] }
      const start = sounds.length
      const audio = new ArenaAudio()
      const { state } = new Match([{ name: 'Host', id: 'one', bot: false }], {
        map: 'storm',
        mode: 'holdout',
      })
      const me = state.players[0],
        wave = state.wave!
      wave.startsAt = 0
      const frame = (time: number) => {
        state.time = time
        audio.update(state, me, 0, true)
        audio.update(state, me, 0, true)
      }
      frame(6.5)
      wave.shout = { x: me.x + 3, y: 1.6, z: me.z, clip: 'raid-mark', at: 6.94 }
      wave.inbound = { x: 0, y: 0, z: 0, at: 7.92, since: 7, gate: 0 }
      frame(7)
      wave.inbound = undefined
      me.breakTime = me.hurtTime = 8
      me.overshield = 0
      frame(8)
      me.overshield = 2
      frame(10.3)
      me.overshield = 7
      frame(10.425)
      me.overshield = 3
      me.hurtTime = 10.5
      frame(10.5)
      me.overshield = 5
      frame(12.8)
      me.overshield = 100
      frame(15.18)
      wave.shout = { ...wave.shout, at: 13, clip: 'raid-push' }
      wave.inbound = { x: 0, y: 0, z: 0, at: 16.91, since: 15.99, gate: 1 }
      frame(16)
      const { transport } = (await import(root + 'insertions.ts')) as typeof import('../src/insertions.ts')
      const { windup } = (await import(root + 'equipment.ts')) as typeof import('../src/equipment.ts')
      const { armRaider } = (await import(root + 'holdout.ts')) as typeof import('../src/holdout.ts')
      const soldier = { ...me, id: 'raid0', team: 'red' as const, x: me.x + 4 }
      armRaider(soldier, 'heavy', 1)
      state.players.push(soldier)
      wave.transport = transport('storm', 3, 0, 17, 0)
      frame(17)
      Object.assign(soldier.raider!, { action: 'throw', until: 18 + windup })
      frame(18)
      soldier.raider!.guardHit = 18.6
      frame(18.6)
      soldier.raider!.plateTime = 18.92
      frame(18.92)
      wave.smoke = [{ id: -1, time: 20, x: me.x + 7, y: me.y, z: me.z }]
      frame(20)
      frame(wave.transport.leave)
      audio.stop()
      return sounds.slice(start).filter(name => /^(entry|raid|layer|tac)-/.test(name))
    })
    assert.deepEqual(raid, [
      'raid-mark',
      'entry-lift',
      'layer-break',
      'layer-charge',
      'layer-charge',
      'layer-full',
      'entry-boat',
      'tac-rotor',
      'tac-pin',
      'tac-steel',
      'tac-plate',
      'tac-hiss',
      'tac-flyby',
    ])
    console.log(
      'Holdout audio passed charge interruption, stale orders, both approaches and repeated snapshots.',
    )
    console.log(
      'Announcer opening, independent mute, priority override, result and snapshot deduplication passed.',
    )
    const cues = await page.evaluate(async () => {
      const root = '/src/'
      const { ArenaAudio } = (await import(root + 'audio.ts')) as typeof import('../src/audio.ts')
      const { Match } = (await import(root + 'game.ts')) as typeof import('../src/game.ts')
      const { sounds, loops } = Reflect.get(window, 'probe') as {
        sounds: string[]
        loops: Set<AudioBufferSourceNode>
      }
      const start = sounds.length
      const { mapIds, holdoutIds } = (await import(
        root + 'maps/index.ts'
      )) as typeof import('../src/maps/index.ts')
      for (const map of [...mapIds, ...holdoutIds]) {
        const { state } = new Match([{ name: 'Player', id: 'one', bot: false }], {
          map,
          mode: holdoutIds.includes(map) ? 'holdout' : 'ffa',
        })
        const me = state.players[0],
          audio = new ArenaAudio()
        Object.assign(me, { x: 0, z: map === 'vault' ? -16 : 0, y: 0, hp: 100, material: 'metal' })
        state.time = map === 'vault' ? 4.04 : 1.1
        const frame = () => {
          audio.update(state, me, 0, true)
          const before = sounds.length
          audio.update(state, me, 0, true)
          if (sounds.length !== before) throw Error('Repeated ambient cue on ' + map)
        }
        frame()
        state.time = 12
        if (map === 'spillway') me.steps++
        frame()
        if (loops.size !== (map === 'vault' ? 0 : 1)) throw Error('Wrong loop count on ' + map)
        audio.update(state, me, 0, false)
        if (loops.size) throw Error('Ambient sound survived pause on ' + map)
        audio.stop()
      }
      return sounds.slice(start)
    })
    for (const clip of [
      'alarm',
      'sluice',
      'current',
      'splash',
      'freight',
      'dynamo',
      'summit',
      'storm',
      'desert',
      'subway',
      'atrium',
    ])
      assert.equal(cues.filter(s => s === clip).length, 1, 'Expected one ' + clip)
    console.log('Ambient loops, alarm, warning horn, flooded steps, snapshot deduplication and pause passed.')
    await checkMix(page)
    assert.deepEqual(errors, [])
    console.log(
      'Combat passed with all five weapons, four hit cues, near miss, single-volley impact, brass, body contact, grenade death, respawn and ammo recovery.',
    )
  } finally {
    await page.close()
    await server.close()
  }
}

// Check actual stereo samples as well as event selection. Each fresh module
// binds its mixer to a silent offline destination in this disposable page.
async function checkMix(page: Page) {
  const [full, half, silent] = await page.evaluate(async () => {
    const root = '/src/'
    const { Match } = (await import(root + 'game.ts')) as typeof import('../src/game.ts')
    const m = new Match(
      Array.from({ length: 6 }, (_, i) => ({ id: 'p' + i, name: 'Player ' + i, bot: false })),
      { map: 'vault', mode: 'ffa' },
    )
    const s = m.state,
      me = s.players[0]
    Object.assign(me, { x: 0, y: 0, z: 0 })
    s.blasts = s.players.map((_, i) => ({
      x: Math.cos((i * Math.PI) / 3) * 1.45,
      z: Math.sin((i * Math.PI) / 3) * 1.45,
      y: 0.25,
      time: 0,
      id: i + 1,
    }))
    const peaks: number[] = []
    for (const vol of [100, 50, 0]) {
      const ctx = new OfflineAudioContext(2, 48000 * 2, 48000)
      // OfflineAudioContext only enters the running state during rendering.
      // The game needs to schedule all its sources before that first block.
      Object.defineProperties(ctx, { state: { value: 'running' }, resume: { value: async () => {} } })
      Object.assign(window, {
        AudioContext: function () {
          return ctx
        },
      })
      const { ArenaAudio, soundOn, soundFiles } = (await import(
        root + 'audio.ts?mix=' + vol
      )) as typeof import('../src/audio.ts')
      const probe = Reflect.get(window, 'probe') as { decoded: number; sounds: string[] }
      const start = probe.decoded,
        before = probe.sounds.length
      soundOn(vol)
      for (let i = 0; i < 200 && probe.decoded - start < soundFiles.length; i++)
        await new Promise(r => setTimeout(r, 20))
      if (probe.decoded - start !== soundFiles.length) throw Error('Missing offline audio')
      const audio = new ArenaAudio()
      let seed = 145
      Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
      audio.update(s, me, 0, true)
      audio.update(s, me, 0, true)
      if (probe.sounds.slice(before).filter(k => k === 'detonation').length !== 6)
        throw Error('Expected six blasts')
      const mix = await ctx.startRendering()
      let peak = 0
      for (let ch = 0; ch < mix.numberOfChannels; ch++)
        for (const v of mix.getChannelData(ch)) peak = Math.max(peak, Math.abs(v))
      peaks.push(peak)
    }
    return peaks
  })
  assert.ok(full > 0.45 && full < 0.96, 'Overlapping blast peak ' + full)
  assert.ok(Math.abs(half / full - 0.5) < 0.001)
  assert.equal(silent, 0)
  console.log('Stereo mix passed with six simultaneous blasts at full, half and zero volume.')
}
