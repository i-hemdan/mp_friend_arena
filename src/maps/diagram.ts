import type { Plan, Rect } from './plan.ts'
import { insertionSites } from '../insertions.ts'

const team = { blue: '#56dafa', red: '#ff7763', free: '#ebf2f0' }
const color = { wall: '#9badae', cover: '#758188', deck: '#3a7080', ramp: '#285362', edge: '#e8e7dc' }
const letter = { launcher: 'G', scout: 'S', shotgun: 'P' }
function rect(r: Rect, fill: string, extra = '') {
  return `<rect x="${r.x - r.w / 2}" y="${r.z - r.d / 2}" width="${r.w}" height="${r.d}" fill="${fill}" ${extra}/>`
}
function label(x: number, z: number, text: string, size: number, fill: string) {
  return `<text x="${x}" y="${z + size * 0.35}" font-family="Arial,sans-serif" font-weight="700" font-size="${size}" text-anchor="middle" fill="${fill}">${text}</text>`
}
export function diagram(plan: Plan, detail = true, routes = true) {
  const { halfX: x, halfZ: z } = plan
  const { front } = plan
  const size = front ? 1.46 : x / 24
  // Keep the annotations legible as the floor plan grows. World geometry
  // and the 2 m grid keep their measured coordinates.
  const mark = front ? 1.35 : z / 21
  const margin = 1.4
  let elevations = ''
  let art = rect({ x: 0, z: 0, w: x * 2, d: z * 2 }, '#142022')
  let border = ''
  if (front) {
    const silhouette = 'M' + front.outline.map(p => p.x + ',' + p.z).join('L') + 'Z'
    const clip = 'shape-' + plan.id + (detail ? '-map' : '-badge') + (routes ? '-routes' : '')
    art = `<defs><clipPath id="${clip}"><path d="${silhouette}"/></clipPath></defs><g clip-path="url(#${clip})">${art}`
    border = `</g><path d="${silhouette}" fill="none" stroke="#c0cecd" stroke-width=".43" stroke-linejoin="round"/>`
  } else {
    for (const s of [-1, 1]) {
      art += rect(
        { x: 0.72 * x * s, z: 0, w: 0.56 * x, d: z * 2 },
        s < 0 ? team.blue : team.red,
        'opacity=".11"',
      )
    }
  }
  if (detail) {
    for (let i = 2 - 2 * Math.ceil(x / 2); i < x; i += 2)
      art += `<path d="M${i},${-z} v${z * 2}" stroke="#d2fafa" opacity=".09" stroke-width=".06"/>`
    for (let i = 2 - 2 * Math.ceil(z / 2); i < z; i += 2)
      art += `<path d="M${-x},${i} h${x * 2}" stroke="#d2fafa" opacity=".09" stroke-width=".06"/>`
  }
  if (front) for (const r of front.water) art += rect(r, '#0a1214')
  for (const b of plan.blocks) {
    if (
      front &&
      (b.kind === 'edge' ||
        b.model === 'cliff' ||
        b.model === 'terminal' ||
        (b.model === 'rail' && !b.bottom))
    )
      continue
    if (b.kind === 'wall' && b.bottom > 0 && (!front || (b.bottom > 1 && b.bottom < 3))) {
      art += rect(b, 'none', 'stroke="#bad4d8" stroke-width=".08" stroke-dasharray=".24 .18"')
      continue
    }
    if (front && b.kind === 'wall' && b.bottom >= 4) continue
    if (b.model === 'throughCar' && b.kind === 'cover') continue
    // The bridge plan already shows the walkable surface above its piers.
    if (
      b.kind === 'deck' &&
      !b.bottom &&
      plan.blocks.some(
        d =>
          d.kind === 'deck' &&
          d.bottom > 0 &&
          Math.abs(b.x - d.x) <= d.w / 2 &&
          Math.abs(b.z - d.z) <= d.d / 2,
      )
    )
      continue
    const tall = b.top - b.bottom > 1.6
    art += rect(
      b,
      b.kind === 'cover' && tall ? color.wall : color[b.kind],
      b.kind === 'deck'
        ? 'stroke="#70cddd" stroke-width=".12" ' +
            (b.bottom ? 'stroke-dasharray=".5 .28" fill-opacity=".7"' : '')
        : b.kind === 'cover' && !tall
          ? 'stroke-width=".08" stroke="#adbfbb"'
          : '',
    )
    if (b.up) {
      art += `<g transform="translate(${b.x} ${b.z}) rotate(${{ N: 0, E: 90, S: 180, W: 270 }[b.up]}) scale(${mark})" stroke="#96d2d5" stroke-width=".18" fill="none"><path d="M-1 0L0 -1L1 0M-1 1L0 0L1 1"/></g>`
    }
    if (b.kind === 'deck' && detail) {
      // Leave the siding cargo and gallery firing positions visible.
      const u = plan.id === 'switchyard' ? b.x - b.w / 4 : b.x
      const v = plan.id === 'turbine' ? b.z : b.z - b.d / 2 + 1.18 * mark
      elevations += `<g transform="translate(${u} ${v}) scale(${mark})"><rect x="-1.68" y="-.63" width="3.36" height="1.26" rx=".18" fill="#142f38"/>${label(0, 0, '+' + b.top, 0.98, '#c6ffff')}</g>`
    }
  }
  art += border
  if (front)
    for (const p of plan.spawns)
      art += `<circle cx="${p.x}" cy="${p.z}" r="1.63" fill="${team[p.side]}" opacity="${detail ? 0.28 : 0.62}"/>`
  if (detail && routes) {
    for (const r of plan.routes) {
      const ink = { lane: '#ffaf59', flank: '#a8efa4', sight: '#ff7294' }[r.kind]
      const dash = { lane: [], flank: [0.65, 0.4], sight: [0.12, 0.36] }[r.kind]
      art += `<polyline points="${r.points.map(([x, z]) => x + ',' + z).join(' ')}" stroke="${ink}" fill="none" opacity=".93" stroke-linecap="round" stroke-linejoin="round" stroke-width="${mark * (r.kind === 'sight' ? 0.16 : 0.22)}" stroke-dasharray="${dash.map(n => n * mark).join(' ')}"/>`
    }
    for (const p of plan.vantages)
      art += `<g transform="translate(${p.x},${p.z}) scale(${mark})" stroke="#ff94ad" stroke-width=".16" fill="none"><circle r=".56"/><path d="M-.9 0H.9M0 -.9V.9"/></g>`
  }
  art += elevations
  if (front && detail && routes)
    for (const p of insertionSites(plan.id))
      art += `<path data-landing="" transform="translate(${p.x} ${p.z})" d="M0 -1L1 0L0 1L-1 0Z" fill="#311919" stroke="#ff907d" stroke-width=".24"/>`
  if (detail)
    for (const s of plan.spawns)
      art += `<g transform="translate(${s.x} ${s.z}) rotate(${(-s.yaw * 180) / Math.PI}) scale(${size})"><path d="M0 -.69L.42 .45L0 .28L-.42 .45Z" fill="${team[s.side]}" stroke="#122425" stroke-width=".08"/></g>`
  if (!plan.holdout)
    for (const side of ['blue', 'red'] as const) {
      const q = plan.flags[side]
      art += `<g transform="translate(${q.x},${q.z}) scale(${size * (detail ? 1 : 2)})"><circle r="1.27" fill="#121d22" stroke="${team[side]}" stroke-width=".13"/><path d="M-.48 .74v-1.57H.77L.39-.4.77.04H-.3V.74Z" fill="${team[side]}"/></g>`
    }
  for (const p of plan.pickups) {
    art += `<circle cx="${p.x}" cy="${p.z}" r="${(detail ? 0.95 : 1.4) * size}" stroke="#181912" stroke-width=".12" fill="#ffb545"/>`
    if (detail) art += label(p.x, p.z, letter[p.weapon], size * 1.23, '#121616')
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${plan.name} floor plan" viewBox="${-x - margin} ${-z - margin} ${x * 2 + 2 * margin} ${z * 2 + 2 * margin}">${art}</svg>`
}
