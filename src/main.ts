import './style.css'
import './match.css'
import {
  createElement,
  UserRound,
  Crosshair,
  Users,
  LogIn,
  RotateCcw,
  Pencil,
  Keyboard,
  Settings,
  ChevronRight,
  Copy,
  Check,
  X,
  Plus,
  Shield,
  Minus,
  Expand,
  Shrink,
  Volume2,
  VolumeX,
} from 'lucide'
import { maps } from './maps/index.ts'
import { Match } from './game.ts'
import { botDifficulty, difficulties, modes, teamName, type State } from './rules.ts'
import { volume, warmSounds } from './audio.ts'
import { warmTextures } from './models/kit.ts'
import { warmSurfaces } from './arenas/materials.ts'
import { hideLobby, lastLobby } from './tickets.ts'
import { reservationSeconds, type Offer } from './seats.ts'
import { get, escapeText, scores, botSummary } from './hud.ts'
import {
  selected,
  soloBots,
  setup,
  preview,
  inviteMarkup,
  bindInvite,
  difficultyControl,
  bindDifficulty,
} from './setup.ts'
import { callsign, inviteFromHash, type Lobby } from './protocol.ts'
import type { Room } from './room.ts'
import { config, Play, prepare } from './play.ts'

const icons = {
  user: UserRound,
  target: Crosshair,
  users: Users,
  join: LogIn,
  rejoin: RotateCcw,
  edit: Pencil,
  keyboard: Keyboard,
  settings: Settings,
  next: ChevronRight,
  copy: Copy,
  check: Check,
  close: X,
  plus: Plus,
  shield: Shield,
  minus: Minus,
  expand: Expand,
  shrink: Shrink,
  on: Volume2,
  off: VolumeX,
}
function icon(key: keyof typeof icons) {
  return createElement(icons[key], { 'aria-hidden': 'true' }).outerHTML
}
document
  .querySelectorAll<HTMLElement>('[data-i]')
  .forEach(e => (e.outerHTML = icon(e.dataset.i as keyof typeof icons)))
preview(selected)
const input = get('name') as HTMLInputElement
input.value = localStorage.callsign || 'Agent 01'
input.onfocus = () => input.select()
input.onchange = () => {
  localStorage.callsign = input.value = callsign(input.value)
}
const name = () => callsign(input.value)
const modal = get('dialog') as HTMLDialogElement
let room: Room | undefined
let connectionId = 0
let play: Play | undefined
let onBack: () => void
const hide = () => modal.close()
function show(title: string, content: string, back?: () => void) {
  modal.className = ''
  onBack = back ?? (() => {})
  modal.innerHTML =
    (back ? '<button class="close" aria-label="Close">' + icon('close') + '</button>' : '') +
    '<h2>' +
    escapeText(title) +
    '</h2>' +
    content
  if (back) modal.querySelector('button.close')!.addEventListener('click', back)
  if (!modal.open) modal.showModal()
}
// Rapid Escape navigation can make a native dialog's cancel event
// non-cancellable. Handle the keystroke before the browser closes the
// replacement view (for example, when leaving the tactical map).
document.addEventListener('keydown', e => {
  if (!modal.open || e.key !== 'Escape') return
  e.preventDefault()
  if (!e.repeat) onBack()
})
modal.oncancel = e => {
  e.preventDefault()
  onBack()
}
function action(label: string, id = 'start', disabled = false) {
  return `<button id="${id}" class="row primary" ${disabled ? 'disabled' : ''}>${label}</button>`
}
function refreshRecent() {
  const code = lastLobby()
  get('recent').hidden = !code
  if (!code) return
  get('recent-code').textContent = code
  get('rejoin').onclick = () => connect(code)
  get('dismiss').onclick = () => {
    hideLobby(code)
    refreshRecent()
  }
}
refreshRecent()
window.addEventListener('storage', refreshRecent)
window.addEventListener('pagehide', () => {
  if (room) home()
})
function home() {
  connectionId++
  play?.dispose()
  play = undefined
  room?.close()
  room = undefined
  hide()
  refreshRecent()
}
function error(message: string, wait?: number) {
  const code = room?.code
  home()
  if (code && typeof wait === 'number' && Number.isFinite(wait)) {
    show(
      wait > 0 ? 'Match full' : 'Connection lost',
      '<div class="caption">Lobby ' +
        escapeText(code) +
        '</div><p>' +
        escapeText(message) +
        '</p>' +
        '<p id="countdown"></p>' +
        action('Try again') +
        '<button class="text" id="cancel">Back to menu</button>',
      hide,
    )
    get('start').onclick = () => connect(code)
    get('cancel').onclick = hide
    if (wait > 0) {
      const line = get('countdown')
      const until = performance.now() + Math.min(reservationSeconds, wait) * 1000
      function update() {
        if (!modal.open || !line.isConnected) return
        const seconds = Math.ceil((until - performance.now()) / 1000)
        line.textContent =
          seconds > 0
            ? 'Next reservation expires in ' + seconds + 's.'
            : 'A spot may be available. Try again.'
        if (seconds > 0) window.setTimeout(update, 1000)
      }
      update()
    }
    return
  }
  show('Unable to play', '<p>' + escapeText(message) + '</p>' + action('Back to menu'), hide)
  get('start').onclick = hide
}
function volumeIcon() {
  const button = get('sound')
  button.innerHTML = icon(config.volume ? 'on' : 'off')
  button.title = config.volume ? 'Mute' : 'Unmute'
  button.setAttribute('aria-label', button.title)
}
volumeIcon()
get('sound').onclick = () => {
  if (config.volume) localStorage.lastVolume = config.volume
  config.volume = config.volume ? 0 : Number(localStorage.lastVolume || 60)
  localStorage.volume = config.volume
  volume(config.volume)
  volumeIcon()
}
get('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    show('Fullscreen', '<p>Fullscreen is unavailable in this browser window.</p>', hide)
  }
}
document.onfullscreenchange = () =>
  (get('fullscreen').innerHTML = icon(document.fullscreenElement ? 'shrink' : 'expand'))

