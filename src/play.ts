import { collisionPlan } from './insertions.ts'
import { ArenaAudio, soundOn } from './audio.ts'
import { spectatorTarget } from './holdout.ts'
import { clamp, type Body, type Stance } from './physics.ts'
import { body, GuestMotion } from './prediction.ts'
import { carrying, idle, weaponOf, weapons, type Command, type State } from './rules.ts'
import { get, Hud } from './hud.ts'
import type { Match } from './game.ts'
import type { Room } from './room.ts'
import { defaultMotion, PresentationClock } from './motion.ts'
import { View } from './view.ts'

const canvas = get('world') as HTMLCanvasElement
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const motionLevel = (key: keyof typeof defaultMotion) =>
  clamp(Number(localStorage[key] ?? (reduced ? 0 : defaultMotion[key])), 0, 100)
export const config = {
  shake: motionLevel('shake'),
  bob: motionLevel('bob'),
  sway: motionLevel('sway'),
  sensitivity: Number(localStorage.sensitivity || 5),
  volume: Number(localStorage.volume ?? 60),
  announcer: clamp(Number(localStorage.announcer ?? 85), 0, 100),
  fov: Number(localStorage.fov || 78),
}

let view: View
export function prepare(s: State) {
  view ??= new View(canvas)
  view.setup(s)
}

export class Play {
  room?: Room
  match?: Match
  state: State
  id: string
  private hud = new Hud()
  private audio = new ArenaAudio()
  private active = false
  private ended = false
  private input = idle()
  private shownDrop = 0
  private pose: Stance = 'stand'
  private pos: Body
  private keys = new Set<string>()
  private events = new AbortController()
  private raf = 0
  private timer = 0
  private last = performance.now()
  private elapsed = 0
  private broadcastTime = 0
  private sendTime = 0
  private lastPacket = new Map<string, number>()
  private tap = false
  private watching?: string
  private life = 0
  private prediction = new GuestMotion()
  private clock = new PresentationClock()
  private finish: (s: State) => void

