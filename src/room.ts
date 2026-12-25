import { Peer, type DataConnection } from 'peerjs'
import { capacity, defaults, type Rules, type Command, type State } from './rules.ts'
import { callsign, inviteCode, command, prefix, type Lobby } from './protocol.ts'
type Packet =
  { type: 'lobby'; lobby: Lobby } | { type: 'game'; state: State } | { type: 'error'; message: string }
type Hooks = {
  fail: (message: string) => void
  lobby: (data: Lobby) => void
  input: (id: string, c: Command, life: number) => void
  game: (state: State) => void
  leave: (id: string) => void
}
export class Room {
  peer: Peer
  host: boolean
  code: string
  hooks: Hooks
  id = 'host'
  lobby: Lobby
  playing = false
  private closed = false
  private timer: number
  private links = new Map<string, DataConnection>()
  private upstream?: DataConnection
  private ready = false
  private sent = new Map<string, number>()
  private round?: State
  private recent: State['shots'] = []

  constructor(name: string, code: string | undefined, hooks: Hooks, rules: Rules = defaults) {
    this.host = !code
    this.code = code ?? inviteCode()
    this.hooks = hooks
    this.lobby = { ...rules, members: [{ id: 'host', name, bot: false }], bots: 3 }
    this.peer = this.host ? new Peer(prefix + this.code) : new Peer()
    this.timer = window.setTimeout(
      () => this.fail('Connection timed out. Check your network and try again.'),
      16000,
    )
    this.peer.on('error', err => {
      if (this.closed) return
      if (this.host && this.ready && ['peer-unavailable', 'webrtc', 'negotiation-failed'].includes(err.type))
        return
      this.fail(
        err.type === 'peer-unavailable'
          ? 'Lobby not found. Check the invite code.'
          : err.type === 'unavailable-id'
            ? 'Code in use. Please create another lobby.'
            : 'Could not connect to PeerJS. Check your network.',
      )
    })
    this.peer.on('disconnected', () => {
      if (!this.closed && !this.peer.destroyed) this.peer.reconnect()
    })
    this.peer.on('open', id => {
      if (this.ready || this.closed) return
      this.ready = true
      if (this.host) {
        clearTimeout(this.timer)
        this.sync()
      } else {
        this.id = id
        const link = this.peer.connect(prefix + this.code, { reliable: true, metadata: { name } })
        this.upstream = link
        link.on('data', raw => {
          if (this.closed) return
          clearTimeout(this.timer)
          const packet = raw as Packet
          if (packet.type === 'error') this.fail(packet.message)
          if (packet.type === 'lobby') {
            this.lobby = packet.lobby
            this.playing = false
            this.recent = []
            this.hooks.lobby(this.lobby)
          }
          if (packet.type === 'game') {
            this.playing = true
            // Packets can arrive between renders. Retain a short history on
            // the client without resending pellet data every snapshot.
            const s = packet.state
            this.recent = this.recent.filter(shot => s.time >= shot.time && s.time - shot.time <= 0.36)
            this.recent.push(...s.shots)
            s.shots = this.recent
            this.hooks.game(s)
          }
        })
        link.on('close', () => this.fail('Host left the lobby.'))
        link.on('error', () => this.fail('Connection to host lost.'))
      }
    })
    this.peer.on('connection', link => {
      if (!this.host) return link.close()
      link.on('open', () => {
        if (this.playing || this.lobby.members.length >= capacity || this.links.has(link.peer)) {
          link.send({
            type: 'error',
            message: this.playing ? 'Match already in progress.' : 'Lobby full.',
          })
          setTimeout(() => link.close(), 500)
          return
        }
        this.links.set(link.peer, link)
        const requested = callsign(link.metadata?.name)
        let name = requested
        for (let suffix = 2; this.lobby.members.some(p => p.name === name); suffix++) {
          name = requested.slice(0, 13) + ' #' + suffix
        }
        this.lobby.members.push({ id: link.peer, name, bot: false })
        this.sync()
      })
      link.on('data', data => {
        if (!this.playing || this.links.get(link.peer) !== link) return
        const c = command(data)
        if (c) this.hooks.input(link.peer, c, (data as { life: number }).life)
      })
      const drop = () => {
        if (this.closed || this.links.get(link.peer) !== link) return
        this.links.delete(link.peer)
        this.lobby.members = this.lobby.members.filter(m => m.id !== link.peer)
        if (this.playing) this.hooks.leave(link.peer)
        else this.sync()
      }
      link.on('close', drop)
      link.on('error', drop)
    })
  }
  sync() {
    if (!this.host) return
    this.playing = false
    this.broadcast({ type: 'lobby', lobby: this.lobby })
    this.hooks.lobby(this.lobby)
  }
  broadcast(packet: Packet) {
    if (packet.type === 'game' && packet.state !== this.round) {
      this.sent.clear()
      this.round = packet.state
    }
    for (const link of this.links.values()) {
      if (
        link.open &&
        (packet.type !== 'game' || packet.state.winner || link.dataChannel.bufferedAmount < 64000)
      ) {
        if (packet.type !== 'game') {
          link.send(packet)
          continue
        }
        const s = packet.state
        const cursor = this.sent.get(link.peer) ?? 0
        const shots = s.shots.filter(v => v.id > cursor)
        link.send({ type: 'game', state: { ...s, shots } })
        if (shots.length) this.sent.set(link.peer, shots[shots.length - 1].id)
      }
    }
  }
  send(c: Command, life: number) {
    if (!this.upstream?.open || this.upstream.dataChannel.bufferedAmount >= 8000) return false
    this.upstream.send({ ...c, life })
    return true
  }
  private fail(message: string) {
    if (this.closed) return
    this.close()
    this.hooks.fail(message)
  }
  close() {
    this.closed = true
    clearTimeout(this.timer)
    this.peer.destroy()
  }
}
