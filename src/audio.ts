import { chargeDelay, overshieldMax } from './holdout.ts'
import { squadSounds } from './raids.ts'
import { windup } from './equipment.ts'
import { inCurrent } from './cycles.ts'
import { Commentary, voiceKeys, type Call } from './announcer.ts'
import { ambience, alertAt, type Ambience } from './soundscape.ts'
import { collisionPlan } from './insertions.ts'
import type { Plan, Position, Surface } from './maps/plan.ts'
import { along, clamp, eyeOf, gap, visible } from './physics.ts'
import { closestPass, distanceGain, reflections, reportMix, stepMix, occludedGain } from './acoustics.ts'
import { hostile, weapons, type Player, type Shot, type State } from './rules.ts'

const takes = { concrete: 5, metal: 3, wood: 4, gravel: 5, crawl: 3 }
const clips = Object.entries(takes).flatMap(([key, count]) =>
  Array.from({ length: count }, (_, i) => key + i),
)
const hitSounds = { body: 'armor', head: 'critical', kill: 'eliminate', protected: 'protected' }
const materials = { concrete: 'cement', wood: 'splinter', gravel: 'soil', metal: 'steel' }
export const soundFiles = [
  'equip',
  'reload',
  'detonation',
  'flyby',
  'ping',
  'hull',
  'webbing',
  'land',
  'rack',
  'cycle',
  'fall',
  'farshot',
  'freight',
  'summit',
  'dynamo',
  'current',
  'splash',
  'sluice',
  'alarm',
  'atrium',
  'subway',
  'storm',
  'desert',
  'layer-break',
  'layer-charge',
  'layer-full',
  'entry-train',
  'entry-stone',
  'entry-lift',
  'entry-boat',
  'tac-flyby',
  'tac-rotor',
  'tac-pin',
  'tac-hiss',
  'tac-steel',
  'tac-plate',
  ...squadSounds,
  ...voiceKeys.map(k => 'voice-' + k),
  ...Object.values(weapons).map(w => w.sound),
  ...Object.values(materials),
  ...Object.values(hitSounds),
  ...clips,
]

// A long cloth scrape can have more energy than a hard, short heel strike
// even with a lower peak. Match the mono takes once, before stance falloff.
export function stepTrim(samples: Float32Array, shuffle: boolean) {
  let power = 0
  for (const sample of samples) power += sample * sample
  if (!power) return 0
  const rms = Math.sqrt(power / samples.length)
  return Math.min(1.3, (shuffle ? 0.0225 : 0.0295) / rms)
}

export function panFrom(me: Position, yaw: number, source: Position) {
  const dx = source.x - me.x,
    dz = source.z - me.z
  return (0.9 * (Math.cos(yaw) * dx - Math.sin(yaw) * dz)) / Math.max(0.8, Math.hypot(dx, dz))
}

export class Variations {
  private last = new Map<string, number>()
  choose(material: Surface | 'crawl', id: string, rng = Math.random) {
    const count = takes[material],
      key = id + '/' + material
    const prev = this.last.get(key)
    let n = Math.floor(rng() * (prev === undefined ? count : count - 1))
    if (prev !== undefined && n >= prev) n++
    this.last.set(key, n)
    return material + n
  }
}

type Previous = Pick<
  Player,
  | 'steps'
  | 'reload'
  | 'hitTime'
  | 'hurtTime'
  | 'active'
  | 'pickupCount'
  | 'spawnTime'
  | 'takeoffTime'
  | 'landTime'
  | 'hp'
  | 'sprinting'
  | 'overshield'
  | 'breakTime'
