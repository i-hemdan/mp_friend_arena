import { createElement, Flag, ChevronDown, House, Shield, ChevronsDown, Crosshair, Bomb } from 'lucide'
import { vehicleNames } from './insertions.ts'
import { smokeDepth } from './equipment.ts'
import { nearbyPad } from './arsenal.ts'
import { nearbyDrop, pickupFeedback, transfer } from './salvage.ts'
import { chargeDelay, overshieldMax } from './holdout.ts'
import { maps } from './maps/index.ts'
import { zoneAt, type Team, type Position } from './maps/plan.ts'
import { clamp, eyeOf, poses, visible, gap, type Body } from './physics.ts'
import {
  botDifficulty,
  carrying,
  difficulties,
  hostile,
  home,
  modes,
  opposite,
  teamName,
  teams,
  weaponOf,
  weapons,
  type Drop,
  type Player,
  type Side,
  type State,
} from './rules.ts'
import type { View } from './view.ts'

export const get = (id: string) => document.getElementById(id)!
export const escapeText = (value: string) =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const flagIcon = createElement(Flag).outerHTML
const baseIcon = createElement(House).outerHTML
const allyIcon = createElement(ChevronDown).outerHTML
const shieldIcon = createElement(Shield).outerHTML
const ingressIcon = createElement(ChevronsDown).outerHTML
const targetIcon = createElement(Crosshair).outerHTML
const dangerIcon = createElement(Bomb).outerHTML
function label(el: Element, value: string) {
  if (el.textContent !== value) el.textContent = value
}

export function botSummary(s: State) {
  if (s.wave)
    return (
      ' · ' + difficulties[s.difficulty] + ' · ' + s.score.blue + ' / ' + modes.holdout.limit + ' cleared'
    )
  return s.difficulty && s.players.some(p => p.bot)
    ? ' · ' + difficulties[botDifficulty(s.difficulty)] + ' bots'
    : ''
}

export function scores(state: State, id: string) {
  const ctf = state.mode === 'ctf'
  const sides: Side[] = state.wave ? ['blue'] : state.mode === 'ffa' ? ['free'] : teams
  return sides
    .map(side => {
      const title = state.wave
        ? 'Defenders  ·  ' + state.players.reduce((a, p) => a + (p.raider ? 0 : p.kills), 0) + ' kills'
        : side === 'free'
          ? 'Callsign'
          : teamName[side] + '  ·  ' + state.score[side]
      return (
        '<div class="score heading ' +
        side +
        '"><span>' +
        title +
        '</span>' +
        (ctf ? '<small title="Captures">C</small><small title="Returns">R</small>' : '') +
        '<small title="Kills">K</small><small title="Deaths">D</small></div>' +
        state.players
          .filter(p => p.team === side)
          .sort((a, b) => b.captures - a.captures || b.kills - a.kills || a.deaths - b.deaths)
          .map(
            p =>
              '<div class="score ' +
              (p.id === id ? 'you' : '') +
              '"><span>' +
              escapeText(p.name) +
              (p.bot ? ' <small>BOT</small>' : '') +
              '</span>' +
              (ctf ? '<b>' + p.captures + '</b><b>' + p.returns + '</b>' : '') +
              '<b>' +
              p.kills +
              '</b><b>' +
              p.deaths +
              '</b></div>',
          )
          .join('')
      )
    })
    .join('')
}

function objective(s: State, me: Player) {
  if (s.wave) {
    const w = s.wave
    if (w.startsAt) {
      if (!s.score.blue) return 'Holdout   /   Shared lives • +20 HP per kill'
      return s.score.blue % 3
        ? 'Wave clear   /   Health, shield and ammo restored'
        : 'Sector secured   /   Extra lives awarded'
    }
    if (w.number === modes.holdout.limit)
      return w.wardenDown
        ? 'Warden down   /   Clear the remaining raiders'
        : 'Final wave   /   Destroy the Warden and his escort'
    if (!w.lives) return 'No reinforcements   /   Survive to regroup'
    return ''
  }
  if (me.team === 'free') return ''
  if (s.mode === 'tdm') return 'Team ' + teamName[me.team]
  const own = s.flags[me.team],
    other = s.flags[opposite(me.team)]
  if (carrying(s, me))
    return home(own) ? 'Flag secured   /   Take it home' : 'Carrying flag   /   Recover yours to score'
  if (own.carrier) return 'Intercept the flag carrier'
  if (own.dropped) return 'Return your flag   /   ' + Math.ceil(own.dropped) + 's'
  if (other.carrier) return 'Escort your flag carrier'
  return 'Steal the ' + other.team + ' flag'
}

function regroup(s: State) {
  return s.wave?.number === modes.holdout.limit ? 'Final wave' : 'Regroup next wave'
}