function settings(back: () => void) {
  function slider(label: string, key: keyof typeof config, min: number, max: number) {
    return `<label class="setting"><span>${label}</span><input type="range" id="${key}" min="${min}" max="${max}" value="${config[key]}"><output>${config[key]}</output></label>`
  }
  show(
    'Settings',
    slider('Mouse sensitivity', 'sensitivity', 1, 10) +
      slider('Field of view', 'fov', 60, 100) +
      slider('Volume', 'volume', 0, 100) +
      slider('Announcer', 'announcer', 0, 100) +
      slider('Camera shake', 'shake', 0, 100) +
      slider('Head bob', 'bob', 0, 100) +
      slider('Weapon sway', 'sway', 0, 100) +
      action('Done'),
    back,
  )
  for (const key of Object.keys(config) as (keyof typeof config)[]) {
    const range = get(key) as HTMLInputElement
    range.oninput = () => {
      localStorage[key] = range.value
      config[key] = Number(range.value)
      if (key === 'volume') volume(config.volume)
      range.nextElementSibling!.textContent = range.value
      volumeIcon()
    }
  }
  get('start').onclick = back
}
function controls(back: () => void) {
  const bindings = [
    ['Move', 'W A S D'],
    ['Look', 'Mouse'],
    ['Fire / Aim', 'Left / Right click'],
    ['Sprint', 'Shift'],
    ['Jump / Vault / Stand', 'Space'],
    ['Lean left / right', 'Hold Q / E'],
    ['Peek over cover', 'Aim while crouched'],
    ['Slide', 'C while sprinting'],
    ['Toggle crouch', 'C'],
    ['Prone', 'Z'],
    ['Switch weapon', 'Wheel / 1 2'],
    ['Take weapon / Ammo', 'F'],
    ['Reload', 'R'],
    ['Scores', 'Tab'],
    ['Menu', 'Esc'],
  ]
  show(
    'Controls',
    bindings.map(([label, key]) => `<div class="bind">${label}<kbd>${key}</kbd></div>`).join('') +
      action('Done'),
    back,
  )
  get('start').onclick = back
}
get('controls').onclick = () => controls(hide)
get('settings').onclick = () => settings(hide)

