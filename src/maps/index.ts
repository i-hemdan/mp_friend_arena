import vault from './vault.ts'
import spillway from './spillway.ts'
import switchyard from './switchyard.ts'
import turbine from './turbine.ts'
import relay from './relay.ts'

export const maps = { vault, spillway, switchyard, turbine, relay }
export type MapId = keyof typeof maps
export const mapIds = Object.keys(maps) as MapId[]
