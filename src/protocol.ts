import { type Command, type Member, type Rules } from './rules.ts'
import { clamp } from './physics.ts'

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
// Peers predict motion against the local floor plan. Keep rooms from
// earlier builds with different collision geometry on a separate prefix.
export const prefix = 'sublevel-v9-'
// Building the scene and compiling shaders can block the first heartbeat.
// The very next regular packet restores the normal silence limit.
export function heartbeatDeadline(now: number, packet?: unknown) {
  const ping = packet as { type?: unknown; loading?: unknown } | undefined
  return now + (ping?.type === 'ping' && ping.loading === true ? 30000 : 12000)
}
export function inviteCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), n => alphabet[n % 32]).join('')
}
export function inviteLink(page: string, code: string) {
  const url = new URL(page)
  url.search = ''
  url.hash = 'join=' + code
  return url.href
}
export function inviteFromHash(hash: string) {
  return /^#join=([A-HJ-NP-Z2-9]{6})$/i.exec(hash)?.[1].toUpperCase()
}
export function callsign(name: unknown) {
  return typeof name === 'string' && name.trim() ? name.trim().slice(0, 16) : 'Agent'
}
export type Lobby = Rules & { members: Member[]; bots: number }
export function command(data: unknown): Command | undefined {
  if (!data || typeof data !== 'object') return
  const c = data as Command
  if (![c.yaw, c.pitch, c.forward, c.right].every(Number.isFinite)) return
  return {
    yaw: c.yaw % (2 * Math.PI),
    pitch: clamp(c.pitch, -1.48, 1.48),
    forward: clamp(c.forward, -1, 1),
    right: clamp(c.right, -1, 1),
    lean: c.lean === 1 || c.lean === -1 ? c.lean : 0,
    shoot: c.shoot === true,
    reload: c.reload === true,
    sprint: c.sprint === true,
    aim: c.aim === true,
    jump: c.jump === true,
    pickup: c.pickup === true,
    ...(c.pickup === true &&
    typeof c.pickupId === 'number' &&
    Number.isSafeInteger(c.pickupId) &&
    c.pickupId >= 0
      ? { pickupId: c.pickupId }
      : {}),
    select: c.select === 0 || c.select === 1 ? c.select : -1,
    stance: c.stance === 'prone' || c.stance === 'crouch' ? c.stance : 'stand',
  }
}
