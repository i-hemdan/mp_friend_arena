// Exercise the production build without showing a window, moving the system
// pointer, taking pointer lock from a foreground app or playing desktop audio.
import { chromium, type Browser, type Page } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { constants, setPriority } from 'node:os'
import { pathToFileURL } from 'node:url'
import { feedback } from './feedback.ts'
import { soundFiles } from '../src/audio.ts'
import { holdoutIds, mapIds, maps } from '../src/maps/index.ts'

try {
  setPriority(0, constants.priority.PRIORITY_BELOW_NORMAL)
} catch {
  /* optional scheduling hint */
}
const errors: string[] = []
const pages = new URL('https://i-hemdan.github.io/mp_friend_arena/')
const published = process.argv.includes('--published')
const portable = process.argv.includes('--portable')
if (portable && (published || process.argv.includes('--peers')))
  throw Error('The portable check runs locally with networking disabled.')
const server =
  published || portable
    ? undefined
    : await preview({
        base: pages.pathname,
        preview: { host: '127.0.0.1', port: 0, open: false },
        logLevel: 'error',
      })
const url = portable
  ? pathToFileURL('builds/Sublevel.html').href
  : server
    ? server.resolvedUrls!.local[0]
    : pages.href
if (!portable) assert.equal(new URL(url).pathname, pages.pathname)
let browser: Browser | undefined

