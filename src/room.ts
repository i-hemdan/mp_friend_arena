import { Peer, type DataConnection } from 'peerjs'
import { readSnapshot, snapshot, type Snapshot } from './snapshot.ts'
import type { Match } from './game.ts'
import { defaults, type Rules, type Command, type State } from './rules.ts'
import { callsign, inviteCode, command, heartbeatDeadline, prefix, type Lobby } from './protocol.ts'
import { HostSeats, type Admission, type Offer } from './seats.ts'
import { rejoinKey, remember } from './tickets.ts'

type Packet =
  | Admission
  | { type: 'lobby'; lobby: Lobby }
  | { type: 'game'; round: number; state: Snapshot }
  | { type: 'closed' }
  | { type: 'ping' }
type Hooks = {
  fail: (message: string, wait?: number) => void
  lobby: (data: Lobby) => void
  input: (id: string, c: Command, life: number) => void
  game: (state: State, entered: boolean) => void
  offer: (offer: Offer, enter: () => void) => void
}
type Guest = { link: DataConnection; cursor: number }

// Even in the menu, while dead, or before the round has started, distinguish
// an idle player from a silent network failure with no WebRTC close event.
function watch(link: DataConnection, lost: () => void) {
  let deadline = heartbeatDeadline(performance.now())
  link.on('data', packet => {
    deadline = heartbeatDeadline(performance.now(), packet)
  })
  const timer = window.setInterval(() => {
    if (!link.open || performance.now() > deadline) {
      clearInterval(timer)
      lost()
      link.close()
    } else if (link.dataChannel.bufferedAmount < 8000) link.send({ type: 'ping' })
  }, 2000)
  link.on('close', () => clearInterval(timer))
  link.on('error', () => clearInterval(timer))
}

function reject(link: DataConnection, message: string, wait?: number) {
  if (link.open) link.send({ type: 'error', message, wait })
  window.setTimeout(() => link.close(), 500)
}

export class Room {
  private peer: Peer
  host: boolean
  code: string
  private hooks: Hooks
  id = 'host'
  private lobby: Lobby
  private seats?: HostSeats
  private closed = false
  private timer: number
  private guests = new Map<string, Guest>()
  private upstream?: DataConnection
  private ready = false
  private guestRound = 0
  private recent: State['shots'] = []

  constructor(name: string, code: string | undefined, hooks: Hooks, rules: Rules = defaults) {
    this.host = !code
    this.code = code ?? inviteCode()
    this.hooks = hooks
    this.lobby = {
      ...rules,
      members: [{ id: 'host', name, bot: false }],
      bots: rules.mode === 'holdout' ? 0 : 3,
    }
    if (this.host) this.seats = new HostSeats(this.lobby)
    this.peer = this.host ? new Peer(prefix + this.code) : new Peer()
    this.timer = window.setTimeout(
      () => this.fail('Connection timed out. Check your network and try again.'),
      16000,
    )
    this.peer.on('error', err => {
      if (this.closed) return
      if (
        this.ready &&
        (this.host || this.upstream?.open) &&
        ['network', 'socket-error', 'socket-closed'].includes(err.type)
      )
        return
      if (this.host && this.ready && ['peer-unavailable', 'webrtc', 'negotiation-failed'].includes(err.type))
        return
      this.fail(
        err.type === 'peer-unavailable'
          ? 'Lobby not found. Check the code and make sure everyone has refreshed the game.'
          : err.type === 'unavailable-id'
            ? 'Code in use. Please create another lobby.'
            : 'Could not connect to PeerJS. Check your network.',
      )
    })
    this.peer.on('disconnected', () => {
      if (this.closed || this.peer.destroyed) return
      window.setTimeout(() => {
        if (!this.closed && !this.peer.destroyed && this.peer.disconnected) this.peer.reconnect()
      }, 1500)
    })
    this.peer.on('open', () => {
      if (this.ready || this.closed) return
      this.ready = true
      if (this.host) {
        clearTimeout(this.timer)
        this.sync()
      } else this.connect(name)
    })
    this.peer.on('connection', link => {
      if (!this.seats || this.closed) return link.close()
      this.accept(link, this.seats)
    })
  }

