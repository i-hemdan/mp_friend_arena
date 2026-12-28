import {
  createElement,
  Check,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  Copy,
  Link2,
  Crosshair,
  Users,
  Flag,
  Shield,
  ArrowRight,
  Maximize2,
} from 'lucide'
import { get, escapeText } from './hud.ts'
import { mapsFor, maps, type MapId } from './maps/index.ts'
import { diagram } from './maps/diagram.ts'
import { initialWave } from './holdout.ts'
import { warmSounds } from './audio.ts'
import { warmTextures } from './models/kit.ts'
import { warmSurfaces } from './arenas/materials.ts'
import {
  assign,
  botDifficulty,
  capacity,
  defaults,
  difficulties,
  difficultyIds,
  modes,
  roster,
  teamName,
  type Difficulty,
  type Mode,
  type Member,
  type Rules,
} from './rules.ts'
import { inviteLink, type Lobby } from './protocol.ts'

const icon = (i: typeof Check) => createElement(i, { 'aria-hidden': 'true' }).outerHTML
const badges = { ffa: Crosshair, tdm: Users, ctf: Flag, holdout: Shield }
const modeIds = Object.keys(modes) as Mode[]
const previews = import.meta.glob<string>('./maps/previews/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

const savedMode = modeIds.find(key => key === localStorage.mode) ?? defaults.mode
const mapSlot = (mode: Mode) => (mode === 'holdout' ? 'holdoutMap' : 'arenaMap')
function savedMap(mode: Mode) {
  const available = mapsFor(mode)
  return available.find(key => key === (localStorage[mapSlot(mode)] ?? localStorage.map)) ?? available[0]
}
// Remember the solo squad separately. A private match can have no fill
// bots in PvP, whereas a solo PvP match always needs an opponent.
const lobbyBots = new WeakMap<Lobby, { holdoutMap: number; arenaMap: number }>()
const botSlot = (mode: Mode) => (mode === 'holdout' ? 'allies' : 'opponents')
export function soloBots(mode: Mode) {
  const value = Number(localStorage[botSlot(mode)])
  const holdout = mode === 'holdout'
  return Number.isInteger(value) && value >= (holdout ? 0 : 1) && value < capacity ? value : holdout ? 0 : 3
}
export const selected: Rules = {
  map: savedMap(savedMode),
  mode: savedMode,
  difficulty: botDifficulty(localStorage.botDifficulty),
}
export function preview(rules: Rules) {
  const plan = maps[rules.map]
  get('plan').innerHTML = diagram(plan, false, false)
  get('mapNo').textContent =
    (plan.holdout ? 'Holdout  ' : 'Map  ') + plan.number + ' / 0' + mapsFor(rules.mode).length
  get('mapName').textContent = plan.name
}

type Setup = {
  id: string
  host: boolean
  code?: string
  data: Lobby
  refresh: () => void
  start: (roster: Member[], rules: Rules) => void
  leave: () => void
  show: (title: string, content: string, back: () => void) => void
}

export function inviteMarkup(code: string) {
  return (
    '<div class="invite"><span class="caption">Invite code</span><button id="copy" class="code" title="Copy invite code">' +
    escapeText(code) +
    icon(Copy) +
    '</button><button id="invite-link" aria-live="polite">' +
    icon(Link2) +
    'Copy link</button></div><input hidden id="link-fallback" aria-label="Select and copy the invite link" readonly />'
  )
}
export function bindInvite(code: string) {
  const copy = get('copy'),
    share = get('invite-link')
  const manual = get('link-fallback') as HTMLInputElement
  // A file path is private to this computer. The room code still works.
  share.hidden = location.protocol === 'file:'
  const link = share.hidden ? code : inviteLink(location.href, code)
  if (share.hidden) manual.setAttribute('aria-label', 'Select and copy the invite code')
  let restore = 0
  const copyInvite = async (button: HTMLElement, content: string) => {
    try {
      await navigator.clipboard.writeText(content)
      if (!button.isConnected) return
      manual.hidden = true
      clearTimeout(restore)
      copy.innerHTML = escapeText(code) + icon(button === copy ? Check : Copy)
      share.innerHTML = button === share ? icon(Check) + 'Copied' : icon(Link2) + 'Copy link'
      restore = window.setTimeout(() => {
        copy.innerHTML = escapeText(code) + icon(Copy)
        share.innerHTML = icon(Link2) + 'Copy link'
      }, 2000)
    } catch {
      if (!button.isConnected) return
      // Clipboard access may be disabled. Let the user copy from a real selection.
      manual.value = content
      manual.hidden = false
      manual.focus()
      manual.select()
    }
  }
  copy.onclick = () => copyInvite(copy, code)
  share.onclick = () => copyInvite(share, link)
}

const difficultyHints: Record<Difficulty, string> = {
  easy: 'Slow reactions, loose tracking and short bursts',
  medium: 'Steady aim and controlled bursts',
  hard: 'Quick reactions, precise tracking and longer bursts',
}

export function difficultyControl(current: Difficulty, host: boolean, count: number, holdout = false) {
  const label = holdout ? 'Wave difficulty' : count ? 'Bot difficulty' : 'Stand-in bots'
  const options = difficultyIds.map(
    key =>
      `<label title="${difficultyHints[key]}">
      <input type="radio" name="difficulty" id="difficulty-${key}" value="${key}" ${key === current ? 'checked' : ''}>
      <span>${difficulties[key]}</span>
    </label>`,
  )
  const control = host
    ? `<div role="radiogroup" aria-label="${label}">${options.join('')}</div>`
    : `<strong>${difficulties[current]}</strong>`
  return `<div class="bot-difficulty"><span>${label}</span>${control}</div>`
}

export function bindDifficulty(data: Rules, refresh?: () => void) {
  for (const key of difficultyIds) {
    const id = 'difficulty-' + key
    get(id).onchange = () => {
      localStorage.botDifficulty = selected.difficulty = data.difficulty = key
      if (refresh) {
        refresh()
        get(id).focus({ preventScroll: true })
      }
    }
  }
}

export function setup(options: Setup) {
  const { id, host, code, data, refresh, start, leave, show } = options
  warmTextures()
  warmSurfaces(data.map)
  warmSounds()
  const { mode, map } = data
  const mapIds = mapsFor(mode)
  const holdout = mode === 'holdout'
  const plan = maps[map]
  const members = roster(data.members, data.bots)
  const count = members.length - data.members.length
  const difficulty = botDifficulty(data.difficulty)
  const min = code || holdout ? 0 : 1
  const sides = assign(members, mode)
  const valid = holdout || (members.length >= 2 && (mode === 'ffa' || new Set(sides).size === 2))
  const blue = sides.filter(s => s === 'blue').length,
    red = sides.filter(s => s === 'red').length
  const balance = Math.abs(blue - red),
    size = Math.max(blue, red)
  const balanceButton =
    !holdout && balance && members.length + balance <= capacity
      ? '<button id="balance" aria-label="Balance teams by adding ' +
        balance +
        ' bot' +
        (balance === 1 ? '' : 's') +
        '">+' +
        balance +
        ' for ' +
        size +
        'v' +
        size +
        '</button>'
      : ''
  const index = mapIds.indexOf(map)
  const option = (key: Mode) =>
    '<button id="mode-' +
    key +
    '" aria-pressed="' +
    (mode === key) +
    '">' +
    icon(badges[key]) +
    '<span>' +
    modes[key].name +
    '</span>' +
    (mode === key ? icon(Check) : '') +
    '</button>'
  const botControl = host
    ? '<div class="step"><span>' +
      (holdout ? 'Allied bots' : code && !balanceButton ? 'Fill with bots' : 'Bots') +
      '</span>' +
      balanceButton +
      '<button aria-label="Remove bot" id="less" ' +
      (count <= min ? 'disabled' : '') +
      '>' +
      icon(Minus) +
      '</button><b>' +
      count +
      '</b>' +
      '<button aria-label="Add bot" id="more" ' +
      (members.length >= capacity ? 'disabled' : '') +
      '>' +
      icon(Plus) +
      '</button></div>'
    : ''
  const people = members
    .map((p, i) => {
      const text = p.id === id ? 'You' : p.bot ? 'Bot' : p.id === 'host' ? 'Host' : ''
      const side = sides[i]
      const tag =
        side === 'free' || holdout
          ? ''
          : host && !p.bot
            ? '<select class="' +
              side +
              '" id="side-' +
              i +
              '" aria-label="Team for player ' +
              (i + 1) +
              '">' +
              '<option value="">Auto · ' +
              teamName[side] +
              '</option>' +
              '<option value="blue" ' +
              (p.preference === 'blue' ? 'selected' : '') +
              '>Blue</option>' +
              '<option value="red" ' +
              (p.preference === 'red' ? 'selected' : '') +
              '>Red</option></select>'
            : '<strong class="' + side + '">' + teamName[side] + '</strong>'
      return (
        '<div class="member"><span>' +
        escapeText(p.name) +
        '</span>' +
        (text ? '<small>' + text + '</small>' : '') +
        tag +
        '</div>'
      )
    })
    .join('')
  const hint = holdout
    ? '100 overshield recharges after 2.25s without damage. Kills restore 20 HP. Drop captains to break a push.'
    : mode === 'ctf'
      ? 'Touch their flag and bring it home. Your flag must be at base to score.'
      : mode === 'tdm'
        ? 'Attack with your squad. Friendly fire is off.'
        : 'Everyone is a target. Watch your back.'
  const vs = holdout
    ? (members.length > 1 ? members.length + ' defenders' : 'Solo defense') +
      ' · ' +
      initialWave(members.length).lives +
      ' extra lives'
    : mode === 'ffa'
      ? members.length + ' players'
      : blue + ' blue  /  ' + red + ' red'
  const mapButtons = host
    ? '<div class="map-tabs">' +
      mapIds
        .map(
          k =>
            '<button id="map-' +
            k +
            '" aria-label="' +
            maps[k].name +
            '" aria-pressed="' +
            (k === map) +
            '">' +
            maps[k].number +
            '</button>',
        )
        .join('') +
      '</div>'
    : ''
  const arrows = host
    ? '<button id="previous" aria-label="Previous map">' +
      icon(ChevronLeft) +
      '</button><button id="next" aria-label="Next map">' +
      icon(ChevronRight) +
      '</button>'
    : ''
  const invite = code ? inviteMarkup(code) : ''
  const mapCard =
    '<div class="map-card"><div class="map-heading"><div><small>Map ' +
    plan.number +
    ' &nbsp; / &nbsp; ' +
    plan.halfX * 2 +
    ' × ' +
    plan.halfZ * 2 +
    ' m</small><h3>' +
    plan.name +
    '</h3></div>' +
    arrows +
    '</div>' +
    '<button class="plan-art" id="tactics" aria-label="Expand tactical map" title="View routes and sightlines">' +
    '<img alt="" src="' +
    previews['./maps/previews/' + map + '.webp'] +
    '">' +
    diagram(plan, true, false) +
    '<span>' +
    icon(Maximize2) +
    'Routes</span></button>' +
    mapButtons +
    '<div class="legend"><span><b>P</b>Pump</span><span><b>S</b>Scout</span><span><b>G</b>GL2</span></div>' +
    '<div class="caption">' +
    plan.description +
    '</div><p>' +
    plan.tactic +
    '</p></div>'
  const rules =
    '<div class="match-options"><div class="caption">Mode</div><div class="modes">' +
    (host ? modeIds.map(option).join('') : option(mode)) +
    '</div>' +
    '<div class="objective">' +
    modes[mode].goal +
    '</div>' +
    (code && !holdout ? '' : '<p>' + hint + '</p>') +
    botControl +
    difficultyControl(difficulty, host, count, holdout) +
    (code
      ? '<div class="caption players">' +
        (holdout ? 'Defenders  ' : 'Players  ') +
        members.length +
        ' / ' +
        capacity +
        '</div>' +
        people
      : '<div class="caption solo-count">' +
        vs +
        '</div><p>Start with the R30 and K12. Hold <kbd>Q</kbd> or <kbd>E</kbd> to lean. Aim while crouched to peek. Press <kbd>F</kbd> to take weapons or ammo.</p>') +
    (host
      ? '<button class="row primary" id="start" ' +
        (!valid ? 'disabled' : '') +
        '>' +
        (valid ? 'Start match' : members.length < 2 ? 'Waiting for players' : 'Select both teams') +
        icon(ArrowRight) +
        '</button>'
      : '<p>Waiting for host to start…</p>') +
    (code ? '<button class="text" id="leave">Leave lobby</button>' : '') +
    '</div>'
  show(
    code ? 'Private lobby' : 'Solo play',
    invite + '<div class="setup">' + mapCard + rules + '</div>',
    leave,
  )
  get('dialog').classList.add('wide')
  get('tactics').onclick = () => {
    const key =
      '<div class="route-key"><span>Direct route</span><span>Flank</span><span>Sightline</span><span>Vantage</span></div>'
    const markers = holdout
      ? '<div class="marker-key"><span class="blue">▲ Defenders</span><span class="red">▲ Raiders</span><span class="red">◇ ' +
        (map === 'metro' ? 'Train doors' : map === 'court' ? 'Rappel' : 'Boat / air') +
        '</span><span>▴▴ Ramp</span><span>▧ Deck</span></div>'
      : '<div class="marker-key"><span class="blue">▲ Blue</span><span class="red">▲ Red</span><span>▲ FFA</span><span>▴▴ Ramp</span><span>▧ Deck</span></div>'
    const weapons =
      '<div class="legend"><span><b>P</b>Pump</span><span><b>S</b>Scout</span><span><b>G</b>GL2</span></div>'
    show(
      plan.name,
      '<div class="caption">' +
        plan.halfX * 2 +
        ' × ' +
        plan.halfZ * 2 +
        ' m · North up · 2 m grid</div>' +
        '<div class="full-plan">' +
        diagram(plan) +
        '</div>' +
        key +
        markers +
        weapons +
        '<p>' +
        plan.tactic +
        '</p><button id="map-back" class="text">Back to setup</button>',
      () => setup(options),
    )
    get('dialog').classList.add('wide', 'tactics')
    get('map-back').onclick = () => setup(options)
  }
  if (code) {
    get('leave').onclick = leave
    bindInvite(code)
  }
  if (!host) return
  bindDifficulty(data, refresh)
  const change = (map: MapId, mode: Mode) => {
    if (mapSlot(data.mode) !== mapSlot(mode)) {
      if (code) {
        const previous = lobbyBots.get(data) ?? { holdoutMap: 0, arenaMap: 3 }
        previous[mapSlot(data.mode)] = data.bots
        lobbyBots.set(data, previous)
        data.bots = Math.min(capacity - data.members.length, previous[mapSlot(mode)])
      } else data.bots = soloBots(mode)
      map = savedMap(mode)
    }
    localStorage[mapSlot(mode)] = map
    localStorage.map = selected.map = data.map = map
    localStorage.mode = selected.mode = data.mode = mode
    preview(selected)
    refresh()
  }
  for (const key of mapIds) get('map-' + key).onclick = () => change(key, mode)
  for (const key of modeIds) get('mode-' + key).onclick = () => change(map, key)
  get('previous').onclick = () => change(mapIds[(index + mapIds.length - 1) % mapIds.length], mode)
  get('next').onclick = () => change(mapIds[(index + 1) % mapIds.length], mode)
  function changeBots(n: number) {
    data.bots = n
    if (!code) localStorage[botSlot(mode)] = n
    refresh()
  }
  get('less').onclick = () => changeBots(count - 1)
  get('more').onclick = () => changeBots(count + 1)
  if (balanceButton) get('balance').onclick = () => changeBots(count + balance)
  for (const [i, p] of data.members.entries()) {
    const select = get('side-' + i) as HTMLSelectElement | null
    if (!select) continue
    select.onchange = () => {
      const side = select.value
      if (side === 'blue' || side === 'red') {
        if (data.members.filter(m => m.preference === side).length < capacity / 2) p.preference = side
      } else delete p.preference
      refresh()
    }
  }
  get('start').onclick = () => {
    if (valid) start(members, { map, mode, difficulty })
  }
}