  constructor(
    state: State,
    room: Room | undefined,
    match: Match | undefined,
    pause: () => void,
    finish: (s: State) => void,
  ) {
    this.state = state
    this.room = room
    this.match = match
    if (match && room) room.start(match)
    this.finish = finish
    this.id = room?.id ?? 'host'
    this.pos = body(this.me)
    this.resetBody()
    get('home').hidden = true
    canvas.hidden = false
    get('hud').hidden = false
    const options = { signal: this.events.signal }
    const paused = () => {
      if (this.ended) return
      this.stopInput()
      pause()
    }
    document.addEventListener(
      'pointerlockchange',
      () => {
        if (document.pointerLockElement === canvas) {
          this.active = true
          this.match?.ready(this.id)
        } else if (this.active) paused()
      },
      options,
    )
    document.addEventListener('pointerlockerror', paused, options)
    window.addEventListener(
      'blur',
      () => {
        if (this.active) document.exitPointerLock()
      },
      options,
    )
    document.addEventListener(
      'mousemove',
      e => {
        if (!this.active || !this.me.hp) return
        const zoom = weapons[weaponOf(this.me).key].zoom
        const scale = (config.sensitivity * 0.00042) / (1 + view.zoom * (zoom - 1))
        this.input.yaw -= e.movementX * scale
        this.input.pitch = clamp(this.input.pitch - e.movementY * scale, -1.48, 1.48)
      },
      options,
    )
    canvas.addEventListener('contextmenu', e => e.preventDefault(), options)
    document.addEventListener(
      'mousedown',
      e => {
        if (!this.active || !this.me.hp) return
        if (e.button === 0) this.tap = this.input.shoot = true
        if (e.button === 2) this.input.aim = true
      },
      options,
    )
    document.addEventListener(
      'mouseup',
      e => {
        if (e.button === 0) this.input.shoot = false
        if (e.button === 2) this.input.aim = false
      },
      options,
    )
    document.addEventListener(
      'wheel',
      e => {
        if (!this.active || !this.me.hp || !e.deltaY) return
        e.preventDefault()
        this.swap()
      },
      { ...options, passive: false },
    )
    document.addEventListener(
      'keydown',
      e => {
        if (!this.active) return
        if (e.code === 'Escape') {
          e.preventDefault()
          document.exitPointerLock()
          return
        }
        if (
          [
            'Tab',
            'Space',
            'KeyW',
            'KeyA',
            'KeyS',
            'KeyD',
            'KeyR',
            'KeyE',
            'KeyF',
            'KeyC',
            'KeyZ',
            'KeyQ',
            'Digit1',
            'Digit2',
          ].includes(e.code)
        )
          e.preventDefault()
        this.keys.add(e.code)
        if (!e.repeat && e.code === 'Space' && this.me.eliminated)
          this.watching = spectatorTarget(this.state, this.me, this.watching, true)?.id
        if (e.repeat || !this.me.hp) return
        switch (e.code) {
          case 'KeyR':
            this.input.reload = true
            break
          case 'KeyF':
            this.input.pickup = true
            // A new snapshot can arrive between drawing the prompt and F.
            // Let the host validate only the gun we actually showed.
            this.input.pickupId = this.shownDrop
            break
          case 'Digit1':
            this.input.select = 0
            break
          case 'Digit2':
            this.input.select = 1
            break
          case 'KeyC':
            this.pose = this.pose === 'crouch' ? 'stand' : 'crouch'
            break
          case 'KeyZ':
            this.pose = this.pose === 'prone' ? 'stand' : 'prone'
            break
          case 'Space':
            if (this.pose !== 'stand') this.pose = 'stand'
            else this.input.jump = this.prediction.jump = true
            break
        }
      },
      options,
    )
    document.addEventListener('keyup', e => this.keys.delete(e.code), options)
    this.timer = window.setInterval(() => this.update(), 1000 / 60)
    let then = performance.now()
    const frame = (now: number) => {
      if (this.ended) return
      this.draw(clamp((now - then) / 1000, 0, 0.08))
      then = now
      this.raf = requestAnimationFrame(frame)
    }
    this.raf = requestAnimationFrame(frame)
  }
  get me() {
    return this.state.players.find(p => p.id === this.id)!
  }
  receive(id: string, c: Command, life: number) {
    const p = this.state.players.find(q => q.id === id)
    if (!p?.hp || p.bot || !this.match || p.spawnTime !== life) return
    this.lastPacket.set(id, performance.now())
    this.match.ready(id)
    this.match.input(id, c)
  }
  private swap() {
    this.input.select = this.me.active === 0 ? 1 : 0
  }
  private resetBody() {
    const p = this.me
    this.life = p.spawnTime
    this.shownDrop = 0
    this.pos = body(p)
    this.prediction.reset()
    this.pose = p.stance
    this.input = { ...idle(), yaw: p.yaw, pitch: p.pitch, stance: p.stance }
    this.tap = false
  }
  resume() {
    soundOn(config.volume)
    const result = canvas.requestPointerLock()
    result?.catch(() => {
      /* pointerlockerror reopens the menu */
    })
  }
  private stopInput() {
    this.active = false
    this.prediction.jump = false
    this.keys.clear()
    this.input = { ...idle(), yaw: this.input.yaw, pitch: this.input.pitch, stance: this.pose }
    this.tap = false
    this.audio.stop()
    this.room?.send(this.input, this.life)
  }
  dispose() {
    this.ended = true
    this.events.abort()
    this.audio.stop()
    clearInterval(this.timer)
    cancelAnimationFrame(this.raf)
    if (document.pointerLockElement === canvas) document.exitPointerLock()
    get('hud').hidden = canvas.hidden = true
    get('home').hidden = false
  }
  private consume() {
    const c = this.input
    this.tap = c.reload = c.pickup = c.jump = false
    delete c.pickupId
    c.select = -1
  }
  private update() {
    const now = performance.now()
    const dt = Math.min((now - this.last) / 1000, 0.15)
    this.last = now
    if (this.ended || (!this.active && !this.room)) return
    if (this.life !== this.me.spawnTime) this.resetBody()
    const key = (code: string) => Number(this.keys.has(code))
    const c = this.input
    c.forward = key('KeyW') - key('KeyS')
    c.right = key('KeyD') - key('KeyA')
    c.lean = key('KeyE') - key('KeyQ')
    c.sprint = !!(key('ShiftLeft') || key('ShiftRight'))
    c.stance = this.pose
    if (this.match) {
      // Stop stale remote movement if a tab or data channel stalls.
      for (const [id, time] of this.lastPacket)
        if (now - time > 500) {
          this.match.releaseHeld(id)
          this.lastPacket.delete(id)
        }
      this.elapsed += dt
      while (this.elapsed >= 1 / 60) {
        if (this.me.hp) this.match.input(this.id, { ...this.input, shoot: this.input.shoot || this.tap })
        this.match.tick(1 / 60)
        if (this.life !== this.me.spawnTime) this.resetBody()
        this.consume()
        this.elapsed -= 1 / 60
      }
      if (this.room && (now - this.broadcastTime >= 49 || this.state.winner)) {
        this.room.broadcast(this.state)
        this.broadcastTime = now
      }
    } else if (this.active && this.me.hp) {
      if (!this.state.waiting.length)
        this.prediction.update(
          collisionPlan(this.state),
          this.pos,
          this.me,
          c,
          this.state.time,
          dt,
          carrying(this.state, this.me),
        )
      const send = now - this.sendTime >= 32 || c.reload || c.pickup || c.jump || c.select !== -1 || this.tap
      if (send && this.room?.send({ ...c, shoot: c.shoot || this.tap }, this.life)) {
        this.sendTime = now
        this.consume()
      }
    }
    const watch = spectatorTarget(this.state, this.me, this.watching)
    this.watching = watch?.id
    this.audio.update(
      this.state,
      watch ?? this.me,
      watch?.yaw ?? c.yaw,
      this.active && !!config.volume,
      config.announcer,
      this.me,
    )
    if (this.state.winner) {
      this.ended = true
      clearInterval(this.timer)
      // Let the winning report and confirmation decay into the scoreboard.
      if (document.pointerLockElement === canvas) document.exitPointerLock()
      this.finish(this.state)
    }
  }
  private draw(dt: number) {
    const me = this.me
    if (this.life !== me.spawnTime) this.resetBody()
    if (this.match || this.state.waiting.length || !me.hp || !this.active) {
      this.pos = body(me)
      if (!this.match) this.prediction.reset()
    }
    const state =
      this.match || this.state.waiting.length || this.ended
        ? this.state
        : { ...this.state, time: this.clock.frame(this.state.time, dt) }
    const watch = spectatorTarget(state, me, this.watching)
    view.draw(
      state,
      watch ?? me,
      watch ? body(watch) : this.pos,
      watch?.yaw ?? this.input.yaw,
      watch?.pitch ?? this.input.pitch,
      !watch && this.input.aim,
      dt,
      config.fov,
      config,
      this.active && config.volume > 0
        ? (name, at, material) =>
            this.audio.contact(name, at, material, this.state, watch ?? me, watch?.yaw ?? this.input.yaw)
        : undefined,
    )
    this.shownDrop = this.hud.draw(
      view,
      state,
      watch ?? me,
      watch?.yaw ?? this.input.yaw,
      this.keys.has('Tab'),
      me,
      watch ?? this.pos,
    )
  }
}
