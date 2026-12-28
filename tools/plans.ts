import { writeFileSync } from 'node:fs'
import { maps } from '../src/maps/index.ts'
import { diagram } from '../src/maps/diagram.ts'

for (const plan of Object.values(maps)) {
  const drawing = diagram(plan).replace('role="img"', 'x="46" y="123" width="1108" height="612"')
  const starts = plan.holdout
    ? '<text fill="#56dafa">▲ DEFENDERS</text><text x="155" fill="#ff7763">▲ RAIDERS</text><text x="290" fill="#ff907d">◇ SQUAD LANDINGS</text>'
    : '<text fill="#56dafa">▲ BLUE STARTS</text><text x="174" fill="#ff7763">▲ RED STARTS</text><text x="336">▲ FFA EXTRAS</text>'
  const body = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 990" width="1200" height="990">
  <rect width="1200" height="990" fill="#0a1214"/>
  <g font-family="monospace" font-size="16" fill="#d4e7ea">
    <text x="48" y="46" fill="${plan.accent}" letter-spacing="2">SUBLEVEL   /   FLOOR PLAN  ${plan.number}</text>
    <text x="1152" y="46" text-anchor="end">${plan.halfX * 2} × ${plan.halfZ * 2} m   /   NORTH ↑</text>
    <text x="48" y="96" font-family="Arial,sans-serif" font-size="44" font-weight="bold">${plan.name.toUpperCase()}</text>
    <text x="1152" y="92" text-anchor="end" fill="${plan.accent}">${plan.description.toUpperCase()}</text>
    ${drawing}
    <g transform="translate(48,775)">
     ${starts}
     <text x="510" fill="#ffb545">G  GL2    S  SCOUT    P  PUMP</text><text x="920" fill="#86e0da">+ HEIGHT IN METRES</text>
     <text y="36" fill="#ffaf59">━ DIRECT</text><text x="130" y="36" fill="#a8efa4">┅ FLANK</text><text x="260" y="36" fill="#ff94ad">┈ SIGHT LINE   ⊕ VANTAGE</text>
     <text x="550" y="36" fill="#9badae">■ FULL</text><text x="658" y="36" fill="#879599">■ LOW COVER</text><text x="816" y="36" fill="#86e0da">▣ DECK    ⌃ ASCENT</text>
     <path d="M0 70H1104" stroke="#324b4e"/>
     ${plan.tactic
       .split('. ')
       .map(
         (s, i) =>
           `<text x="0" y="${107 + i * 29}" font-family="Arial,sans-serif" font-size="21">${s.endsWith('.') ? s : s + '.'}</text>`,
       )
       .join('')}
    </g>
  </g></svg>`
  writeFileSync(new URL('../docs/maps/' + plan.id + '.svg', import.meta.url), body + '\n')
}