async function open(name: string, invite?: string, deviceScaleFactor = 1) {
  const page = await browser!.newPage({ viewport: { width: 960, height: 600 }, deviceScaleFactor })
  page.setDefaultTimeout(20000)
  if (portable) {
    await page.context().setOffline(true)
    page.on('request', request => {
      const asset = new URL(request.url())
      if (asset.href !== url && !['data:', 'blob:'].includes(asset.protocol)) errors.push(asset.pathname)
    })
  }
  page.on('console', entry => {
    if (entry.type() === 'error' && (portable || /THREE\.|WebGL|GLSL/i.test(entry.text())))
      errors.push(entry.text().slice(0, 640))
  })
  page.on('pageerror', err => errors.push(err.message))
  page.on('response', response => {
    if (
      !portable &&
      new URL(response.url()).origin === new URL(url).origin &&
      (!response.url().startsWith(url) || (!response.ok() && response.status() !== 304))
    )
      errors.push(response.url())
  })
  await page.addInitScript(() => {
    let target: Element | null = null
    const changed = () => queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange')))
    Object.defineProperty(document, 'pointerLockElement', { get: () => target, configurable: true })
    HTMLCanvasElement.prototype.requestPointerLock = async function () {
      target = this
      changed()
    }
    document.exitPointerLock = () => {
      target = null
      changed()
    }
    // Keep all copy actions inside this page, including the negative case.
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          if (Reflect.get(window, 'blockCopy')) throw Error('Clipboard unavailable')
          Object.assign(window, { copied: text })
        },
      },
    })
    const audio = { decoded: 0, played: 0 }
    Object.assign(window, { audioProbe: audio })
    const decode = AudioContext.prototype.decodeAudioData
    AudioContext.prototype.decodeAudioData = async function (data) {
      const buffer = await decode.call(this, data)
      audio.decoded++
      return buffer
    }
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...params) {
      audio.played++
      start.apply(this, params)
    }
  })
  await page.goto(invite ?? url)
  await page.waitForSelector('#solo svg')
  await page.fill(invite ? '#guest-name' : '#name', name)
  return page
}
async function enter(page: Page) {
  await page.click('#start')
  // A slow join can outlast the browser's user activation. In that case
  // the game prompts for a fresh click before it can acquire pointer lock.
  await page.waitForFunction(
    () =>
      document.pointerLockElement || document.querySelector('dialog[open] h2')?.textContent === 'Match ready',
  )
  const confirm = page.getByRole('button', { name: 'Enter arena', exact: true })
  if (await confirm.isVisible()) await confirm.click()
  await page.waitForFunction(
    () => document.pointerLockElement && document.querySelector('#ammo b')?.textContent,
  )
}
async function checkLayer(page: Page) {
  await page.waitForSelector('#overshield')
  for (const id of ['health', 'overshield']) {
    assert.equal(await page.textContent('#' + id + ' b'), '100')
    const bounds = await page
      .locator('#' + id + ' meter')
      .evaluate(m => [(m as HTMLMeterElement).max, (m as HTMLMeterElement).value])
    assert.deepEqual(bounds, [100, 100])
  }
}
async function leave(page: Page) {
  await page.keyboard.press('Escape')
  await page.click('#exit')
  await page.waitForSelector('#solo')
}
async function exercise(page: Page) {
  await page.waitForFunction(() => !document.querySelector('#info')?.textContent?.startsWith('Waiting'))
  assert.ok(await page.locator('#overshield').isHidden())
  await page.keyboard.press('2')
  await page.keyboard.press('z')
  await page.waitForFunction(
    () =>
      document.querySelector('#ammo span')?.textContent === 'K12' &&
      document.querySelector('#stance')?.textContent === 'prone',
  )
  await page.waitForFunction(n => Reflect.get(window, 'audioProbe').decoded === n, soundFiles.length)
  await page.mouse.down()
  await page.waitForFunction(() => Number(document.querySelector('#ammo b')?.textContent) < 12)
  await page.mouse.up()
  await page.keyboard.press('r')
  await page.waitForFunction(() => Number(document.querySelector('#ammo b')?.textContent) === 12)
  await page.keyboard.press('c')
  await page.waitForFunction(() => document.querySelector('#stance')?.textContent === 'crouch')
  await page.mouse.down({ button: 'right' })
  await page.waitForFunction(() => document.querySelector('#stance')?.textContent === 'Peek')
  await page.mouse.up({ button: 'right' })
  await page.waitForFunction(() => document.querySelector('#stance')?.textContent === 'crouch')
  await page.keyboard.press('c')
  await page.waitForFunction(() => document.querySelector('#stance')?.textContent === '')
  for (const [key, side] of [
    ['q', 'Lean L'],
    ['e', 'Lean R'],
  ]) {
    await page.keyboard.down(key)
    await page.waitForFunction(text => document.querySelector('#stance')?.textContent === text, side)
    await page.keyboard.up(key)
    await page.waitForFunction(() => document.querySelector('#stance')?.textContent === '')
    assert.equal(await page.textContent('#ammo span'), 'K12')
  }
  // Both Ctrl keys belong to the browser. Simulate each key in the page
  // without sending an OS shortcut or ever trying to close a real tab.
  for (const code of ['ControlLeft', 'ControlRight']) {
    const untouched = await page.evaluate(async code => {
      const event = new KeyboardEvent('keydown', { code, ctrlKey: true, cancelable: true })
      document.dispatchEvent(event)
      await new Promise(resolve => setTimeout(resolve, 220))
      document.dispatchEvent(new KeyboardEvent('keyup', { code }))
      return !event.defaultPrevented && document.querySelector('#stance')?.textContent === ''
    }, code)
    assert.ok(untouched, code + ' must leave the stance unchanged')
  }
  await page.keyboard.down('Tab')
  await page.waitForSelector('#board')
  assert.match(await page.innerText('#board'), /CAPTURE THE FLAG/)
  await page.keyboard.up('Tab')
  assert.ok(await page.evaluate(() => Reflect.get(window, 'audioProbe').played > 0))
}