function hint(s: State, p: Player, drop?: Drop) {
  if (s.waiting.length) {
    const who =
      s.waiting.length === 1
        ? s.players.find(q => q.id === s.waiting[0])?.name
        : s.waiting.length + ' players'
    return 'Waiting for ' + who
  }
  if (p.eliminated) return 'Out of lives   /   ' + regroup(s)
  if (!p.hp)
    return (
      'Eliminated by ' +
      p.killer +
      '   /   ' +
      (p.respawn > 0 ? 'Respawn ' + Math.ceil(p.respawn) : 'Finding cover')
    )
  if (drop) {
    const { owned, rounds } = transfer(p, drop)
    const name = weapons[drop.key].name
    return owned
      ? 'F   ' + name + ' ammo   +' + rounds
      : 'F   Swap ' + weapons[weaponOf(p).key].name + ' for ' + name + '   +' + rounds
  }
  if (p.reload) return 'Reloading'
  const pad = nearbyPad(s, p)
  if (pad && !p.swap) {
    const spec = weapons[pad.weapon]
    if (pad.remaining > 0) return spec.name + '   /   ' + Math.ceil(pad.remaining) + 's'
    const existing = p.slots.find(g => g.key === pad.weapon)
    if (existing)
      return (
        spec.name +
        (existing.ammo === spec.size && existing.reserve === spec.reserve
          ? '   /   Full'
          : '   /   F   Refill')
      )
    return 'F   Swap ' + weapons[weaponOf(p).key].name + ' for ' + spec.name
  }
  if (p.shield) return 'Protected   /   ' + (Math.ceil(p.shield * 10) / 10).toFixed(1) + 's'
  const gun = weaponOf(p)
  if (gun.ammo <= weapons[gun.key].size * 0.2 && gun.reserve !== 0) return 'R   Reload'
  return ''
}

function goal(s: State, me: Player) {
  const mode = modes[s.mode]
  if (s.wave) {
    const { number, lives, startsAt, remaining } = s.wave
    const stage = startsAt
      ? 'Starts in ' + Math.max(1, Math.ceil(startsAt - s.time)) + 's'
      : remaining + ' left'
    return (
      '<b>Wave ' +
      number +
      ' / ' +
      mode.limit +
      '</b><i></i>' +
      stage +
      '<i></i><b class="' +
      (lives ? 'blue' : 'red') +
      '">' +
      lives +
      (lives === 1 ? ' life' : ' lives') +
      '</b>'
    )
  }
  if (me.team === 'free') return '<b>' + me.kills + '</b> / ' + mode.limit + ' Kills <i></i> FFA'
  return (
    '<b class="blue ' +
    (me.team === 'blue' ? 'mine' : '') +
    '">Blue ' +
    s.score.blue +
    '</b><i></i>' +
    s.mode.toUpperCase() +
    ' / ' +
    mode.limit +
    '<i></i><b class="red ' +
    (me.team === 'red' ? 'mine' : '') +
    '">' +
    s.score.red +
    ' Red</b>'
  )
}

export class Hud {
  private deaths = new Map<string, number>()
  private lastFeed = -10
  private marks: HTMLElement[] = []
  private scoreText = ''
  private goalText = ''
  private compass = get('location').querySelector('b')!
  private area = get('location').querySelector('span')!
  private health = get('health').querySelector('b')!
  private layer = get('overshield')
  private charge = this.layer.querySelector('meter')!
  private chargeText = this.layer.querySelector('b')!
  private chargeLabel = this.layer.querySelector('small')!
  private meter = get('health').querySelector('meter')!
  private ammo = get('ammo').querySelector('b')!
  private primary = get('ammo').querySelector('span')!
  private secondary = get('ammo').querySelector('small')!

  constructor() {
    get('markers').replaceChildren()
    get('board').hidden = true
    get('damage').style.opacity = get('direction').style.opacity = '0'
  }

