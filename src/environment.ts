import * as T from 'three'
import type { Plan, Block } from './maps/plan.ts'
import { indoors } from './physics.ts'
import { Stage } from './arenas/stage.ts'
import { sky } from './arenas/materials.ts'
import { bases, floors, incline } from './arenas/structure.ts'
import { fort, parapet } from './arenas/fort.ts'
import { cabin, cases, radio, generatorHut, screen, station } from './arenas/station.ts'
import { ridge, outcrop, logs } from './arenas/highland.ts'
import { interior } from './arenas/interiors.ts'
import { turbine, machine, plantWall, gallery } from './arenas/turbine.ts'
import { load } from './arenas/loads.ts'
import { freight, throughCar } from './arenas/freight.ts'
import { yard, warehouse, dock } from './arenas/yard.ts'
import { relay } from './arenas/exteriors.ts'
import { spillway, basinCover, basinPlatform, basinWall } from './arenas/spillway.ts'
import { verge } from './arenas/outdoors.ts'
import { weather } from './arenas/hardware.ts'
import { bankCover, bankWall } from './arenas/vault.ts'
import { court } from './arenas/court.ts'
import { metro } from './arenas/metro.ts'
import { storm } from './arenas/storm.ts'
import { grand } from './arenas/grand.ts'

// A plan supplies the occupied volumes to movement, tracing and the art pass.
// The extra scenery beyond the perimeter is unreachable.
function relayBlock(s: Stage, b: Block) {
  if (b.kind === 'edge') return ridge(s, b)
  if (b.kind === 'ramp' || b.kind === 'deck') return fort(s, b)
  switch (b.model) {
    case 'station':
      return station(s, b)
    case 'hut':
    case 'barracks':
    case 'workshop':
      return cabin(s, b)
    case 'outcrop':
      return outcrop(s, b)
    case 'cases':
      return cases(s, b)
    case 'radio':
      return radio(s, b)
    case 'sandbags':
      return parapet(s, b)
    case 'diesel':
      return generatorHut(s, b)
    case 'logs':
      return logs(s, b)
    case 'covered':
      return load(s, b)
    default:
      return screen(s, b)
  }
}

function yardBlock(s: Stage, b: Block) {
  if (b.kind === 'ramp') return incline(s, b)
  if (b.kind === 'deck') return dock(s, b)
  switch (b.model) {
    case 'throughCar':
      if (b.bottom) throughCar(s, b)
      return
    case 'tank':
    case 'flatcar':
    case 'boxcar':
    case 'pipes':
      return freight(s, b)
    case undefined:
    case 'shed':
      return warehouse(s, b)
    default:
      return load(s, b)
  }
}

function plantBlock(s: Stage, b: Block) {
  // The four shoulders and spindle form a single continuous machine.
  if (b.model === 'generator') return
  if (b.kind === 'ramp') return incline(s, b)
  if (b.kind === 'deck' || b.bottom > 0) return gallery(s, b)
  if (b.kind === 'cover') return machine(s, b)
  plantWall(s, b)
}

function spillwayBlock(s: Stage, b: Block) {
  if (b.kind === 'deck' || b.kind === 'ramp') return basinPlatform(s, b)
  if (b.kind === 'cover') return basinCover(s, b)
  basinWall(s, b)
}

function vaultBlock(s: Stage, b: Block) {
  if (b.kind === 'cover') return bankCover(s, b)
  bankWall(s, b)
}

const builders: Record<string, (s: Stage, b: Block) => void> = {
  relay: relayBlock,
  switchyard: yardBlock,
  vault: vaultBlock,
  spillway: spillwayBlock,
  turbine: plantBlock,
}

export function environment(
  scene: T.Scene,
  plan: Plan,
  flashes: T.Vector4[],
  renderer?: T.WebGLRenderer,
  clock?: T.Uniform<number>,
  wake?: T.Uniform<T.Vector4>,
) {
  const s = new Stage(plan, flashes, renderer, clock, wake)
  const { id } = plan
  const indoor = indoors(plan)
  scene.fog = s.haze()
  scene.background = scene.fog.color
  if (!indoor) s.root.add(sky(id))
  if (id === 'grand') grand(s)
  else if (id === 'court') court(s)
  else if (id === 'metro') metro(s)
  else if (id === 'storm') storm(s)
  else {
    if (indoor) {
      interior(s)
      if (id === 'turbine') turbine(s)
    } else {
      if (id === 'switchyard') yard(s)
      if (id === 'spillway') spillway(s)
      if (id === 'relay') relay(s)
    }
    floors(s)
    const build = builders[id]
    for (const b of plan.blocks) {
      if (
        !indoor &&
        !b.bottom &&
        (b.kind === 'wall' || b.kind === 'cover') &&
        b.model !== 'station' &&
        b.model !== 'outcrop'
      )
        verge(s, b)
      build(s, b)
    }
    weather(s)
  }
  if (!plan.holdout) bases(s, plan)
  s.finish()
  scene.add(s.root)
  return () => s.dispose()
}