// Sample the composited frame in the headless tab. The HUD can keep
// updating behind a blank canvas if a production shader fails to link.
async function checkFrame(page: Page, map: string) {
  const bytes = await page.locator('#world').screenshot({ type: 'jpeg', quality: 65 })
  const spread = await page.evaluate(async data => {
    const frame = new Image()
    frame.src = 'data:image/jpeg;base64,' + data
    await frame.decode()
    const context = new OffscreenCanvas(32, 18).getContext('2d')!
    // Crop off the HUD at the edges and most of the first-person model.
    context.drawImage(frame, 96, 81, 768, 300, 0, 0, 32, 18)
    const pixels = context.getImageData(0, 0, 32, 18).data
    const values: number[] = []
    for (let i = 0; i < pixels.length; i += 4) values.push((pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3)
    values.sort((a, b) => a - b)
    return values[values.length - 24] - values[23]
  }, bytes.toString('base64'))
  assert.ok(spread > 6, map + ' rendered an empty frame')
}

async function solo() {
  const page = await open('Solo')
  const outside: string[] = []
  page.on('request', r => {
    if (!portable && !r.url().startsWith(url)) outside.push(r.url())
  })
  await page.click('#join')
  await page.fill('#code', 'ab32yz')
  assert.equal(await page.inputValue('#code'), 'AB32YZ')
  assert.equal(await page.inputValue('#guest-name'), 'Solo')
  await page.keyboard.press('Escape')
  await page.click('#settings')
  for (const id of ['bob', 'shake', 'sway', 'announcer']) {
    const slider = page.locator('#' + id)
    await slider.press('Home')
    assert.equal(await slider.inputValue(), '0')
    assert.equal(await page.evaluate(k => localStorage.getItem(k), id), '0')
    await slider.press('End')
    assert.equal(await slider.inputValue(), '100')
  }
  await page.click('#start')
  await page.click('#controls')
  assert.match(await page.innerText('dialog'), /Prone/i)
  const crouch = page.locator('.bind').filter({ hasText: /toggle crouch/i })
  assert.equal(
    await page
      .locator('.bind')
      .filter({ hasText: /lean left/i })
      .locator('kbd')
      .textContent(),
    'Hold Q / E',
  )
  assert.equal(
    await page
      .locator('.bind')
      .filter({ hasText: /take weapon/i })
      .locator('kbd')
      .textContent(),
    'F',
  )
  assert.equal(await crouch.locator('kbd').textContent(), 'C')
  assert.doesNotMatch(await page.innerText('dialog'), /Ctrl|ControlLeft|ControlRight/i)
  await page.click('#start')
  await page.click('#solo')
  assert.ok(await page.isChecked('#difficulty-medium'))
  await page.check('#difficulty-easy')
  await page.keyboard.press('ArrowRight')
  assert.ok(await page.isChecked('#difficulty-medium'))
  await page.check('#difficulty-hard')
  await page.reload()
  await page.click('#solo')
  assert.ok(await page.isChecked('#difficulty-hard'))
  await page.check('#difficulty-easy')
  for (const id of mapIds) {
    await page.click('#map-' + id)
    assert.equal(await page.innerText('h3'), maps[id].name.toUpperCase())
    assert.equal(
      await page.locator('.plan-art > svg[role="img"]').getAttribute('aria-label'),
      maps[id].name + ' floor plan',
    )
    await page.click('#tactics')
    assert.equal(await page.locator('.full-plan polyline').count(), maps[id].routes.length)
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('#map-' + id).getAttribute('aria-pressed'), 'true')
  }
  await page.click('#mode-ctf')
  await page.click('#less')
  await page.click('#balance')
  assert.equal(await page.locator('.step b').innerText(), '3')
  assert.equal(await page.locator('#balance').count(), 0)
  await page.click('#less')
  await page.click('#less')
  assert.ok(await page.isChecked('#difficulty-easy'))
  await enter(page)
  await exercise(page)
  await checkFrame(page, 'grand')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#exit')
  assert.equal(await page.innerText('dialog h2'), 'PAUSED')
  assert.ok(await page.isChecked('#difficulty-easy'))
  await page.check('#difficulty-hard')
  await enter(page)
  await page.keyboard.down('Tab')
  await page.waitForSelector('#board .caption')
  assert.match(await page.innerText('#board .caption'), /Hard bots/i)
  await page.keyboard.up('Tab')
  await leave(page)
  for (const [map, mode, level] of [
    ['vault', 'ffa', 'hard'],
    ['switchyard', 'tdm', 'easy'],
    ['turbine', 'ffa', 'medium'],
    ['spillway', 'ctf', 'hard'],
    ['relay', 'tdm', 'easy'],
  ]) {
    await page.click('#solo')
    if (map === 'vault') assert.ok(await page.isChecked('#difficulty-hard'))
    await page.click('#map-' + map)
    await page.click('#mode-' + mode)
    await page.check('#difficulty-' + level)
    await enter(page)
    await page.waitForFunction(
      mode => document.querySelector('#goal')?.textContent?.toLowerCase().includes(mode),
      mode,
    )
    await page.keyboard.down('w')
    await page.waitForTimeout(310)
    await page.keyboard.up('w')
    await checkFrame(page, map)
    await page.keyboard.down('Tab')
    await page.waitForSelector('#board .caption')
    assert.ok((await page.innerText('#board .caption')).toLowerCase().includes(level + ' bots'))
    await page.keyboard.up('Tab')
    await leave(page)
  }
  await page.click('#solo')
  await page.click('#mode-holdout')
  assert.equal(await page.locator('.map-tabs button').count(), holdoutIds.length)
  assert.equal(await page.locator('.step b').innerText(), '0')
  assert.ok(await page.isDisabled('#less'))
  assert.equal(await page.locator('#map-grand').count(), 0)
  await page.click('#map-storm')
  await page.click('#more')
  await page.click('#more')
  await page.click('#mode-ffa')
  assert.equal(await page.locator('.map-tabs button').count(), mapIds.length)
  assert.equal(await page.locator('.step b').innerText(), '1')
  assert.equal(await page.getAttribute('#map-relay', 'aria-pressed'), 'true')
  await page.click('#mode-holdout')
  await page.reload()
  await page.click('#solo')
  assert.equal(await page.getAttribute('#map-storm', 'aria-pressed'), 'true')
  assert.equal(await page.locator('.step b').innerText(), '2')
  for (const map of holdoutIds) {
    if (map !== holdoutIds[0]) await page.click('#solo')
    if (map === 'court') {
      await page.click('#less')
      await page.click('#less')
    }
    await page.click('#map-' + map)
    await page.click('#tactics')
    assert.equal(await page.locator('.full-plan polyline').count(), maps[map].routes.length)
    assert.match(await page.innerText('.marker-key'), /Raiders/i)
    assert.match(
      await page.innerText('.marker-key'),
      map === 'metro' ? /Train doors/i : map === 'court' ? /Rappel/i : /Boat \/ air/i,
    )
    assert.equal(await page.locator('.full-plan path[data-landing]').count(), map === 'metro' ? 4 : 6)
    await page.keyboard.press('Escape')
    await enter(page)
    await page.waitForFunction(() => document.querySelector('#goal')?.textContent?.includes('Wave 1 / 9'))
    await checkLayer(page)
    await page.waitForFunction(
      () => document.querySelector('#goal')?.textContent?.includes('left'),
      undefined,
      { timeout: 55000 },
    )
    await checkFrame(page, map)
    await page.keyboard.down('Tab')
    await page.waitForSelector('#board .you')
    assert.equal(await page.locator('#board .score:not(.heading)').count(), map === 'metro' ? 3 : 1)
    assert.match(await page.innerText('#board .caption'), /Easy.*cleared/i)
    await page.keyboard.up('Tab')
    await leave(page)
  }
  assert.deepEqual(outside, [])
  await page.close()
  console.log(
    'Solo passed on every PvP and Holdout map, including saved settings, wave starts, audio and input.',
  )
}