>
type Spatial = {
  pan?: number
  panEnd?: number
  rate?: number
  blocked?: boolean
  delay?: number
  wet?: number
}
let context: AudioContext | undefined
let master: DynamicsCompressorNode
let output: GainNode
// Keep a little over 1 dB of headroom even when volleys overlap. Apply
// the user's setting after compression so it preserves the same mix.
const outputLevel = (percent: number) => clamp(percent / 100, 0, 1) * 0.88
const buffers = new Map<string, AudioBuffer>()
const trims = new Map<string, number>()
const loading = new Map<string, Promise<ArrayBuffer | undefined>>()
const decoding = new Map<string, Promise<void>>()
// The single-file build supplies data URLs so file:// needs no asset server.
declare const __PACKED_SOUNDS__: Record<string, string> | undefined
const embedded = typeof __PACKED_SOUNDS__ === 'undefined' ? undefined : __PACKED_SOUNDS__
// Fetch while the map is being chosen. Create and resume Web Audio only
// from Enter/Resume, and never play sound in a lobby or an inactive tab.
export function warmSounds() {
  if (!window.AudioContext || context || loading.size) return
  for (const name of soundFiles)
    loading.set(
      name,
      fetch(embedded?.[name] ?? import.meta.env.BASE_URL + 'audio/' + name + '.wav')
        .then(r => (r.ok ? r.arrayBuffer() : undefined))
        .catch(() => undefined),
    )
}

export function volume(percent: number) {
  if (context) output.gain.setTargetAtTime(outputLevel(percent), context.currentTime, 0.016)
}
export function soundOn(percent: number) {
  if (!window.AudioContext) return
  if (!context) {
    warmSounds()
    const ctx = (context = new AudioContext({ latencyHint: 'interactive' }))
    master = ctx.createDynamicsCompressor()
    master.threshold.value = -8
    master.knee.value = 6
    master.ratio.value = 9
    master.attack.value = 0.002
    master.release.value = 0.11
    output = ctx.createGain()
    output.gain.value = outputLevel(percent)
    master.connect(output).connect(ctx.destination)
    for (const [name, request] of loading) {
      const task = request
        .then(async data => {
          if (!data) throw new Error('missing clip')
          const buffer = await ctx.decodeAudioData(data)
          if (clips.includes(name))
            trims.set(name, stepTrim(buffer.getChannelData(0), name.startsWith('crawl')))
          buffers.set(name, buffer)
        })
        .catch(() => console.warn('Unavailable effect', name))
        .finally(() => decoding.delete(name))
      decoding.set(name, task)
    }
    loading.clear()
  }
  volume(percent)
  void context.resume().catch(() => {})
}

// Three diffuse, filtered returns share one bus. Only recorded clips feed it.
// Refresh the preset when the listener moves into or out of an underpass.
class RoomTone {
  input: GainNode
  private taps: { delay: DelayNode; loop: GainNode; wet: GainNode; filter: BiquadFilterNode }[] = []
  private current = 0
  constructor(ctx: AudioContext) {
    this.input = ctx.createGain()
    for (const pan of [-0.64, 0.52, 0.08]) {
      const delay = ctx.createDelay(0.5),
        filter = ctx.createBiquadFilter(),
        loop = ctx.createGain(),
        wet = ctx.createGain()
      const stereo = ctx.createStereoPanner()
      stereo.pan.value = pan
      filter.type = 'lowpass'
      this.input.connect(delay).connect(filter)
      filter.connect(loop).connect(delay)
      filter.connect(stereo).connect(wet).connect(master)
      this.taps.push({ delay, loop, wet, filter })
    }
  }
  set(plan: Plan, eye: Position) {
    const profile = reflections(plan, eye)
    if (profile.delay === this.current) return
    this.current = profile.delay
    this.taps.forEach(({ delay, filter, loop, wet }, i) => {
      delay.delayTime.value = profile.delay * [0.72, 1.07, 1.57][i]
      filter.frequency.value = profile.cutoff * (1 - i * 0.16)
      loop.gain.value = profile.feedback * (1 - i * 0.13)
      wet.gain.value = profile.wet * (0.69 - i * 0.13)
    })
  }
  close() {
    this.input.disconnect()
    for (const tap of this.taps) {
      tap.wet.disconnect()
      tap.loop.disconnect()
    }
  }
}

