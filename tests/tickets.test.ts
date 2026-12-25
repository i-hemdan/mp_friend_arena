import { test } from 'node:test'
import assert from 'node:assert/strict'
import { prefix } from '../src/protocol.ts'
import { hideLobby, lastLobby, rejoinKey, remember } from '../src/tickets.ts'

test('the menu remembers recent rooms without sharing keys across codes or losing hidden invitations', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let raw: string | null = null
  let readOnly = false
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (name: string) => (name === prefix + 'rooms' ? raw : null),
      setItem(name: string, value: string) {
        assert.equal(name, prefix + 'rooms')
        if (readOnly) throw Error('Quota exceeded')
        raw = value
      },
    },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  })
  const current = Date.now()
  const clock = t.mock.method(Date, 'now', () => current)
  const key = 'ac'.repeat(16)
  for (const invalid of [
    'not json',
    '{}',
    '[null]',
    JSON.stringify([{ code: 'WRONG!', key, saved: current }]),
  ]) {
    raw = invalid
    assert.equal(lastLobby(), undefined)
  }
  const codes = ['AAAAAA', 'BBBBBB', 'CCCCCC', 'DDDDDD', 'EEEEEE', 'FFFFFF', 'GGGGGG']
  for (const [i, code] of codes.entries()) remember(code, String(i).repeat(32))
  assert.equal(lastLobby(), 'GGGGGG')
  assert.equal(rejoinKey('AAAAAA'), undefined)
  assert.equal(rejoinKey('BBBBBB'), '1'.repeat(32))
  hideLobby('GGGGGG')
  assert.equal(lastLobby(), undefined)
  assert.equal(rejoinKey('GGGGGG'), '6'.repeat(32))
  remember('GGGGGG', key)
  assert.equal(lastLobby(), 'GGGGGG')
  assert.equal(rejoinKey('GGGGGG'), key)
  remember('GGGGGG')
  assert.equal(lastLobby(), 'FFFFFF')
  assert.equal(rejoinKey('GGGGGG'), undefined)
  clock.mock.mockImplementation(() => current + 24 * 60 * 60 * 1000)
  assert.equal(lastLobby(), undefined)
  assert.equal(rejoinKey('FFFFFF'), undefined)
  readOnly = true
  remember('ZZZZZZ', key)
  assert.equal(lastLobby(), 'ZZZZZZ')
  assert.equal(rejoinKey('ZZZZZZ'), key)
  readOnly = false
  remember('ZZZZZZ')
  assert.equal(lastLobby(), undefined)
})
