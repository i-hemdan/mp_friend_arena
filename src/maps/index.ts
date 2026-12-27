import vault from './vault.ts'
import spillway from './spillway.ts'
import switchyard from './switchyard.ts'
import turbine from './turbine.ts'
import relay from './relay.ts'
import grand from './grand.ts'
import metro from './metro.ts'
import court from './court.ts'
import storm from './storm.ts'
import type { Mode } from '../rules.ts'

const arenas = { vault, spillway, switchyard, turbine, relay, grand }
const strongholds = { metro, court, storm }
export const maps = { ...arenas, ...strongholds }
export type MapId = keyof typeof maps
export const mapIds = Object.keys(arenas) as MapId[]
export const holdoutIds = Object.keys(strongholds) as MapId[]
export const mapsFor = (mode: Mode) => (mode === 'holdout' ? holdoutIds : mapIds)