function solo() {
  const data: Lobby = {
    ...selected,
    members: [{ id: 'host', name: name(), bot: false }],
    bots: soloBots(selected.mode),
  }
  setup({
    id: 'host',
    host: true,
    data,
    refresh: solo,
    leave: hide,
    start: (members, rules) => begin(new Match(members, rules)),
    show,
  })
}
get('solo').onclick = solo
function confirmClose(back: () => void) {
  show(
    'Close lobby?',
    '<p>This will disconnect everyone. Only the host can keep this lobby open.</p>' +
      action('Keep lobby open') +
      '<button class="text" id="close-lobby">Close lobby for everyone</button>',
    back,
  )
  get('start').onclick = back
  get('close-lobby').onclick = home
}
function lobby(data: Lobby) {
  play?.dispose()
  play = undefined
  if (!room) return
  const { host, code, id } = room
  setup({
    id,
    host,
    code,
    data,
    refresh: () => room!.sync(),
    leave: host && data.members.length > 1 ? () => confirmClose(() => lobby(data)) : home,
    start: (members, rules) => begin(new Match(members, rules)),
    show,
  })
}
function offer({ map, mode, kind, difficulty }: Offer, enter: () => void) {
  warmTextures()
  warmSurfaces(map)
  warmSounds()
  const text = {
    rejoin: 'Take back control with your current gear and score.',
    replace:
      mode === 'holdout'
        ? 'Take over an allied defender with their current gear and score.'
        : difficulty
          ? 'Take over a bot with its current gear and score. Bot difficulty is ' +
            difficulties[botDifficulty(difficulty)] +
            '.'
          : 'Take over a bot with its current gear and score.',
    spawn:
      mode === 'holdout'
        ? 'Join the defenders in the current wave.'
        : mode === 'ffa'
          ? 'Spawn into the current round.'
          : 'Join the smaller team at a team spawn.',
  }
  show(
    kind === 'rejoin' ? 'Rejoin match' : 'Match in progress',
    '<div class="caption">' +
      maps[map].name +
      ' · ' +
      modes[mode].name +
      '</div>' +
      '<p>' +
      text[kind] +
      '</p>' +
      action('Enter arena') +
      '<button class="text" id="cancel">Cancel</button>',
    home,
  )
  get('cancel').onclick = home
  get('start').onclick = () => {
    const button = get('start') as HTMLButtonElement
    button.disabled = true
    button.textContent = 'Entering…'
    enter()
  }
}
async function connect(code?: string) {
  const id = ++connectionId
  show(
    code ? 'Joining lobby' : 'Creating lobby',
    '<p>Connecting to PeerJS…</p><button class="text" id="cancel">Cancel</button>',
    home,
  )
  get('cancel').onclick = home
  try {
    const { Room } = await import('./room.ts')
    if (connectionId !== id) return
    room = new Room(
      name(),
      code,
      {
        fail: error,
        lobby,
        input(id, c, life) {
          play?.receive(id, c, life)
        },
        offer,
        game(state, entered) {
          if (play) play.state = state
          else begin(state, entered)
        },
      },
      selected,
    )
  } catch {
    if (connectionId === id) error('Peer connections are unavailable in this browser.')
  }
}
get('host').onclick = () => connect()
function joinLobby(invite = '') {
  show(
    'Join lobby',
    '<form id="form">' +
      '<label for="guest-name" class="caption">Callsign</label>' +
      '<div class="field"><input id="guest-name" maxlength="16" autocomplete="off" /></div>' +
      '<label for="code" class="caption">Invite code</label>' +
      '<input id="code" placeholder="XXXXXX" required minlength="6" maxlength="6" pattern="[A-Za-z2-9]{6}" autocomplete="off" spellcheck="false" />' +
      action('Join lobby') +
      '</form>',
    hide,
  )
  const code = get('code') as HTMLInputElement
  const guest = get('guest-name') as HTMLInputElement
  guest.value = input.value
  code.value = invite
  if (invite) guest.select()
  else code.focus()
  code.oninput = () => (code.value = code.value.toUpperCase().replace(/[^A-Z2-9]/g, ''))
  get('form').onsubmit = e => {
    e.preventDefault()
    localStorage.callsign = input.value = callsign(guest.value)
    connect(code.value.toUpperCase())
  }
}
get('join').onclick = () => joinLobby()

