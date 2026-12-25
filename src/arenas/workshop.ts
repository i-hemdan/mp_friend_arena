import * as T from 'three'
import { Stage, half, sides } from './stage.ts'
import { steel, dark } from './structure.ts'
import { shade } from './hardware.ts'

const alloy = 0xaaa393,
  black = 0x222527,
  red = 0xc04629

// Recessed slats have a dark return and a narrow rolled lip. A few
// exposed copper windings can be seen through the gaps from below.
export function louvers(s: Stage, x: number, y: number, z: number, w: number, h: number) {
  s.at([x, y, z], 0, () => {
    const n = Math.ceil(h / 0.254),
      step = h / n
    s.box(0, 0, 0.018, w, 0.94 * h, 0.039, 0x131617, 'plate')
    for (let j = 0; j < 7; j++) {
      const u = w * (j - 3) * 0.116
      s.rod([u, -h * 0.42, 0.042], [u, h * 0.42, 0.042], 0.048, 0x834529)
    }
    for (let j = 0; j < n; j++) {
      const v = h * ((j + 0.5) / n - 0.5)
      const g = new T.BoxGeometry(w - 0.075, step * 0.78, 0.039).rotateX(-0.48)
      s.mesh(g.translate(0, v, 0.147), 0x434247, 'plate')
      s.box(0, v - step * 0.323, 0.193, w - 0.107, 0.032, 0.032, 0x908676)
    }
    for (const k of sides) {
      s.box(k * (w / 2 - 0.038), 0, 0.121, 0.093, h + 0.042, 0.17, 0x353338)
      s.box(0, k * (h / 2 - 0.036), 0.113, w, 0.073, 0.174, 0x2c3033)
      for (const j of [-1, 0, 1])
        s.rod(
          [k * (w / 2 - 0.041), h * j * 0.399, 0.197],
          [k * (w / 2 - 0.041), h * j * 0.399, 0.237],
          0.033,
          alloy,
          'paint',
          6,
        )
      if (w > 2) s.box(k * w * 0.214, 0, 0.193, 0.051, h, 0.051, 0x544a44)
    }
  })
}

export function scope(s: Stage) {
  shade(s, 0, 0, 1.37, 1.086)
  s.cut(0, 0.247, 0, 0.868, 0.462, 0.578, 0.049, 0x827f6c, 'paint', 0.028)
  s.box(0, 0.268, 0.295, 0.812, 0.381, 0.032, 0xc3c3af)
  s.box(-0.125, 0.258, 0.322, 0.497, 0.334, 0.035, black)
  s.box(-0.125, 0.258, 0.343, 0.452, 0.298, 0.014, 0x13332e, 'lamp')
  for (let j = -4; j <= 4; j++) s.box(-0.125 + 0.047 * j, 0.261, 0.352, 0.003, 0.274, 0.002, 0x285744, 'lamp')
  for (let j = -2; j <= 2; j++) s.box(-0.125, 0.258 + 0.052 * j, 0.352, 0.422, 0.004, 0.002, 0x285744, 'lamp')
  s.panel(-0.125, 0.259, 0.357, 0.419, 0.269, 0x6afda2, 'trace')
  s.panel(-0.125, 0.258, 0.361, 0.612, 0.427, 0x2cdd79, 'glow')
  s.pool(-0.12, 0.221, 0.427, 0x3ee899, 0.963, 1.817)
  for (const k of sides) {
    for (let j = 0; j < 7; j++) s.box(k * 0.438, 0.244, -0.192 + j * 0.049, 0.015, 0.233, 0.023, 0x3e4137)
    s.box(k * 0.327, 0.038, 0, 0.146, 0.082, 0.514, dark)
    for (let i = 0; i < 3; i++) {
      const x = 0.265 + 0.056 * k,
        y = 0.366 - i * 0.093
      s.rod([x, y, 0.318], [x, y, 0.362], 0.038, black, 'paint', 10)
      s.box(x, y + 0.015, 0.364, 0.011, 0.025, 0.011, 0xf5ecbf)
    }
    s.rod([0.266 + k * 0.049, 0.101, 0.318], [0.266 + k * 0.049, 0.101, 0.4], 0.026, k > 0 ? red : dark)
    const u = 0.269 + k * 0.053
    s.pipe(
      [
        [u, 0.101, 0.39],
        [u, 0.063, 0.497],
        [u + 0.127, 0.02, 0.553],
        [0.652, 0.014, 0.383 + k * 0.034],
        [0.749, 0.033, 0.265 + k * 0.071],
      ],
      0.009,
      k > 0 ? red : black,
      'paint',
      5,
    )
    s.rod([0.749, 0.033, 0.265 + k * 0.071], [0.904, 0.033, 0.17 + k * 0.107], 0.021, k > 0 ? red : black)
    s.rod([0.899, 0.033, 0.17 + k * 0.107], [0.973, 0.033, 0.134 + k * 0.117], 0.006, alloy)
    s.rod([k * 0.244, 0.489, 0], [k * 0.244, 0.539, 0], 0.021, black)
  }
  s.box(0, 0.542, 0, 0.527, 0.043, 0.052, black)
}

