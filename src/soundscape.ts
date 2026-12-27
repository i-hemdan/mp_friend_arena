import { distanceGain } from './acoustics.ts'
import {
  currentAt,
  eastSill,
  releasePeriod,
  gateLift,
  railZ,
  trainLength,
  trainX,
  warningAt,
  releasePhase,
} from './cycles.ts'
import type { MapId } from './maps/index.ts'
import type { Position } from './maps/plan.ts'
import { clamp } from './physics.ts'

export type Ambience = {
  clip: 'freight' | 'summit' | 'current' | 'dynamo' | 'atrium' | 'subway' | 'storm' | 'desert'
  gain: number
  at?: Position
}

// The edited loops have similar average power. Keep the closest
// machinery quieter than a walking player, with a broad stereo image.
export function ambience(map: MapId, time: number, p: Position): Ambience | undefined {
  if (map === 'metro')
    return {
      clip: 'subway',
      gain: 0.03 + Math.min(22, Math.abs(p.z)) * 0.001,
      at:
        p.z > 4
          ? { x: 18.3, z: 16 + 13 * Math.sin(time * 0.28), y: 1 }
          : { x: 8 + 28 * Math.sin(time * 0.28), z: -23.3, y: 1 },
    }
  if (map === 'court') return { clip: 'desert', gain: 0.031 + p.y * 0.005 }
  if (map === 'storm') return { clip: 'storm', gain: p.z < -25.5 && Math.abs(p.x) < 20.5 ? 0.023 : 0.053 }
  if (map === 'grand') return { clip: 'atrium', gain: 0.016 + 0.022 * distanceGain(Math.hypot(p.x, p.z), 28) }
  if (map === 'switchyard') {
    const front = trainX(time)
    const nearest = clamp(p.x, front - trainLength, front)
    const distance = Math.hypot(p.x - nearest, p.z - railZ)
    const fade = clamp((front + 52) / 18, 0, 1)
    return {
      clip: 'freight',
      gain: 0.079 * fade * distanceGain(distance, 66),
      at: { x: nearest * 0.75 + (front - trainLength * 0.5) * 0.25, z: railZ, y: 2 },
    }
  }
  if (map === 'turbine') {
    const distance = Math.hypot(p.x, p.z, p.y * 0.59)
    return {
      clip: 'dynamo',
      gain: 0.004 + 0.045 * distanceGain(Math.max(0, distance - 4), 28),
      at: { x: 0, y: -3, z: 0 },
    }
  }
  if (map === 'spillway') {
    const x = clamp(p.x, -eastSill, eastSill)
    const distance = Math.hypot(p.x - x, p.z, p.y)
    const gate = distanceGain(Math.hypot(p.x - eastSill, p.z), 36)
    const volume =
      0.005 +
      0.01 * gate +
      0.021 * gateLift(time) * gate +
      0.039 * currentAt(time, x) * distanceGain(distance, 26)
    return { clip: 'current', gain: volume, at: { x: x * 0.71 + eastSill * 0.29, y: 0, z: 0 } }
  }
  if (map === 'relay') {
    const exposure = clamp(Math.max(p.y / 3.8, (Math.abs(p.z) - 19) / 10), 0, 1)
    return { clip: 'summit', gain: 0.012 + 0.02 * exposure }
  }
}

// Trigger in a short window spanning several network snapshots. A late
// joiner halfway through the release shouldn't hear a stale warning.
export function alertAt(map: MapId, time: number, p: Position) {
  if (map === 'spillway') {
    const t = releasePhase(time) - warningAt
    if (t >= 0 && t < 0.34)
      return {
        clip: 'sluice',
        cycle: Math.floor(time / releasePeriod),
        at: { x: eastSill, y: 4, z: 0 },
        gain: 0.029 + 0.063 * distanceGain(Math.hypot(p.x - eastSill, p.z), 76),
      }
  }
  if (map === 'vault') {
    const t = time % 28
    if (t >= 4 && t < 4.34)
      return {
        clip: 'alarm',
        cycle: Math.floor(time / 28),
        at: { x: 0, y: 3.25, z: -17 },
        gain: 0.049 * distanceGain(Math.hypot(p.x, p.z + 17), 17),
      }
  }
}