  private connect(name: string) {
    const link = this.peer.connect(prefix + this.code, { reliable: true })
    this.upstream = link
    let entered = false
    const lost = () => this.fail('Try reconnecting if the host is still playing.', 0)
    link.on('open', () => {
      watch(link, lost)
      link.send({ type: 'hello', name, key: rejoinKey(this.code) })
    })
    link.on('close', lost)
    link.on('error', lost)
    link.on('data', raw => {
      if (this.closed) return
      const packet = raw as Packet
      if (packet.type === 'ping') return
      clearTimeout(this.timer)
      switch (packet.type) {
        case 'closed':
          remember(this.code)
          return this.fail('The host closed the lobby.')
        case 'error':
          return this.fail(packet.message, packet.wait)
        case 'offer':
          return this.hooks.offer(packet, () => {
            if (!link.open) return lost()
            entered = true
            link.send({ type: 'enter' })
          })
        case 'welcome':
          this.id = packet.id
          remember(this.code, packet.key)
          break
        case 'lobby':
          entered = false
          this.recent = []
          this.hooks.lobby(packet.lobby)
          break
        case 'game': {
          // A new guest or a new round builds the map inside hooks.game.
          if (this.guestRound !== packet.round && link.open) link.send({ type: 'ping', loading: true })
          // Packets can arrive between renders. Retain a short history on
          // the client without resending pellet data every snapshot.
          this.guestRound = packet.round
          const s = readSnapshot(packet.state)
          this.recent = this.recent.filter(shot => s.time >= shot.time && s.time - shot.time <= 0.36)
          this.recent.push(...s.shots)
          s.shots = this.recent
          this.hooks.game(s, entered)
          entered = false
          break
        }
      }
    })
  }

  private accept(link: DataConnection, seats: HostSeats) {
    let id = ''
    let request: { name: string; key?: string; offer?: Offer } | undefined
    let done = false
    const drop = () => {
      done = true
      if (this.closed || this.guests.get(id)?.link !== link) return
      this.guests.delete(id)
      seats.drop(id)
      if (!seats.match) this.sync()
    }
    link.on('close', drop)
    link.on('error', drop)
    link.on('open', () => watch(link, drop))
    link.on('data', raw => {
      if (this.closed || done || !link.open || !raw || typeof raw !== 'object') return
      const data = raw as { type?: string; name?: unknown; key?: unknown; life?: number; round?: number }
      if (data.type === 'ping') return
      if (id) {
        // A refresh can finish reconnecting before the old link closes.
        // Never accept input or disconnect a player via the superseded link.
        if (this.guests.get(id)?.link !== link) return
        if (data.type === 'leave') return drop()
        // Initial spawn time is zero every round, even on a fast rematch.
        if (!seats.match || data.round !== seats.round) return
        const c = command(data)
        if (c && typeof data.life === 'number') this.hooks.input(id, c, data.life)
        return
      }
      if (data.type === 'hello' && !request) {
        request = { name: callsign(data.name), key: typeof data.key === 'string' ? data.key : undefined }
      } else if (data.type !== 'enter' || !request?.offer) return
      const answer = seats.join(request.name, request.key, request.offer)
      if (answer.type === 'error') {
        done = true
        return reject(link, answer.message, answer.wait)
      }
      if (answer.type === 'offer') {
        request.offer = answer
        return link.send(answer)
      }
      id = answer.id
      request = undefined
      const previous = this.guests.get(id)
      const guest = { link, cursor: 0 }
      this.guests.set(id, guest)
      if (previous) reject(previous.link, 'You rejoined this game in another tab.')
      link.send(answer)
      if (seats.match) this.sendFrame(guest, snapshot(seats.match.state))
      else this.sync()
    })
  }

  start(match: Match) {
    this.seats?.start(match)
    for (const guest of this.guests.values()) guest.cursor = 0
  }
  sync() {
    if (!this.seats) return
    this.seats.finish()
    for (const { link } of this.guests.values()) {
      if (link.open) link.send({ type: 'lobby', lobby: this.lobby })
    }
    this.hooks.lobby(this.lobby)
  }
  private sendFrame(guest: Guest, state: Snapshot) {
    const { link, cursor } = guest
    if (!link.open || (!state.winner && link.dataChannel.bufferedAmount >= 64000)) return
    const shots = state.shots.filter(v => v.id > cursor)
    link.send({ type: 'game', round: this.seats!.round, state: { ...state, shots } })
    if (shots.length) guest.cursor = shots[shots.length - 1].id
  }
  broadcast(state: State) {
    if (!this.guests.size) return
    const frame = snapshot(state)
    for (const guest of this.guests.values()) this.sendFrame(guest, frame)
  }
  send(c: Command, life: number) {
    if (!this.upstream?.open || this.upstream.dataChannel.bufferedAmount >= 8000) return false
    this.upstream.send({ ...c, life, round: this.guestRound })
    return true
  }
  private fail(message: string, wait?: number) {
    if (this.closed) return
    this.close()
    this.hooks.fail(message, wait)
  }
  close() {
    if (this.closed) return
    this.closed = true
    clearTimeout(this.timer)
    if (this.upstream?.open) this.upstream.send({ type: 'leave' })
    for (const { link } of this.guests.values()) if (link.open) link.send({ type: 'closed' })
    this.peer.destroy()
  }
}