export class ArenaAudio {
  private commentary = new Commentary()
  private speaking?: { source: AudioBufferSourceNode; end: number; priority: number }
  private aside?: Call
  private prev = new Map<string, Previous>()
  private heard = new Set<number>()
  private cursor = 0
  private takes = new Variations()
  private voices = new Set<AudioBufferSourceNode>()
  private room?: RoomTone
  private generation = 0
  private rustleAfter = 0
  private warning = -1
  private lastShout = -1
  private lastEquipment = -1
  private lastPing = -1
  private lastGate = -1
  private gateAt = -10
  private speaker?: AudioBufferSourceNode
  private charging?: AudioBufferSourceNode
  private chargeAt = -1
  private listening = ''
  private bed?: {
    clip: Ambience['clip']
    source: AudioBufferSourceNode
    gain: GainNode
    stereo: StereoPannerNode
  }
  private silence() {
    if (!this.bed) return
    const { source, gain, stereo } = this.bed
    source.stop()
    source.disconnect()
    gain.disconnect()
    stereo.disconnect()
    this.bed = undefined
  }
  private hush() {
    this.speaking?.source.stop()
    this.speaking = this.aside = undefined
    this.commentary.consume()
  }
  private narrate(s: State, me: Player, enabled: boolean, level: number) {
    const next: Call | undefined = this.commentary.poll(s, me, enabled && level > 0)
    if (!context || !enabled || !level) return this.hush()
    if (context.state !== 'running') return
    const now = context.currentTime
    if (this.speaking && now < this.speaking.end) {
      if (!next || (next.priority < 9 && (next.priority < 4 || next.priority <= this.speaking.priority)))
        return
      this.speaking.source.stop()
    }
    const cue = next ?? this.aside
    if (!cue) return
    const buffer = buffers.get('voice-' + cue.key)
    if (!buffer) return
    this.commentary.consume()
    const source = context.createBufferSource()
    const gain = context.createGain()
    source.buffer = buffer
    gain.gain.value = 0.72 * clamp(level / 100, 0, 1)
    source.connect(gain).connect(master)
    source.start(now)
    this.speaking = { source, end: now + buffer.duration + 0.15, priority: cue.priority }
    this.aside = cue.follow ? { ...cue, key: cue.follow, follow: undefined, priority: 0 } : undefined
  }
  private environment(s: State, p: Player, yaw: number) {
    if (!context || context.state !== 'running' || s.winner || s.waiting.length) return this.silence()
    const cue = alertAt(s.map, s.time, p)
    if (cue && cue.cycle !== this.warning) {
      this.warning = cue.cycle
      this.play(cue.clip, cue.gain, { pan: panFrom(p, yaw, cue.at) * 0.74, wet: 0.42 })
    }
    const sound = ambience(s.map, s.time, p)
    if (!sound) return this.silence()
    const { clip, at } = sound
    if (this.bed?.clip !== clip) {
      this.silence()
      const buffer = buffers.get(clip)
      if (!buffer) return
      const source = context.createBufferSource(),
        gain = context.createGain(),
        stereo = context.createStereoPanner()
      source.buffer = buffer
      source.loop = true
      gain.gain.value = 0
      source.connect(gain).connect(stereo).connect(master)
      source.start(0, s.time % buffer.duration)
      this.bed = { clip, source, gain, stereo }
    }
    const now = context.currentTime
    this.bed.gain.gain.setTargetAtTime(sound.gain, now, 0.105)
    this.bed.stereo.pan.setTargetAtTime(at ? panFrom(p, yaw, at) * 0.61 : 0, now, 0.072)
  }
  private play(
    name: string,
    gain: number,
    { pan = 0, panEnd, rate = 1, blocked = false, delay = 0, wet = 0 }: Spatial = {},
  ) {
    const buffer = buffers.get(name)
    if (!context || gain < 0.001) return
    if (!buffer) {
      // A fast first tap can precede decode. Discard late or paused cues.
      const generation = this.generation,
        requested = performance.now()
      decoding.get(name)?.then(() => {
        const age = (performance.now() - requested) / 1000
        if (this.generation === generation && age < 0.12 && buffers.has(name))
          this.play(name, gain, { pan, panEnd, rate, blocked, delay: Math.max(0, delay - age), wet })
      })
      return
    }
    if (context.state !== 'running') return
    if (this.voices.size >= 96) {
      // Keep space for close reports and confirmations during a busy volley.
      if (gain < 0.18) return
      const oldest = this.voices.values().next().value
      if (oldest) {
        oldest.stop()
        this.voices.delete(oldest)
      }
    }
    const src = context.createBufferSource(),
      level = context.createGain()
    src.buffer = buffer
    src.playbackRate.value = rate
    level.gain.value = gain * (trims.get(name) ?? 1) * (blocked ? occludedGain : 1)
    let tail: AudioNode = src
    if (blocked) {
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 1250
      tail = tail.connect(filter)
    }
    if (pan || panEnd !== undefined) {
      const stereo = context.createStereoPanner()
      stereo.pan.value = pan
      if (panEnd !== undefined) {
        const begin = context.currentTime + delay
        stereo.pan.setValueAtTime(pan, begin)
        stereo.pan.linearRampToValueAtTime(panEnd, begin + 0.086)
        src.playbackRate.setValueAtTime(rate, begin)
        src.playbackRate.exponentialRampToValueAtTime(rate * 0.76, begin + 0.11)
      }
      tail = tail.connect(stereo)
    }
    tail.connect(level).connect(master)
    if (wet > 0 && this.room) {
      const send = context.createGain()
      send.gain.value = wet
      level.connect(send).connect(this.room.input)
    }
    this.voices.add(src)
    src.onended = () => this.voices.delete(src)
    src.start(context.currentTime + delay)
    return src
  }