  private markers(view: View, s: State, me: Player, scoped = false) {
    let index = 0
    const placed: { x: number; y: number }[] = []
    const marker = (
      position: Position,
      offset: number,
      team: Team | 'free',
      icon: string,
      text = '',
      ally = false,
    ) => {
      const pt = view.marker(position, offset)
      if (ally && pt.outside) return
      if (!ally && pt.distance < 2 && icon !== dangerIcon) return
      if (scoped && icon !== dangerIcon) return
      // Keep adjacent objective labels readable when both are off-screen
      // in the same direction. Prioritize flags over friendly name tags.
      const margin = 5500 / window.innerWidth
      pt.x = clamp(pt.x, margin, 100 - margin)
      for (const q of placed) {
        if (
          Math.abs(pt.x - q.x) * window.innerWidth < 10000 &&
          Math.abs(pt.y - q.y) * window.innerHeight < 4200
        ) {
          if (ally) return
          pt.y = q.y + ((q.y >= 66 ? -1 : 1) * 4300) / window.innerHeight
        }
      }
      placed.push(pt)
      let el = this.marks[index]
      if (!el) {
        el = document.createElement('div')
        get('markers').append(el)
        this.marks.push(el)
      }
      index++
      el.hidden = false
      el.className =
        'marker ' +
        team +
        (ally ? ' ally' : '') +
        (pt.outside ? ' outside' : '') +
        (icon === targetIcon || icon === ingressIcon ? ' raider' : icon === dangerIcon ? ' danger' : '')
      el.style.left = pt.x + '%'
      el.style.top = pt.y + '%'
      const markup =
        icon +
        (pt.outside ? (pt.x < 50 ? '‹ ' : '› ') : '') +
        escapeText(text) +
        (ally ? '' : '  ' + pt.distance + 'm')
      if (el.dataset.mark !== markup) {
        el.innerHTML = el.dataset.mark = markup
      }
    }
    if (me.team !== 'free' && me.hp) {
      if (s.wave) {
        const eye = eyeOf(me)
        for (const g of s.grenades)
          if (g.payload === 'frag' && gap(eye, g) < 8.2)
            marker(g, 0.34, 'red', dangerIcon, 'Frag ' + Math.max(0, g.life).toFixed(1) + 's')
        const v = s.wave.transport
        if (v && s.time < v.open + 1.1) {
          const point = v.points[1]
          marker(
            point,
            v.kind === 'air' || v.kind === 'rappel' ? 4.25 : 1.86,
            'red',
            ingressIcon,
            vehicleNames[v.kind],
          )
        }
        if (s.wave.inbound) {
          const gate = maps[s.map].front?.gates[s.wave.inbound.gate]
          marker(s.wave.inbound, 1.8, 'red', ingressIcon, gate?.name ?? 'Inbound')
        }
        for (const p of s.players)
          if (
            p.hp &&
            p.raider &&
            (s.wave.remaining <= 2 || p.raider.role === 'warden') &&
            smokeDepth(s, eye, eyeOf(p)) < 1
          )
            marker(p, poses[p.stance].height + 0.25, 'red', targetIcon, p.name)
      }
      if (s.mode === 'ctf') {
        for (const team of teams) {
          const f = s.flags[team],
            own = team === me.team
          if (f.carrier === me.id) continue
          if (own && home(f)) {
            marker(f, 2.64, team, baseIcon, carrying(s, me) ? 'Score' : 'Base')
          } else {
            marker(
              f,
              f.carrier ? 2.65 : 2.26,
              team,
              flagIcon,
              own ? 'Recover' : f.carrier ? 'Escort' : f.dropped ? 'Take' : 'Steal',
            )
          }
        }
        if (carrying(s, me) && !home(s.flags[me.team]))
          marker(maps[s.map].flags[me.team], 1.25, me.team, baseIcon, 'Base')
      }
      for (const p of s.players)
        if (p !== me && p.hp && p.team === me.team && !carrying(s, p))
          marker(p, poses[p.stance].height + 0.34, me.team, allyIcon, p.name, true)
    }
    if (me.hp)
      for (const p of s.players) {
        if (p.hp && p.shield > 0 && hostile(me, p) && visible(maps[s.map], eyeOf(me), eyeOf(p)))
          marker(p, poses[p.stance].height + 0.26, 'free', shieldIcon, '', true)
      }
    for (; index < this.marks.length; index++) this.marks[index].hidden = true
  }

