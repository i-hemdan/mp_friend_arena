import { angleDelta, clamp, gap, poses, type Body } from './physics.ts'
import type { Player, State } from './rules.ts'

export type MotionSettings = { bob: number; sway: number; shake: number }
export const defaultMotion: MotionSettings = { bob: 70, sway: 85, shake: 65 }

const damp = (value: number, goal: number, rate: number, dt: number) =>
  value + (goal - value) * (1 - Math.exp(-rate * dt))
export const landingWeight = (speed: number) => clamp((speed - 1.2) / 9.5, 0, 1)
export function compression(age: number, speed: number) {
  if (age < 0 || age > 0.38) return 0
  return landingWeight(speed) * Math.sin(age * 23) * Math.exp(-age * 11) * 1.85
}

// View-only motion. Camera rotation is limited to roll so the centre ray stays
// on target even when hit. All displacement decays in seconds, independent of FPS.
export class Motion {
  private yaw = 0
  private pitch = 0
  private lagX = 0
  private lagY = 0
  private strafe = 0
  private phase = 0
  private gait = 0
  private drift = 0
  private life = -1
  private airborne = 0
  sample(
    s: State,
    me: Player,
    pos: Body,
    yaw: number,
    pitch: number,
    zoom: number,
    dt: number,
    settings = defaultMotion,
  ) {
    const stride = me.sprinting ? 2.08 : poses[me.stance].stride
    const target = (me.steps + me.stepDistance / stride) * Math.PI
    if (this.life !== me.spawnTime) {
      this.yaw = yaw
      this.pitch = pitch
      this.life = me.spawnTime
      this.lagX = this.lagY = this.strafe = this.gait = this.airborne = this.drift = 0
      this.phase = target
    }
    const t = s.time,
      hip = 1 - zoom
    this.lagX = clamp(this.lagX + angleDelta(this.yaw, yaw), -0.36, 0.36) * Math.exp(-dt * 15)
    this.lagY = clamp(this.lagY + pitch - this.pitch, -0.29, 0.29) * Math.exp(-dt * 16)
    this.yaw = yaw
    this.pitch = pitch
    const speed = Math.hypot(pos.vx, pos.vz)
    this.strafe = damp(
      this.strafe,
      clamp((pos.vx * Math.cos(yaw) - pos.vz * Math.sin(yaw)) / 5.45, -1, 1),
      12,
      dt,
    )
    this.airborne = damp(this.airborne, pos.grounded ? 0 : 1, 17, dt)
    this.gait = damp(this.gait, me.hp && pos.grounded ? clamp(speed / 5.45, 0, 1.28) : 0, 17, dt)
    this.phase += angleDelta(this.phase, target) * (1 - Math.exp(-dt * 35))
    this.drift = damp(this.drift, me.hp && speed < 0.2 && pos.grounded ? 1 : 0, 4, dt)
    const cycle = Math.sin(this.phase) * this.gait
    const rise = Math.cos(this.phase * 2) * this.gait
    const breathe = Math.sin(t * 2.24) * this.drift
    const takeoff = Math.max(0, 1 - (t - me.takeoffTime) * 6) ** 2
    const landing = compression(t - me.landTime, me.landSpeed)
    const aim = hip * hip
    const sway = settings.sway * 0.01 * aim
    const bob = settings.bob * 0.01 * (0.06 + 0.94 * aim)
    const shake = settings.shake * 0.01 * (0.18 + 0.82 * aim)
    const lift = clamp(pos.vy / 6, -1, 1) * this.airborne
    const hit = Math.max(0, 1 - (t - me.hurtTime) * 4.6) ** 2
    let blast = 0
    for (const b of s.blasts) {
      const d = Math.max(0, 1 - gap(pos, b) / 14)
      blast += d * d * Math.max(0, 1 - (t - b.time) * 2.5) ** 2
    }
    const shock = Math.min(1, blast + hit * 0.53)
    return {
      y: bob * (-rise * 0.018 - takeoff * 0.033 - landing * 0.128) + shake * shock * Math.sin(t * 71) * 0.057,
      roll:
        bob * cycle * 0.0038 +
        shake * (shock * Math.sin(t * 82) * 0.039 + hit * 0.022 * Math.sin(yaw - me.damageYaw)),
      gunX:
        sway *
        (this.lagX * 0.073 - this.strafe * 0.019 + cycle * 0.013 + 0.0027 * Math.cos(t * 1.12) * this.drift),
      gunY:
        sway *
        (-this.lagY * 0.081 -
          rise * 0.009 +
          breathe * 0.0032 -
          lift * 0.021 -
          takeoff * 0.037 -
          landing * 0.066 -
          this.airborne * 0.012),
      gunRoll: sway * (this.lagX * 0.134 - this.strafe * 0.112 - cycle * 0.027 - this.airborne * 0.098),
      gunPitch:
        sway *
        (-this.lagY * 0.155 + lift * 0.031 - this.airborne * 0.056 + landing * 0.103 + breathe * 0.0035),
      gunYaw: sway * (-this.lagX * 0.194 + this.strafe * 0.022),
    }
  }
}
export type MovementPose = ReturnType<Motion['sample']>

// Guest snapshots arrive around 20 Hz. Continue short animations between
// deliveries, then freeze on a stalled host. Never alter the host clock.
export class PresentationClock {
  private displayed = 0
  frame(received: number, dt: number) {
    this.displayed = clamp(this.displayed + dt, received, received + 0.065)
    return this.displayed
  }
}
