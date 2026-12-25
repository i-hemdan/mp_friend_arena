import './style.css'
import './match.css'
import {
  createElement,
  UserRound,
  Crosshair,
  Users,
  LogIn,
  Pencil,
  Keyboard,
  Settings,
  ChevronRight,
  Copy,
  Check,
  X,
  Plus,
  Minus,
  Expand,
  Shrink,
  Volume2,
  VolumeX,
} from 'lucide'
import { maps } from './maps/index.ts'
import { Match } from './game.ts'
import { modes, teamName, type State } from './rules.ts'
import { volume } from './audio.ts'
import { get, escapeText, scores } from './hud.ts'
import { selected, setup, preview } from './setup.ts'
import { callsign, inviteFromHash, type Lobby } from './protocol.ts'
import type { Room } from './room.ts'
import { config, Play, prepare } from './play.ts'

const icons = {
  user: UserRound,
  target: Crosshair,
  users: Users,
  join: LogIn,
  edit: Pencil,
  keyboard: Keyboard,
  settings: Settings,
  next: ChevronRight,
  copy: Copy,
  check: Check,
  close: X,
  plus: Plus,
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
let botCount = 3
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
function home() {
  connectionId++
  play?.dispose()
  play = undefined
  room?.close()
  room = undefined
  hide()
}
function error(message: string) {
  home()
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
    ['Jump / Stand', 'Space'],
    ['Crouch', 'C / Hold Ctrl'],
    ['Prone', 'Z'],
    ['Switch weapon', 'Q / Wheel / 1 2'],
    ['Take weapon', 'E'],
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
  const data: Lobby = { ...selected, members: [{ id: 'host', name: name(), bot: false }], bots: botCount }
  setup({
    id: 'host',
    host: true,
    data,
    refresh: () => {
      botCount = data.bots
      solo()
    },
    leave: hide,
    start: (members, rules) => begin(new Match(members, rules)),
    show,
  })
}
get('solo').onclick = solo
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
    leave: home,
    start: (members, rules) => begin(new Match(members, rules)),
    show,
  })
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
        game(state) {
          if (play) play.state = state
          else begin(state)
        },
        leave(id) {
          if (!play?.match) return
          play.match.remove(id)
          const { mode, players } = play.match.state
          if (players.length < 2 || (mode !== 'ffa' && new Set(players.map(p => p.team)).size < 2))
            room?.sync()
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
  show(
    room ? (play?.state.waiting.length ? 'Waiting for players' : 'Match live') : 'Paused',
    (room && !play?.state.waiting.length ? '<p>The match continues while this menu is open.</p>' : '') +
      action('Resume') +
      (room?.host && play?.state.waiting.length
        ? '<button class="text" id="return">Return to lobby</button>'
        : '') +
      '<button class="text" id="bindings">Controls</button><button class="text" id="options">Settings</button><button class="text" id="exit">Leave match</button>',
    resume,
  )
  get('start').onclick = resume
  if (get('return')) get('return').onclick = () => room?.sync()
  get('bindings').onclick = () => controls(pause)
  get('options').onclick = () => settings(pause)
  get('exit').onclick = home
}
function finish(state: State) {
  const winner = state.players.find(p => p.id === state.winner)
  const side = state.winner === 'blue' || state.winner === 'red' ? state.winner : undefined
  const title = side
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
  get('exit').onclick = home
}
function begin(source: Match | State) {
  const match = source instanceof Match ? source : undefined
  const state = source instanceof Match ? source.state : source
  try {
    prepare(state)
  } catch (e) {
    console.error(e)
    error('WebGL 2 is required. Enable hardware acceleration and reload.')
    return
  }
  if (room) room.playing = true
  play = new Play(state, room, match, pause, finish)
  if (match) {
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
    )
    get('start').onclick = resume
  }
}
