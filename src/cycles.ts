import { clamp } from './physics.ts'

// All environmental motion uses elapsed match seconds, so a late join,
// paused game or replay needs no independent timers or network events.
export const railZ = -37.25
export const railHeight = 1.24
export const trainPeriod = 39
export const trainSpeed = 8
export const carPitch = 10.5
export const carCount = 5
export const trainLength = carPitch * carCount + 12
export const trainX = (time: number) => ((time % trainPeriod) - 6.5) * trainSpeed
export function crossing(time: number) {
  const x = trainX(time)
  return x > -40 && x < trainLength + 26
}

function smooth(a: number, b: number, x: number) {
  const u = clamp((x - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}

export const releasePeriod = 34
export const gateTimes = [4, 7.5, 15, 18.5] as const
export const flowSpeed = 6
export const eastSill = 23.4
export const releasePhase = (time: number) => ((time % releasePeriod) + releasePeriod) % releasePeriod
export const warningAt = 1
export function gateLift(time: number) {
  const t = releasePhase(time)
  const [a, b, c, d] = gateTimes
  return smooth(a, b, t) * (1 - smooth(c, d, t))
}

// The advancing sheet reaches the bridge just after the gates are up.
// Heights are cosmetic. Footfall, splash and audio sample the same front.
export const currentAt = (time: number, x: number) => gateLift(time - (eastSill - x) / flowSpeed)
export const channelWidth = 3.84
export const inCurrent = (time: number, x: number, z: number, y: number) =>
  y < 0.13 && Math.abs(x) < 23.28 && Math.abs(z) < channelWidth - 0.34 && currentAt(time, x) > 0.28