  // Resolve each event once from its host timestamp, even if a guest
  // renders the same pending pose or transport for several frames.
  private equipment(s: State, eye: Position, yaw: number, active: boolean) {
    const previous = this.lastEquipment
    this.lastEquipment = Math.max(previous, s.time)
    if (!active || !s.wave) return
    const fresh = (at?: number) =>
      at !== undefined && at > previous && at <= s.time + 0.001 && s.time - at < 0.39
    const effect = (name: string, p: Position, level: number, radius: number) => {
      this.play(name, level * distanceGain(gap(eye, p), radius), { pan: panFrom(eye, yaw, p), wet: 0.38 })
    }
    const v = s.wave.transport
    if (v) {
      const at = v.points[1]
      if (fresh(v.time)) {
        const key = { air: 'tac-rotor', train: 'entry-train', boat: 'entry-boat', rappel: 'entry-stone' }[
          v.kind
        ]
        this.play(key, 0.24 + 0.18 * distanceGain(gap(eye, at), 56), { pan: panFrom(eye, yaw, at), wet: 0.5 })
      }
      if ((v.kind === 'air' || v.kind === 'train') && fresh(v.leave)) effect('tac-flyby', at, 0.34, 97)
    }
    for (const p of s.players) {
      const r = p.raider
      if (!r) continue
      if (r.action === 'throw' && r.until && fresh(r.until - windup)) effect('tac-pin', p, 0.62, 46)
      if (fresh(r.plateTime)) effect('tac-plate', p, 0.59, 57)
      else if (fresh(r.guardHit) && s.time - this.lastPing > 0.18) {
        effect('tac-steel', p, 0.36, 43)
        this.lastPing = s.time
      }
    }
    for (const c of s.wave.smoke ?? []) if (fresh(c.time)) effect('tac-hiss', c, 0.56, 39)
  }
  // The host supplies a single time-stamped call and a short entrance cue.
  // Listen from the spectated body. Never replay stale calls on resume.
  private holdout(plan: Plan, s: State, me: Player, eye: Position, yaw: number, active: boolean) {
    const { shout, inbound } = s.wave!
    const playing = active && !s.winner && !s.waiting.length
    this.equipment(s, eye, yaw, playing)
    if (!playing) {
      this.speaker?.stop()
      this.speaker = undefined
    }
    if (shout && shout.at > this.lastShout) {
      this.lastShout = shout.at
      if (playing && s.time - shout.at < 0.45) {
        const duck = context && this.speaking && this.speaking.end > context.currentTime ? 0.45 : 1
        const gain = 0.73 * duck * distanceGain(gap(eye, shout), 68)
        if (gain > 0.025) {
          this.speaker?.stop()
          this.speaker = this.play(shout.clip, gain, {
            pan: panFrom(me, yaw, shout),
            blocked: !visible(plan, eye, shout),
            wet: 0.34,
          })
        }
      }
    }
    if (
      inbound &&
      inbound.since > this.gateAt &&
      (inbound.gate !== this.lastGate || inbound.since - this.gateAt > 7)
    ) {
      this.lastGate = inbound.gate
      this.gateAt = inbound.since
      if (playing && s.time - inbound.since < 0.38) {
        const gate = plan.front!.gates[inbound.gate]
        this.play('entry-' + gate.cue, 0.23 + 0.17 * distanceGain(gap(me, gate.mouth), 50), {
          pan: panFrom(me, yaw, gate.mouth),
          rate: 0.97 + Math.random() * 0.06,
          wet: 0.61,
        })
      }
    }
    const prev = this.prev.get(me.id)
    const changed = this.listening !== me.id || !prev || me.spawnTime !== prev.spawnTime
    this.listening = me.id
    const level = me.overshield
    if (
      !playing ||
      changed ||
      !me.hp ||
      level === undefined ||
      level >= overshieldMax ||
      me.hurtTime !== prev.hurtTime
    ) {
      this.charging?.stop()
      this.charging = undefined
      this.chargeAt = -1
    }
    if (!playing || changed || level === undefined || prev.overshield === undefined || s.wave!.startsAt)
      return
    if (me.breakTime !== undefined && me.breakTime !== prev.breakTime && s.time - me.breakTime < 0.35)
      this.play('layer-break', 0.44)
    if (!me.hp) return
    if (level === overshieldMax && prev.overshield < level) this.play('layer-full', 0.18)
    else if (
      this.chargeAt !== me.hurtTime &&
      level < overshieldMax - 8 &&
      level > prev.overshield &&
      s.time - me.hurtTime >= chargeDelay
    ) {
      this.chargeAt = me.hurtTime
      this.charging = this.play('layer-charge', 0.19)
    }
  }