export function toolkit(s: Stage) {
  shade(s, 0, 0, 1.12, 0.79)
  s.cut(0, 0.084, 0, 0.776, 0.164, 0.451, 0.044, 0x384a42)
  s.box(0, 0.177, 0, 0.729, 0.035, 0.415, 0x192225)
  for (let j = 0; j < 5; j++) {
    const x = -0.284 + j * 0.141
    s.rod([x, 0.211, -0.179], [x, 0.211, 0.137], 0.019, alloy)
    s.rod([x, 0.216, 0.027], [x, 0.216, 0.162], 0.041, j % 2 ? 0xffbd43 : red)
  }
  s.mesh(new T.BoxGeometry(0.771, 0.387, 0.043).rotateX(-0.221).translate(0, 0.317, -0.253), 0x33483d)
  for (const k of sides) {
    s.box(k * 0.263, 0.135, 0.234, 0.067, 0.083, 0.033, alloy)
    s.rod([k * 0.217, 0.198, -0.221], [k * 0.302, 0.198, -0.221], 0.027, black)
  }
  s.pipe(
    [
      [-0.131, 0.092, 0.234],
      [-0.127, 0.091, 0.298],
      [0.123, 0.091, 0.298],
      [0.127, 0.091, 0.234],
    ],
    0.016,
    black,
    'paint',
    6,
  )
}

export function sockets(s: Stage) {
  // A drawer left ajar and a row of different socket sizes.
  s.box(0.976, 0.624, 0.655, 0.851, 0.049, 0.264, black)
  s.box(0.976, 0.677, 0.784, 0.886, 0.146, 0.065, 0xa83224)
  s.box(0.975, 0.701, 0.846, 0.623, 0.029, 0.079, alloy)
  for (const a of sides) s.box(0.978 + a * 0.439, 0.661, 0.692, 0.022, 0.117, 0.218, steel)
  for (let j = 0; j < 6; j++) {
    const r = 0.032 + j * 0.004,
      u = 0.675 + j * 0.117
    s.rod([u, 0.641, 0.699], [u, 0.736, 0.699], r, alloy, 'paint', 10)
    s.rod([u, 0.737, 0.699], [u, 0.739, 0.699], r * 0.596, dark, 'paint', 6)
  }
}
export function spanner(s: Stage, x: number, y: number, z: number, angle: number) {
  s.at([x, y, z], angle, () => {
    shade(s, 0, 0, 0.746, 0.254)
    s.box(0, 0.022, 0, 0.364, 0.032, 0.058, 0xbab6a9)
    s.box(0, 0.039, 0, 0.24, 0.009, 0.027, 0x827a73)
    s.ring(0.214, 0.022, 0, 0.049, 0.019, alloy, true, 'paint', 10)
    const jaw = new T.TorusGeometry(0.061, 0.022, 5, 10, Math.PI * 1.456)
    s.mesh(
      jaw
        .rotateZ(-Math.PI * 0.705)
        .rotateX(half)
        .translate(-0.206, 0.026, 0),
      0xc7bfae,
    )
  })
}