async function peers() {
  // Three SwiftShader clients can stall the host past the 500 ms input
  // timeout. Keep the full UI viewport and halve only their render scale.
  const openPeer = (name: string, invite?: string) => open(name, invite, 0.5)
  const host = await openPeer('Tester')
  await host.click('#host')
  await host.waitForSelector('#copy')
  const code = (await host.innerText('#copy')).trim()
  assert.match(code, /^[A-Z2-9]{6}$/)
  await host.click('#copy')
  assert.equal(await host.evaluate(() => Reflect.get(window, 'copied')), code)
  await host.evaluate(() => Reflect.set(window, 'blockCopy', true))
  await host.click('#invite-link')
  await host.waitForSelector('#link-fallback')
  const expected = url + '#join=' + code
  assert.equal(await host.inputValue('#link-fallback'), expected)
  await host.evaluate(() => Reflect.set(window, 'blockCopy', false))
  await host.click('#invite-link')
  await host.waitForSelector('#link-fallback', { state: 'hidden' })
  const link = await host.evaluate(() => Reflect.get(window, 'copied') as string)
  assert.equal(link, expected)
  const guest = await openPeer('Tester', link)
  assert.equal(guest.url(), url)
  assert.equal(await guest.inputValue('#code'), code)
  assert.equal(await guest.evaluate(() => document.pointerLockElement === null), true)
  await guest.click('#start')
  await guest.waitForSelector('#copy')
  // Before kickoff, leaving just frees the lobby spot.
  await guest.click('#leave')
  await guest.waitForSelector('#rejoin')
  await host.waitForFunction(() => document.querySelectorAll('.member').length === 4)
  await guest.click('#rejoin')
  await guest.waitForSelector('#copy')
  await host.check('#difficulty-hard')
  await guest.waitForFunction(() => document.querySelector('.bot-difficulty strong')?.textContent === 'Hard')
  assert.equal(await guest.locator('input[name="difficulty"]').count(), 0)
  assert.equal(await guest.evaluate(() => localStorage.getItem('botDifficulty')), null)
  await host.click('#mode-ctf')
  await host.click('#map-turbine')
  await host.click('#more')
  await guest.waitForFunction(() => document.querySelectorAll('.member').length === 6)
  assert.equal(await guest.innerText('h3'), 'TURBINE')
  assert.match(await guest.innerText('dialog'), /Tester #2/)
  await host.selectOption('#side-0', 'red')
  await host.selectOption('#side-1', 'red')
  for (let i = 0; i < 4; i++) await host.click('#less')
  assert.ok(await host.isDisabled('#start'))
  await host.click('#balance')
  assert.equal(await host.locator('.member').count(), 4)
  assert.ok(await host.isEnabled('#start'))
  await host.click('#less')
  await host.click('#less')
  await host.selectOption('#side-1', 'blue')
  await guest.waitForFunction(() => document.querySelectorAll('.member').length === 2)
  assert.ok(await host.isChecked('#difficulty-hard'))
  assert.ok(!(await guest.isVisible('#start')))
  await enter(host)
  await guest.waitForSelector('#start')
  await host.waitForFunction(() => document.querySelector('#info')?.textContent?.startsWith('Waiting'))
  await enter(guest)
  await exercise(guest)
  await guest.keyboard.press('Escape')
  await guest.waitForSelector('#exit')
  assert.equal(await guest.locator('input[name="difficulty"]').count(), 0)
  assert.match(await guest.innerText('dialog'), /60 seconds/)
  await guest.click('#exit')
  await guest.waitForSelector('#rejoin')
  assert.equal(await guest.textContent('#recent-code'), code)
  await host.keyboard.down('Tab')
  const board = host.locator('#board')
  await board.getByText('BOT', { exact: true }).waitFor()
  assert.match(await board.innerText(), /Hard bots/i)
  assert.equal(await board.locator('.score:not(.heading)').count(), 2)
  assert.match((await board.textContent())!, /Tester #2 BOT/)
  await host.keyboard.up('Tab')
  await host.keyboard.press('Escape')
  await host.waitForSelector('#invite-link')
  await host.evaluate(() => Reflect.set(window, 'copied', ''))
  await host.click('#invite-link')
  assert.equal(await host.evaluate(() => Reflect.get(window, 'copied')), link)
  await host.click('#exit')
  await host.waitForSelector('#close-lobby')
  await host.click('#start')
  await enter(host)

  // A new player can't take the reserved bot but can join below capacity.
  const late = await openPeer('Late', link)
  await late.click('#start')
  await late.waitForSelector('dialog #start')
  assert.match(await late.innerText('dialog'), /smaller team/)
  assert.equal(await late.evaluate(() => document.pointerLockElement), null)
  await enter(late)
  await host.keyboard.down('Tab')
  await board.getByText('Late', { exact: true }).waitFor()
  assert.equal(await board.locator('.score:not(.heading)').count(), 3)
  assert.match((await board.textContent())!, /Tester #2 BOT/)
  await guest.reload()
  await guest.click('#rejoin')
  await guest.waitForSelector('dialog #start')
  assert.equal(await guest.innerText('dialog h2'), 'REJOIN MATCH')
  await enter(guest)
  await board.getByText('BOT', { exact: true }).waitFor({ state: 'hidden' })
  assert.equal(await board.locator('.score:not(.heading)').count(), 3)
  await guest.keyboard.down('Tab')
  await guest.waitForSelector('#board .you')
  assert.equal(await guest.textContent('#board .you span'), 'Tester #2')
  assert.ok(await guest.isVisible('#goal b.mine.blue'))
  await guest.keyboard.up('Tab')

  // Unannounced refresh, then reconnect through the original invitation.
  await late.reload()
  await board.getByText('BOT', { exact: true }).waitFor()
  await late.click('#dismiss')
  assert.equal(await late.isVisible('#rejoin'), false)
  await late.goto(link)
  await late.waitForSelector('#guest-name')
  await late.click('#start')
  await late.waitForSelector('dialog #start')
  assert.equal(await late.innerText('dialog h2'), 'REJOIN MATCH')
  await enter(late)
  await board.getByText('BOT', { exact: true }).waitFor({ state: 'hidden' })
  await leave(late)
  await board.getByText('BOT', { exact: true }).waitFor()
  await host.keyboard.up('Tab')
  await host.keyboard.press('Escape')
  await host.click('#return')
  await guest.waitForSelector('#copy')
  assert.equal(await host.locator('.member').count(), 3)
  assert.equal(await host.locator('.step b').innerText(), '1')

  // A fresh round releases old reservations. A friend can take a fill bot.
  assert.ok(await host.isChecked('#difficulty-hard'))
  await host.check('#difficulty-easy')
  await guest.waitForFunction(() => document.querySelector('.bot-difficulty strong')?.textContent === 'Easy')
  await enter(host)
  await enter(guest)
  await late.click('#rejoin')
  await late.waitForSelector('dialog #start')
  assert.match(await late.innerText('dialog'), /Take over a bot/)
  assert.match(await late.innerText('dialog'), /difficulty is Easy/)
  await host.keyboard.down('Tab')
  await board.getByText('BOT', { exact: true }).waitFor()
  await enter(late)
  await board.getByText('BOT', { exact: true }).waitFor({ state: 'hidden' })
  assert.equal(await board.locator('.score:not(.heading)').count(), 3)
  await host.keyboard.up('Tab')
  await host.keyboard.press('Escape')
  await host.click('#return')
  await late.waitForSelector('#copy')
  await guest.waitForSelector('#copy')
  assert.equal(await host.locator('.step b').innerText(), '0')

  // Launch with just two humans. A late defender must spawn on their side,
  // even though several AI enemies are now occupying other player slots.
  await late.click('#leave')
  await host.waitForFunction(() => document.querySelectorAll('.member').length === 2)
  await host.click('#mode-holdout')
  await host.click('#map-storm')
  await guest.waitForFunction(() => document.querySelector('h3')?.textContent === 'Stormwatch')
  assert.equal(await host.locator('.member select').count(), 0)
  assert.equal(await host.locator('.step b').innerText(), '0')
  await enter(host)
  await enter(guest)
  await Promise.all([checkLayer(host), checkLayer(guest)])
  await guest.waitForFunction(
    () => document.querySelector('#goal')?.textContent?.includes('left'),
    undefined,
    { timeout: 60000 },
  )
  await late.click('#rejoin')
  await late.waitForSelector('dialog #start')
  assert.match(await late.innerText('dialog'), /Join the defenders/i)
  await enter(late)
  await checkLayer(late)
  await late.keyboard.down('Tab')
  await late.waitForSelector('#board .you')
  assert.equal(await late.locator('#board .score:not(.heading)').count(), 3)
  assert.match(await late.innerText('#board'), /defenders/i)
  await late.keyboard.up('Tab')
  await host.keyboard.press('Escape')
  await host.click('#return')
  await late.waitForSelector('#copy')
  await guest.waitForSelector('#copy')
  assert.equal(await host.locator('.step b').innerText(), '0')
  assert.equal(await host.locator('.member').count(), 3)
  // Return the same clients to a competitive match. There must be no
  // shield meter or extra durability from the previous Holdout session.
  await host.click('#mode-ffa')
  await guest.waitForSelector('#mode-ffa')
  await enter(host)
  await enter(guest)
  await enter(late)
  for (const page of [host, guest, late]) {
    await page.waitForFunction(
      () =>
        document.querySelector('#goal')?.textContent &&
        !document.querySelector('#goal')?.textContent?.includes('Wave'),
    )
    assert.ok(await page.locator('#overshield').isHidden())
  }
  await host.keyboard.press('Escape')
  await host.click('#return')
  await late.waitForSelector('#copy')
  await guest.waitForSelector('#copy')
  await host.click('#leave')
  await host.click('#close-lobby')
  await guest.waitForFunction(() => document.querySelector('dialog h2')?.textContent === 'Unable to play')
  await late.close()
  await guest.close()
  await host.close()
  console.log(
    'PeerJS passed with three isolated clients, lobby and match rejoin, late spawn, refresh, bot takeover and rematch.',
  )
}
try {
  browser = await chromium.launch({
    channel: process.env.ARENA_BROWSER === 'msedge' ? 'msedge' : 'chrome',
    headless: true,
    args: [
      '--mute-audio',
      '--disable-notifications',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--disable-gpu-compositing',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--renderer-process-limit=3',
    ],
  })
  await solo()
  if (!published && !portable) await feedback(browser)
  if (process.argv.includes('--peers')) await peers()
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await server?.close()
}
