import type { Drop, Player, State } from './rules.ts'

// On a busy late wave, repeating every property name on every soldier
// and discarded gun can push one update past PeerJS's chunk threshold.
// Share the column order through the room version. Each frame still stands
// alone for joining, reconnecting or skipping a congested update.
function table<T>() {
  return <K extends keyof T>(columns: K[] & (Exclude<keyof T, K> extends never ? unknown : never)) => {
    type Row = (T[K] | null)[]
    return {
      write(value: T): Row {
        return columns.map(key => value[key] ?? null)
      },
      read(row: Row): T {
        const result = {} as T
        for (let i = 0; i < columns.length; i++) {
          const field = row[i]
          if (field != null) result[columns[i]] = field
        }
        return result
      },
    }
  }
}

// The compiler checks that even optional Player and Drop fields are listed.
const player = table<Player>()([
  'id',
  'name',
  'bot',
  'preference',
  'team',
  'raider',
  'eliminated',
  'x',
  'y',
  'z',
  'vx',
  'vy',
  'vz',
  'stance',
  'lean',
  'rise',
  'climb',
  'slide',
  'slideRest',
  'grounded',
  'grace',
  'jumpQueue',
  'yaw',
  'pitch',
  'hp',
  'overshield',
  'breakTime',
  'slots',
  'active',
  'reload',
  'cooldown',
  'swap',
  'kills',
  'deaths',
  'captures',
  'returns',
  'respawn',
  'shield',
  'shots',
  'hits',
  'killer',
  'moving',
  'sprinting',
  'feedback',
  'impulse',
  'wound',
  'takeoffTime',
  'landTime',
  'landSpeed',
  'damageYaw',
  'lastWeapon',
  'steps',
  'material',
  'stepDistance',
  'stepStance',
  'stepSprint',
  'pickupCount',
  'scavenged',
  'hitTime',
  'shotTime',
  'spawnTime',
  'hurtTime',
])
const drop = table<Drop>()(['id', 'key', 'rounds', 'time', 'x', 'y', 'z', 'yaw', 'spin', 'normal'])

export function snapshot(state: State) {
  return { ...state, players: state.players.map(player.write), drops: state.drops.map(drop.write) }
}

export type Snapshot = ReturnType<typeof snapshot>

export function readSnapshot(frame: Snapshot): State {
  return { ...frame, players: frame.players.map(player.read), drops: frame.drops.map(drop.read) }
}