function openInvite() {
  const code = inviteFromHash(location.hash)
  if (!code || room || play || modal.open) return
  // Don't connect or request pointer lock just because somebody opened a link.
  history.replaceState(history.state, '', location.pathname + location.search)
  joinLobby(code)
}
window.addEventListener('hashchange', openInvite)
openInvite()

function resume() {
  hide()
  play?.resume()
}
function pause() {
  if (!play) return
  const { state } = play
  const waiting = !!state.waiting.length
  const note = !room
    ? ''
    : room.host
      ? waiting
        ? 'The round starts once everyone enters.'
        : 'The round continues while this menu is open.'
      : 'If you leave, a bot holds your spot for ' +
        reservationSeconds +
        ' seconds. Rejoin from this browser.'
  show(
    room ? (waiting ? 'Waiting for players' : 'Match live') : 'Paused',
    (room
      ? inviteMarkup(room.code) + '<p>' + note + '</p>'
      : difficultyControl(state.difficulty, true, state.players.length - 1, !!state.wave)) +
      action('Resume') +
      '<button class="text" id="bindings">Controls</button><button class="text" id="options">Settings</button>' +
      (room?.host
        ? '<button class="text" id="return">' +
          (waiting ? 'Return to lobby' : 'End round and return to lobby') +
          '</button>'
        : '') +
      '<button class="text" id="exit">' +
      (room?.host ? 'Close lobby' : 'Leave match') +
      '</button>',
    resume,
  )
  if (room) bindInvite(room.code)
  else bindDifficulty(state)
  get('start').onclick = resume
  if (get('return')) get('return').onclick = () => room?.sync()
  get('bindings').onclick = () => controls(pause)
  get('options').onclick = () => settings(pause)
  get('exit').onclick = room?.host ? () => confirmClose(pause) : home
}
function finish(state: State) {
  const winner = state.players.find(p => p.id === state.winner)
  const side = state.winner === 'blue' || state.winner === 'red' ? state.winner : undefined
  const title = state.wave
    ? side === 'blue'
      ? 'All waves cleared'
      : 'Squad eliminated'
    : side
      ? teamName[side] + ' wins'
      : state.winner === play?.id
        ? 'Victory'
        : (winner?.name ?? 'Agent') + ' wins'
  show(
    title,
    '<div class="caption">' +
      maps[state.map].name +
      ' · ' +
      modes[state.mode].name +
      botSummary(state) +
      '</div>' +
      scores(state, play!.id) +
      (!room
        ? action('Play again')
        : room.host
          ? action('Return to lobby')
          : '<p>Waiting for host to return to lobby…</p>') +
      '<button class="text" id="exit">Main menu</button>',
  )
  modal.classList.add('results')
  if (get('start'))
    get('start').onclick = () => {
      if (room) room.sync()
      else {
        home()
        solo()
      }
    }
  get('exit').onclick = room?.host ? () => confirmClose(() => finish(state)) : home
}
function begin(source: Match | State, entered = false) {
  const match = source instanceof Match ? source : undefined
  const state = source instanceof Match ? source.state : source
  try {
    prepare(state)
  } catch (e) {
    console.error(e)
    error('WebGL 2 is required. Enable hardware acceleration and reload.')
    return
  }
  play = new Play(state, room, match, pause, finish)
  if (match || (entered && document.hasFocus() && navigator.userActivation.isActive)) {
    resume()
  } else {
    show(
      'Match ready',
      '<p>' +
        maps[state.map].name +
        ' · ' +
        modes[state.mode].name +
        '<br>' +
        modes[state.mode].goal +
        '</p>' +
        action('Enter arena'),
      home,
    )
    get('start').onclick = resume
  }
}