  private shot(plan: Plan, s: State, me: Player, eye: Position, yaw: number, shot: Shot) {
    const { owner, weapon, origin, impacts } = shot
    const self = owner === me.id
    const dist = self ? 0 : gap(eye, origin)
    const mix = reportMix(dist)
    const blocked = !self && !visible(plan, eye, origin)
    const pan = self ? 0 : panFrom(eye, yaw, origin)
    const rate = 0.965 + Math.random() * 0.07
    const shooter = s.players.find(p => p.id === owner)
    const pass = !self && shooter && hostile(shooter, me) ? closestPass(plan, me, shot) : undefined
    const space = { pan, blocked, rate, delay: mix.seconds, wet: 1 }
    const level = { pistol: 0.49, rifle: 0.46, shotgun: 0.64, scout: 0.62, launcher: 0.61 }[weapon]
    this.play(weapons[weapon].sound, level * mix.near * (self ? 0.94 : pass ? 0.44 : 0.78), space)
    if (weapon !== 'launcher')
      this.play('farshot', 0.58 * mix.far, {
        ...space,
        wet: 0.27,
        rate: rate * (weapon === 'scout' ? 0.83 : 1),
      })
    if (weapon === 'scout' || weapon === 'shotgun') {
      this.play(weapon === 'shotgun' ? 'rack' : 'cycle', 0.32 * distanceGain(dist, 13), {
        ...space,
        wet: 0.32,
        delay: mix.seconds + (weapon === 'shotgun' ? 0.27 : 0.39),
      })
    }
    if (pass) {
      const closest = panFrom(eye, yaw, pass.point)
      // Pan in the direction of travel across the listener, with a quick
      // pitch drop as the shot recedes. Side passes stay on the same ear.
      const change = clamp((closest - pan) * 1.2, -0.8, 0.8)
      this.play('flyby', 0.69 * distanceGain(pass.distance, 2.24), {
        pan: clamp(closest - change * 0.75, -1, 1),
        panEnd: clamp(closest + change, -1, 1),
        delay: pass.travel / 790,
        rate: rate * 1.04,
        wet: 0.26,
      })
    }
    // One environmental sound per volley, at the closest actual strike.
    let best = 19,
      nearest
    for (const hit of impacts) {
      if (hit.target || hit.surface === 'sky') continue
      const distance = gap(eye, hit.at)
      if (distance < best) {
        best = distance
        nearest = hit
      }
    }
    if (!nearest) return
    const { at, normal, surface } = nearest
    if (surface === 'armor' || surface === 'protected' || surface === 'head' || surface === 'sky') return
    const v = { x: at.x - origin.x, y: at.y - origin.y, z: at.z - origin.z }
    const travel = gap(origin, at)
    const incidence = Math.abs(v.x * normal.x + v.y * normal.y + v.z * normal.z) / Math.max(0.001, travel)
    const ring = surface === 'metal' && (incidence < 0.43 || shot.id % 4 === 0)
    this.play(
      ring ? 'ping' : materials[surface],
      (surface === 'metal' ? 0.235 : 0.33) * distanceGain(best, 19),
      {
        pan: panFrom(eye, yaw, at),
        blocked: !visible(plan, eye, along(at, normal, 0.025)),
        rate: 0.89 + Math.random() * 0.22,
        delay: best / 343 + travel / 790,
        wet: 0.64,
      },
    )
  }

