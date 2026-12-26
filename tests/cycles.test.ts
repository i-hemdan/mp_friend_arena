import { test } from 'node:test'
import assert from 'node:assert/strict'
import { point } from '../src/maps/plan.ts'
import { alertAt, ambience } from '../src/soundscape.ts'
import {
  crossing,
  currentAt,
  eastSill,
  flowSpeed,
  gateLift,
  inCurrent,
  releasePeriod,
  trainLength,
  trainPeriod,
  trainX,
} from '../src/cycles.ts'

test('the warning precedes the gate, then the flood reaches the bridge and recedes downstream', () => {
  const at = point(0, 0)
  for (const start of [0, releasePeriod, releasePeriod * 72]) {
    assert.equal(alertAt('spillway', start + 1.1, at)?.clip, 'sluice')
    assert.equal(alertAt('spillway', start + 2, at), undefined)
    assert.equal(gateLift(start + 3.9), 0)
    assert.equal(gateLift(start + 8), 1)
    assert.equal(currentAt(start + 6, 0), 0)
    assert.ok(currentAt(start + 6, eastSill) > 0.4)
    assert.equal(currentAt(start + 9, -21), 0)
    assert.equal(currentAt(start + 12, 0), 1)
    assert.equal(inCurrent(start + 12, 0, 0, 0), true)
    assert.equal(inCurrent(start + 12, 0, 0, 3.35), false)
    assert.equal(inCurrent(start + 12, 0, 6, 0), false)
    assert.equal(inCurrent(start + 12, 31, 0, 0), false)
    assert.equal(gateLift(start + 19), 0)
    assert.equal(currentAt(start + 19, -18), 1)
    assert.equal(currentAt(start + 27, -18), 0)
  }
  assert.equal(currentAt(6 + eastSill / flowSpeed, 0), gateLift(6))
  assert.ok(ambience('spillway', 12, at)!.gain > ambience('spillway', 26, at)!.gain)
})

test('the crossing lights cover the passage of the complete train and the clatter follows the cars', () => {
  const listener = point(0, -25)
  for (const t of [0, trainPeriod, trainPeriod * 31]) {
    assert.equal(crossing(t), false)
    assert.ok(trainX(t + 3) < 0 && crossing(t + 3))
    assert.ok(trainX(t + 14) < trainLength && crossing(t + 14))
    assert.ok(trainX(t + 20) > trainLength && !crossing(t + 20))
    const source = (offset: number) => ambience('switchyard', t + offset, listener)!
    assert.ok(source(3).at!.x < 0 && source(19).at!.x > 0)
    assert.ok(source(3).gain < source(9).gain && source(9).gain > source(19).gain)
    assert.equal(source(32).gain, 0)
  }
})

test('ambient sound is local to the breach, generator and exposed ridges', () => {
  const at = point(0, 0)
  assert.equal(ambience('vault', 4, at), undefined)
  assert.ok(alertAt('vault', 4, point(0, -16))!.gain > 0)
  assert.equal(alertAt('vault', 4, point(0, 15))!.gain, 0)
  assert.ok(ambience('turbine', 0, point(0, 7))!.gain > ambience('turbine', 0, point(29, 0))!.gain)
  assert.ok(ambience('relay', 0, point(2, 5, 3.8))!.gain > ambience('relay', 0, point(31, -11))!.gain)
})
