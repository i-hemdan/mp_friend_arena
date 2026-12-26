import * as T from 'three'
import { shaftHalf as r, foundationHalf as plinth } from '../maps/turbine.ts'
import { Stage, sides, half } from './stage.ts'
import { railing } from './hardware.ts'
import { dark, steel, orange } from './structure.ts'

const rust = 0xa14c28,
  amber = 0xff7a23,
  rim = 0xffb046,
  graphite = 0x292839

// The central machine is supported by a thrust bearing and a shaft down
// to the sump. The annulus between its foot and the galleries is open.
function grating(s: Stage, short: boolean) {
  // Inset both bands into the opening. The longer sides own the corners
  // of each square. The cap stands 8 mm above the adjoining floor so its
  // edge also wins the depth test at shallow angles.
  const band = 0.18,
    inner = plinth + band,
    outer = r - band
  for (const edge of [inner, r]) {
    const length = 2 * (edge - (short ? band : 0))
    const offset = edge - band / 2
    s.box(0, -0.19, offset, length, 0.3, band, graphite)
    // Keep the diagonal paint inside one row of the texture. Crossing its
    // vertical repeat would put a step halfway through every stripe.
    const cap = new T.BoxGeometry(length, 0.048, band)
    const uv = cap.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * length) / 0.72, 0.25 + uv.getY(i) * 0.5)
    s.mesh(cap.translate(0, -0.016, offset), 0xffcb57, 'hazard', false, undefined, true)
  }
  const width = 2 * (short ? inner : outer),
    rail = 0.08,
    span = outer - inner - 2 * rail,
    center = (outer + inner) / 2
  for (const z of [inner + rail / 2, outer - rail / 2]) s.box(0, -0.018, z, width, 0.044, rail, steel)
  // Open bars cast a real silhouette from both the low road and gallery.
  const cells = Math.ceil(width / 0.176)
  for (let i = 0; i < cells; i++)
    s.box(width * ((i + 0.5) / cells - 0.5), -0.019, center, 0.021, 0.038, span, 0xb5b6ba)
  for (let i = 1; i < 15; i++) {
    const z = inner + rail + (i * span) / 15
    s.box(0, -0.033, z, width, 0.041, 0.018, 0x7e8390)
  }
  const panels = Math.round(width / 2.22)
  for (let j = 0; j <= panels; j++) {
    const x = (width - 0.17) * (j / panels - 0.5)
    s.box(x, -0.12, center, 0.064, 0.18, span, graphite)
    s.box(x, -0.013, center, 0.101, 0.034, span, 0x9c9694, 'plate')
    for (const k of sides) {
      const z = center + k * (span / 2 - 0.12)
      s.box(x, -0.031, z, 0.17, 0.082, 0.144, 0x69626b)
      s.rod([x, 0, z], [x, 0.019, z], 0.048, 0xac8562, 'paint', 6)
    }
  }
  s.box(0, -0.179, center, width, 0.201, 0.084, 0x443f4c)
  for (const k of sides) {
    s.box(0, -0.097, center + k * 0.096, width, 0.068, 0.172, 0x514046)
    s.box(0, -0.064, center + k * 0.096, width, 0.015, 0.059, rust)
  }
}

// Two coaxial rotors sit at different depths. Curved pitched vanes change
// silhouette as the rim passes under the deck and catches the work lights.
function flywheel(s: Stage, y: number, speed: number, count: number) {
  s.at([0, y, 0], 0, () => {
    for (const [radius, thickness, color] of [
      [3.04, 0.34, rust],
      [6.99, 0.184, steel],
      [7.39, 0.132, orange],
    ]) {
      s.rotor(new T.TorusGeometry(radius, thickness, 6, 64).rotateX(half), color, speed, [0, 1, 0])
    }
    for (let i = 0; i < count; i++) {
      const angle = (i * 2 * Math.PI) / count
      const vane = new T.PlaneGeometry(1, 1, 10, 5)
      const { position: p, uv } = vane.attributes
      for (let j = 0; j < p.count; j++) {
        const u = uv.getX(j),
          v = uv.getY(j) - 0.5
        const radius = 2.46 + u * 4.87
        const turn = angle + 0.224 * u * u + v * 0.182
        p.setXYZ(
          j,
          Math.sin(turn) * radius,
          v * (0.95 - u * 0.41) + (0.08 - 0.41 * v * v) * Math.sin(Math.PI * u),
          Math.cos(turn) * radius,
        )
      }
      vane.computeVertexNormals()
      s.rotor(vane, i % 3 === 0 ? 0xffad57 : 0x8b8b96, speed, [0, 1, 0])
      // A reinforcing rib, two captive nuts and a mark on the rim make
      // the slow motion visible from directly over the machine.
      const root = angle + 0.224
      const shoe = new T.BoxGeometry(0.59, 0.072, 0.544).translate(0, 0.243, 7.131).rotateY(root)
      s.rotor(shoe, steel, speed, [0, 1, 0])
      for (const k of sides) {
        const nut = new T.CylinderGeometry(0.053, 0.071, 0.047, 6)
          .translate(0.181 * k, 0.301, 7.133)
          .rotateY(root)
        s.rotor(nut, 0xaba187, speed, [0, 1, 0])
      }
      if (!(i % 3))
        s.rotor(
          new T.BoxGeometry(0.352, 0.061, 0.214).translate(0, 0.314, 7.36).rotateY(root),
          rim,
          speed,
          [0, 1, 0],
        )
      s.rotor(
        new T.BoxGeometry(0.52, 0.32, 0.76).translate(0, 0.051, 7.131).rotateY(root),
        i % 2 ? 0xd46018 : 0x4e4f62,
        speed,
        [0, 1, 0],
      )
    }
  })
}

