import { inviteFromHash, prefix } from './protocol.ts'

type Ticket = { code: string; key: string; saved: number; hidden?: boolean }
const storageKey = prefix + 'rooms'
const day = 24 * 60 * 60 * 1000
let memory: Ticket[] | undefined

function tickets(): Ticket[] {
  let list = memory
  if (!list) {
    try {
      list = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    } catch {
      return []
    }
  }
  if (!Array.isArray(list)) return []
  return list.filter(
    t =>
      typeof t?.code === 'string' &&
      inviteFromHash('#join=' + t.code) === t.code &&
      typeof t.key === 'string' &&
      /^[a-f0-9]{32}$/.test(t.key) &&
      Number.isFinite(t.saved) &&
      Date.now() - t.saved < day,
  )
}
function save(list: Ticket[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(list))
    memory = undefined
  } catch {
    // A full storage quota shouldn't prevent rejoining from this tab.
    memory = list
  }
}
export function lastLobby() {
  const latest = tickets()[0]
  return latest?.hidden ? undefined : latest?.code
}
export function hideLobby(code: string) {
  save(tickets().map(t => (t.code === code ? { ...t, hidden: true } : t)))
}
export function rejoinKey(code: string) {
  return tickets().find(t => t.code === code)?.key
}
export function remember(code: string, key?: string) {
  const list = tickets().filter(t => t.code !== code)
  if (key) list.unshift({ code, key, saved: Date.now() })
  save(list.slice(0, 6))
}