// Rubber isolation mats and the insulating stripe at a switchboard.
// Short ribs are modelled at the entry edge where they catch the lamps.
export function mat(s: Stage, w: number) {
  const width = Math.min(w - 0.19, 4.276)
  s.cut(0, 0.01, 0.826, width, 0.02, 1.138, 0.038, 0x26282a, 'plate', 0.005)
  for (const k of sides) {
    s.box(0, 0.022, 0.826 + k * 0.484, width - 0.157, 0.006, 0.027, 0x976b36)
    s.box(k * (width / 2 - 0.091), 0.022, 0.826, 0.029, 0.006, 0.998, 0x976b36)
  }
  for (let j = -4; j <= 4; j++) s.box(0, 0.021, 0.826 + j * 0.1, width - 0.343, 0.008, 0.019, 0x424241)
  s.flat(0.26, 0.032, 0.784, width * 0.66, 0.883, 0x161218, 'scuff', 0.074)
}

// Maintenance alcove with crook hooks for leads, a spare fuse tray,
// clipped inspection sheet and a row of insulated screwdrivers.
export function toolWall(s: Stage, x: number) {
  s.at([x, 0, 0.083], 0, () => {
    s.cut(0, 1.723, 0, 2.777, 1.96, 0.137, 0.058, 0x29303c)
    s.box(0, 1.751, 0.073, 2.664, 1.801, 0.025, 0x746f5c, 'plate')
    s.box(0, 0.799, 0.088, 2.787, 0.108, 0.164, 0x524236)
    s.box(0, 2.688, 0.081, 2.8, 0.089, 0.139, 0xc48432)
    s.box(0.654, 1.951, 0.102, 0.791, 1.072, 0.035, 0x623823, 'wood')
    s.panel(0.647, 1.951, 0.129, 0.729, 0.937, 0xeddbac, 'forms')
    s.box(0.614, 2.432, 0.146, 0.273, 0.095, 0.053, alloy)
    s.box(0.608, 2.38, 0.168, 0.109, 0.066, 0.056, black)
    for (let j = 0; j < 3; j++) {
      const u = -1.017 + j * 0.469
      s.rod([u, 2.26, 0.055], [u, 2.26, 0.172], 0.047, black)
      s.rod([u, 2.26, 0.171], [u, 2.26, 0.195], 0.071, alloy)
      const y = 1.51 - j * 0.107
      for (let i = 0; i < 2; i++) {
        const r = 0.141 + i * 0.037,
          z = 0.107 + 0.041 * i
        s.pipe(
          [
            [u - 0.078, 2.081, z],
            [u - r, 1.82, z],
            [u - r, y, z],
            [u, y - 0.138, z],
            [u + r, y, z],
            [u + r, 1.957, z],
            [u + 0.077, 2.261, z],
            [u, 2.348, z],
            [u - 0.104, 2.232, z],
            [u - 0.103, 1.976, z],
          ],
          0.018,
          [black, red, 0x956929][j],
          'paint',
          5,
          20,
        )
      }
      s.rod([u + 0.143, y + 0.186, 0.187], [u + 0.143, y + 0.009, 0.187], 0.039, 0x2b2025)
      s.rod([u + 0.143, y + 0.004, 0.187], [u + 0.143, y - 0.076, 0.187], 0.014, alloy)
    }
    for (let i = 0; i < 6; i++) {
      const u = 0.345 + i * 0.124
      s.rod([u, 0.95, 0.131], [u, 1.201, 0.131], 0.014, alloy, 'paint', 5)
      s.rod([u, 1.173, 0.139], [u, 1.309 + i * 0.017, 0.139], 0.043, i % 2 ? red : 0xc58831)
    }
    s.box(0.641, 1.092, 0.134, 0.866, 0.067, 0.113, 0x383834)
    for (let j = 0; j < 4; j++) {
      const u = -1.081 + j * 0.314
      s.box(u, 0.936, 0.12, 0.283, 0.214, 0.162, j === 2 ? 0x745b41 : 0x484f56)
      s.box(u, 0.941, 0.202, 0.178, 0.089, 0.029, alloy)
    }
  })
}