  draw(view: View, s: State, me: Player, yaw: number, tab: boolean, viewer = me, pose: Body = me) {
    const t = s.time
    for (const p of s.players) {
      if (p.deaths > (this.deaths.get(p.id) ?? p.deaths)) {
        this.lastFeed = t
        label(get('feed'), p.killer + '  ▸  ' + p.name)
      }
      this.deaths.set(p.id, p.deaths)
    }
    const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
    label(this.compass, compass[((Math.round((-yaw * 4) / Math.PI) % 8) + 8) % 8])
    label(this.area, zoneAt(maps[s.map], me).split('|')[1])
    const shotAgo = t - me.hurtTime
    const shield = s.wave && me.overshield
    this.layer.hidden = shield === undefined
    if (shield !== undefined) {
      this.charge.value = shield
      label(this.chargeText, String(shield > 0 ? Math.max(1, Math.ceil(shield - 1e-7)) : 0))
      const charging = !!me.hp && shield < overshieldMax && shotAgo > chargeDelay
      this.layer.classList.toggle('charging', charging)
      this.layer.classList.toggle('broken', !shield)
      label(this.chargeLabel, charging ? 'Charging' : shield ? 'Overshield' : 'Depleted')
    }
    get('damage').classList.toggle('absorbed', !!shield)
    get('damage').classList.toggle('shattered', !shield && me.breakTime === me.hurtTime)
    get('damage').style.opacity = String(clamp(1 - shotAgo * 4, 0, 0.9))
    get('direction').style.opacity = String(clamp(1 - shotAgo, 0, 1))
    get('direction').style.transform = 'translate(-50%,-50%) rotate(' + (yaw - me.damageYaw) + 'rad)'
    const hit = get('hit'),
      age = t - me.hitTime
    const duration = me.feedback === 'kill' ? 0.34 : me.feedback === 'protected' ? 0.25 : 0.2
    const strength = clamp(1 - age / duration, 0, 1)
    if (hit.className !== me.feedback) hit.className = me.feedback
    hit.style.opacity = String(Math.min(1, strength * 2.2))
    hit.style.setProperty('--pop', String(0.93 + 0.37 * strength ** 3))
    const gun = weaponOf(me)
    const scoped = gun.key === 'scout' && view.zoom > 0.78 && !!me.hp
    get('scope').hidden = !scoped
    get('reticle').hidden = !me.hp || scoped
    get('reticle').className = gun.key === 'shotgun' ? 'shotgun' : view.zoom > 0.78 ? 'aimed' : ''
    get('markers').hidden = tab || (scoped && !s.grenades.some(g => g.payload === 'frag'))
    if (!get('markers').hidden) this.markers(view, s, me, scoped)
    get('feed').hidden = t - this.lastFeed > 3
    label(this.health, String(Math.ceil(me.hp)))
    this.meter.value = me.hp
    // Use the same body as the camera. A guest should not get a second
    // stance transition when the authoritative snapshot catches up.
    label(
      get('stance'),
      !me.hp
        ? ''
        : pose.climb
          ? 'Vault'
          : pose.slide
            ? 'Slide'
            : pose.lean
              ? pose.lean < 0
                ? 'Lean L'
                : 'Lean R'
              : pose.rise
                ? 'Peek'
                : pose.stance !== 'stand'
                  ? pose.stance
                  : me.sprinting
                    ? 'Sprint'
                    : '',
    )
    label(this.ammo, String(gun.ammo))
    const pickup = me.scavenged
    label(
      get('scavenged'),
      me.hp && pickup && s.time - pickup.at < pickupFeedback
        ? weapons[pickup.key].name + '   +' + pickup.rounds
        : '',
    )
    label(get('reserve'), '/ ' + (gun.reserve < 0 ? '∞' : gun.reserve))
    label(this.primary, weapons[gun.key].name)
    label(this.secondary, (me.active ? '1   ' : '2   ') + weapons[me.slots[1 - me.active].key].name)
    const heading = goal(s, me)
    if (this.goalText !== heading) get('goal').innerHTML = this.goalText = heading
    label(get('brief'), objective(s, me))
    get('brief').className = me.team
    const warden = s.wave && s.players.find(p => p.hp && p.raider?.role === 'warden')
    const boss = get('boss')
    boss.hidden = !warden || tab
    if (warden) {
      boss.style.setProperty('--remaining', String(warden.hp / warden.raider!.health))
      label(
        boss.querySelector('span')!,
        'Warden   /   ' + ['Siege', 'Advance', 'Pursuit'][(warden.raider!.phase ?? 1) - 1],
      )
    }
    label(get('events'), t - s.noticeTime < 2.7 ? s.notice : '')
    // Use the local camera to choose between two guns while the last
    // authoritative aim or position is still in flight.
    const local = s.drops.length ? { ...me, ...pose, yaw, pitch: view.camera.rotation.x } : me
    const focus = viewer === me && !me.swap && !s.waiting.length ? nearbyDrop(s, local) : undefined
    label(
      get('info'),
      viewer === me
        ? hint(s, local, focus)
        : 'Watching ' +
            me.name +
            (s.players.some(p => p !== me && p.hp && !p.raider) ? '   /   Space   Next teammate' : '') +
            '   /   ' +
            regroup(s),
    )
    get('board').hidden = !tab
    if (tab) {
      const board =
        '<h2>' +
        modes[s.mode].name +
        '</h2><div class="caption">' +
        maps[s.map].name +
        ' · ' +
        modes[s.mode].goal +
        botSummary(s) +
        '</div>' +
        scores(s, viewer.id)
      if (this.scoreText !== board) get('board').innerHTML = this.scoreText = board
    }
    return focus?.id ?? 0
  }
}