function shaftWall(s: Stage) {
  // Terminate below the floor, which already covers the top of the wall.
  s.box(0, -8.125, r + 0.15, r * 2, 16.15, 0.3, 0x6e7380, 'concrete')
  for (let i = -4; i <= 4; i++) {
    const x = i * 2.188
    s.box(x, -8.092, 9.718, 0.231, 16.13, 0.238, 0x6c6978, 'plate')
    for (const y of [-1.34, -5.95, -10.56, -15.17]) {
      s.box(x, y, 9.578, 0.41, 0.321, 0.195, rust)
      if (i % 2) {
        s.box(x, y + 0.04, 9.45, 0.318, 0.233, 0.123, y === -1.34 ? amber : 0xbcdfff, 'lamp')
        s.panel(x, y, 9.34, 2.63, 2.012, y === -1.34 ? amber : 0x669fff, 'glow', Math.PI)
      }
    }
    if (i !== 4)
      for (let j = 0; j < 3; j++) {
        const y = -3.645 - j * 4.61
        s.beam([x, y - 2.22, 9.68], [x + 2.188, y + 2.22, 9.68], 0.147, steel, 0.211)
      }
  }
  for (const k of sides) {
    const x = k * 7.871
    s.rod([x, -15.76, 8.087], [x, -0.351, 8.087], 0.498, k < 0 ? 0x647390 : rust, 'paint', 12)
    for (let i = 0; i < 6; i++) {
      const y = -0.787 - i * 2.662
      s.rod([x, y - 0.136, 8.087], [x, y + 0.136, 8.087], 0.587, 0xc39263, 'paint', 12)
      s.rod([x, y - 0.029, 8.087], [x, y + 0.029, 8.087], 0.602, dark, 'paint', 12)
    }
    const u = k * 5.212
    s.box(u, -0.489, 8.79, 6.94, 0.36, 0.307, ironTint)
    for (const z of [8.56, 8.98]) {
      s.box(u, -0.544, z, 5.196, 0.162, 0.15, amber, 'lamp')
    }
    s.mesh(new T.PlaneGeometry(6.582, 2.48).rotateX(-half).translate(u, -0.426, 8.8), amber, 'glow')
  }
  for (const y of [-4.5, -9.11, -13.72]) {
    s.box(0, y - 0.092, 8.891, 15.281, 0.184, 1.671, steel, 'plate')
    s.box(0, y - 0.123, 8.049, 15.273, 0.275, 0.13, rust)
    railing(s, 0, y, 8.129, 14.84, 0.977, 0xf49e33)
    for (let j = -3; j <= 3; j++) {
      const x = j * 2.134
      s.beam([x, y - 1.763, 9.704], [x, y - 0.141, 8.291], 0.114, steel)
      if (j % 2 === 0) s.box(x, y - 0.117, 7.972, 1.54, 0.133, 0.161, 0xffb552, 'lamp')
    }
  }
  for (const k of sides) s.rod([k * 0.312, -15.92, 9.234], [k * 0.312, -1.16, 9.234], 0.044, rim)
  for (let i = 0; i < 45; i++) s.box(0, -1.332 - i * 0.319, 9.235, 0.641, 0.048, 0.064, rim)
}
const ironTint = 0x474252

export function shaft(s: Stage) {
  s.box(0, -0.332, 0, plinth * 2, 0.664, plinth * 2, 0x969195, 'plate', true)
  s.box(0, -16.217, 0, r * 2, 0.16, r * 2, 0x171724)
  s.rod([0, -16.13, 0], [0, -0.426, 0], 2.864, 0x6f7081, 'paint', 32)
  for (let i = 0; i < 4; i++) {
    s.at([0, 0, 0], i * half, () => {
      grating(s, i % 2 === 1)
      shaftWall(s)
      // A braced support below each service hatch carries the deck load.
      s.beam([0, -0.473, 4.16], [0, -0.473, 9.72], 0.245, graphite, 0.271)
      s.box(0, -0.423, 4.832, 8.7, 0.538, 1.061, rust)
      for (const k of sides) {
        s.box(2.845 * k, -0.348, 5.465, 2.788, 0.189, 0.17, 0xff892e, 'lamp')
        s.mesh(
          new T.PlaneGeometry(4.094, 2.377).rotateX(-half).translate(2.845 * k, -0.16, 5.63),
          amber,
          'glow',
        )
        s.pool(k * 2.73, 0.33, 5.85, 0xff6c1d, 2.916, 5.12)
      }
    })
  }
  for (let i = 0; i < 7; i++) {
    const y = -1.128 - i * 2.312
    s.rod([0, y - 0.221, 0], [0, y + 0.219, 0], 3.271, ironTint, 'paint', 32)
    s.rod([0, y + 0.01, 0], [0, y + 0.102, 0], 3.29, i % 2 ? amber : 0x6dadea, 'lamp', 32)
    s.ring(0, y, 0, 7.746, 0.092, i < 2 ? 0xd64018 : steel, true, 'paint', 64)
  }
  for (let i = 0; i < 32; i++)
    s.at([0, 0, 0], (i * Math.PI) / 16, () => {
      s.rod([0, -15.615, 7.751], [0, -0.323, 7.751], 0.064, 0x6f5963)
      s.box(0, -1.338, 7.735, 1.114, 0.148, 0.112, i % 3 ? amber : 0xffdf97, 'lamp')
      s.box(0, -1.258, 7.717, 1.218, 0.043, 0.197, 0x5e4741)
      s.mesh(new T.PlaneGeometry(2.061, 2.913).rotateX(-half).translate(0, -1.17, 7.683), 0xff720e, 'glow')
    })
  flywheel(s, -2.48, 0.69, 18)
  flywheel(s, -8.22, -0.37, 15)
}