  // Called by the rendering simulation at first contact, never on every bounce.
  contact(name: 'hull' | 'fall', at: Position, material: Surface, s: State, me: Player, yaw: number) {
    const eye = eyeOf(me),
      dist = gap(eye, at)
    const shell = name === 'hull'
    const strength = shell ? (material === 'gravel' ? 0.018 : material === 'wood' ? 0.063 : 0.108) : 0.33
    this.play(name, strength * distanceGain(dist, shell ? 7 : 14), {
      pan: panFrom(eye, yaw, at),
      blocked: !visible(collisionPlan(s), eye, at),
      rate: 0.9 + Math.random() * 0.2,
      wet: 0.45,
    })
  }

  update(s: State, me: Player, yaw: number, active: boolean, announcer = 85, viewer = me) {
    const plan = collisionPlan(s),
      eye = eyeOf(me)
    // Spatial audio follows the camera. Personal medals stay with the viewer.
    this.narrate(s, viewer, active, announcer)
    if (s.wave) this.holdout(plan, s, me, eye, yaw, active)
    if (active && context) {
      this.room ??= new RoomTone(context)
      this.room.set(plan, eye)
      this.environment(s, me, yaw)
    } else this.silence()
    for (const shot of s.shots) {
      if (shot.id <= this.cursor) continue
      this.cursor = shot.id
      if (active && s.time - shot.time < 0.23) this.shot(plan, s, me, eye, yaw, shot)
    }
    for (const b of s.blasts) {
      if (active && !this.heard.has(b.id) && s.time - b.time < 0.28) {
        const dist = gap(eye, b)
        this.play('detonation', 0.88 * distanceGain(dist, 69), {
          pan: panFrom(eye, yaw, b),
          blocked: !visible(plan, eye, b),
          delay: dist / 343,
          wet: 1,
          rate: 0.93 + Math.random() * 0.12,
        })
      }
    }
    this.heard = new Set(s.blasts.map(b => b.id))
    for (const p of s.players) {
      const old = this.prev.get(p.id)
      const {
        steps,
        reload,
        hitTime,
        hurtTime,
        active: slot,
        pickupCount,
        spawnTime,
        takeoffTime,
        landTime,
        hp,
        sprinting,
      } = p
      this.prev.set(p.id, {
        steps,
        reload,
        hitTime,
        hurtTime,
        active: slot,
        pickupCount,
        spawnTime,
        takeoffTime,
        landTime,
        hp,
        sprinting,
        overshield: p.overshield,
        breakTime: p.breakTime,
      })
      if (!active || !old || p.spawnTime !== old.spawnTime) continue
      const self = p === me
      const pan = self ? 0 : panFrom(me, yaw, p)
      if (self && hitTime > old.hitTime) {
        const level = { body: 0.54, head: 0.48, kill: 0.58, protected: 0.48 }[p.feedback]
        this.play(hitSounds[p.feedback], level, { delay: 0.042 })
      }
      if (
        hurtTime > old.hurtTime &&
        p.wound !== 'blast' &&
        !s.shots.some(
          shot =>
            shot.owner === me.id && shot.time === hurtTime && shot.impacts.some(hit => hit.target === p.id),
        )
      ) {
        const dist = self ? 0 : gap(eye, eyeOf(p))
        this.play(p.wound === 'head' ? 'critical' : 'armor', 0.31 * distanceGain(dist, 11), {
          pan,
          rate: 0.73,
          blocked: !self && !visible(plan, eye, eyeOf(p)),
        })
      }
      if (!hp || !me.hp) continue
      if (self) {
        if (reload > old.reload) this.play('reload', 0.47)
        if (pickupCount > old.pickupCount || slot !== old.active) this.play('equip', 0.41)
        if (
          ((sprinting && !old.sprinting && p.moving) || takeoffTime > old.takeoffTime) &&
          s.time >= this.rustleAfter
        ) {
          this.rustleAfter = s.time + 0.55
          this.play('webbing', 0.117, { rate: 1.04 + Math.random() * 0.15 })
        }
      }
      if (steps <= old.steps) continue
      const { level: gain, blocked } = stepMix(plan, me, p)
      const rate = 0.94 + Math.random() * 0.12
      if (landTime > old.landTime && p.landSpeed > 1) {
        const weight = clamp((p.landSpeed - 1) / 10, 0, 1)
        const reach = 9 + weight * 13
        this.play('land', (0.07 + weight * 0.31) * distanceGain(gap(me, p), reach), {
          pan,
          blocked: !self && !visible(plan, eye, eyeOf(p)),
          rate: rate * (1.11 - weight * 0.36),
          wet: 0.55,
        })
      }
      if (gain <= 0.001) continue
      const wet = s.map === 'spillway' && inCurrent(s.time, p.x, p.z, p.y)
      if (wet)
        this.play('splash', gain * 0.48, {
          pan,
          rate: rate * (0.91 + 0.21 * Math.random()),
          blocked,
          wet: 0.18,
        })
      const surface = this.takes.choose(p.material, p.id)
      if (p.stepStance === 'prone') {
        this.play(this.takes.choose('crawl', p.id), gain, { pan, rate, blocked })
        this.play(surface, gain * 0.2, { pan, rate: rate * 0.74, blocked })
      } else
        this.play(surface, gain * (wet ? 0.53 : 1), {
          pan,
          blocked,
          rate: rate * (p.stepStance === 'crouch' ? 0.89 : 1),
          wet: 0.22,
        })
    }
  }
  stop() {
    this.hush()
    this.silence()
    this.generation++
    for (const s of this.voices) s.stop()
    this.voices.clear()
    this.room?.close()
    this.room = undefined
  }
}
