import * as T from 'three'
import type { Block } from '../maps/plan.ts'
import { Stage, half, sides, type XYZ } from './stage.ts'
import { arch, palm, paving, sheet } from './detail.ts'
import { sequence } from './weathering.ts'
import { faces, shell } from './structure.ts'

const honey = 0xffdea3,
  limestone = 0xfff6d4,
  old = 0xe5ba8e,
  bronze = 0xb67632,
  gold = 0xffcb5e,
  jade = 0x188981
const stone = 'sandstone'
const square = (n: number) => n * n

// A ribbed lotus capital with a turquoise collar and a square impost.
function pillar(s: Stage, h: number, r: number) {
  const base = r * 1.16
  s.cut(0, 0.22, 0, base * 2, 0.44, base * 2, 0.12, old, stone)
  const shaft = new T.CylinderGeometry(r * 0.76, r * 0.89, h - 1.4, 20, 5)
  for (let i = 0; i < shaft.attributes.uv.count; i++)
    shaft.attributes.uv.setX(i, shaft.attributes.uv.getX(i) * 1.65)
  s.mesh(shaft.translate(0, (h - 0.52) * 0.5, 0), 0xffdcc8, stone, false, undefined, true)
  for (let i = 0; i < 12; i++)
    s.at([0, 0, 0], (Math.PI * i) / 6, () => {
      s.rod([0, 0.82, 0.85 * r], [0, h - 1.2, 0.72 * r], 0.058 * r, 0xffe1a7, 'concrete', 5)
    })
  for (const [y, a, b, depth, color] of [
    [0.45, 1.08, 1.08, 0.16, limestone],
    [0.61, 1.07, 0.91, 0.18, honey],
    [0.79, 0.93, 0.93, 0.09, bronze],
    [h - 1.34, 0.82, 0.82, 0.28, jade],
    [h - 1.06, 0.91, 0.91, 0.12, gold],
    [h - 0.94, 0.86, 1.16, 0.45, old],
    [h - 0.49, 1.18, 1.18, 0.12, bronze],
  ])
    s.rod([0, y, 0], [0, y + depth, 0], r * a, color, 'paint', 16, r * b)
  s.cut(0, h - 0.18, 0, 2.56 * r, 0.36, 2.56 * r, 0.13, limestone, stone)
}

// Chipped free-standing blocks, rather than a single rectangular stump.
function rubbleWall(s: Stage, b: Block) {
  const rand = sequence(1300 + Math.round(12 * b.x + 17 * b.z))
  const across = b.w > b.d,
    l = Math.max(b.w, b.d),
    d = Math.min(b.w, b.d)
  s.at([b.x, b.bottom, b.z], across ? 0 : half, () => {
    const h = b.top - b.bottom,
      rows = Math.max(1, Math.round(h / 0.83))
    for (let i = 0; i < rows; i++) {
      let x = -l / 2
      while (x < l / 2 - 0.03) {
        const left = l / 2 - x
        const len =
          left < 2.65 ? left : Math.min(left - 0.75, (i % 2 && x === -l / 2 ? 0.83 : 1.52) + rand() * 0.55)
        const last = i === rows - 1
        const rh = h / rows - (last ? 0.044 + rand() * 0.13 : 0.012)
        s.at([x + len / 2, (i * h) / rows + rh / 2, 0], (rand() - 0.5) * 0.027, () => {
          s.cut(
            0,
            0,
            0,
            len - 0.02,
            rh,
            d - 0.02 - rand() * 0.048,
            0.05 + rand() * 0.096,
            rand() < 0.3 ? 0xd2a886 : 0xf2d9be,
            stone,
            0.049,
          )
        })
        x += len
      }
    }
    if (h > 2.5) {
      for (const side of sides)
        s.at([0, 0, (side * d) / 2], side > 0 ? 0 : Math.PI, () => {
          const width = Math.min(l * 0.64, 1.86)
          s.box(0, h * 0.61, -0.04, width + 0.12, 1.68, 0.22, bronze)
          s.tile(0, h * 0.61, 0.075, width, 1.56, 0xffdfb5, 'solar')
        })
    }
  })
}

function needle(s: Stage, b: Block) {
  const { x, z, w, top: h } = b
  const base = w * 0.48,
    peak = h - 0.55 * w
  s.cut(x, 0.29, z, w, 0.58, w, 0.085, honey, stone)
  s.cut(x, 0.78, z, w * 0.94, 0.4, w * 0.94, 0.085, old, stone)
  const g = new T.BoxGeometry(0.905 * w, peak - 0.96, 0.905 * w, 3, 8, 3)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const k = 1 - 0.25 * (p.getY(i) / (peak - 0.96) + 0.5)
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k)
  }
  g.computeVertexNormals()
  s.mesh(g.translate(x, (peak + 0.96) / 2, z), 0xffedd7, stone)
  s.mesh(
    new T.ConeGeometry(0.53 * w, h - peak, 4).rotateY(Math.PI / 4).translate(x, (h + peak) / 2, z),
    gold,
    'brass',
  )
  for (const [y, r, t, c] of [
    [1, 0.93, 0.18, bronze],
    [peak - 0.53, 0.78, 0.37, jade],
    [peak - 0.3, 0.8, 0.09, gold],
    [peak - 0.09, 0.83, 0.13, limestone],
  ]) {
    s.cut(x, y, z, w * r, t, w * r, 0.05, c, 'paint')
  }
  for (let i = 0; i < 4; i++)
    s.at([x, 0, z], i * half, () => {
      const length = peak - 1.7
      if (length < 1.5) return
      const lean = Math.atan((0.113 * w) / (peak - 0.96))
      s.at([0, 1, base * 0.947], 0, () => {
        const layout = (dx: number, dy: number, dz: number, w: number, h: number, d: number, c: number) => {
          const relief = new T.BoxGeometry(w, h, d).translate(dx, dy, dz).rotateX(-lean)
          s.mesh(relief, c, 'paint')
        }
        layout(0, length * 0.5, 0.018, base * 0.78, length, 0.04, 0x0e6d68)
        for (const side of sides) layout(side * base * 0.399, length * 0.5, 0.04, 0.042, length, 0.055, gold)
        const n = Math.floor(length / 0.7)
        for (let j = 0; j < n; j++) {
          const h = ((j + 0.5) * length) / n
          const diamond = new T.BoxGeometry(0.21, 0.21, 0.052)
            .rotateZ(Math.PI / 4)
            .translate(0, h, 0.058)
            .rotateX(-lean)
          s.mesh(diamond, 0xf7be5c, 'brass')
          for (const side of sides) layout(0, h + 0.211 * side, 0.062, 0.27, 0.035, 0.025, 0xffdf80)
        }
      })
    })
}

function sanctuary(s: Stage, b: Block) {
  const { x, z, w, d, bottom: y, top } = b
  if (b.kind === 'deck') {
    shell(s, b, 0xfff4d7, stone)
    for (let i = 0; i < 4; i++)
      s.at([0, top, 0], i * half, () => {
        for (const side of sides) {
          s.box(4.45 * side, -0.21, 6.531, 4.12, 0.32, 0.08, jade)
          s.box(4.45 * side, -0.43, 6.529, 4.12, 0.085, 0.065, gold)
        }
        s.box(0, -0.055, 6.45, 12.75, 0.18, 0.21, limestone, 'granite')
      })
    for (const [r, t, color] of [
      [4.24, 0.084, bronze],
      [4.04, 0.026, jade],
      [1.44, 0.07, jade],
      [1.61, 0.035, gold],
    ])
      s.ring(0, top + 0.019, 0, r, t, color, true, 'paint', 64)
    for (let i = 0; i < 24; i++)
      s.at([0, top, 0], (Math.PI * i) / 12, () => {
        const l = i % 2 ? 1.76 : 1.19
        s.mesh(
          new T.ConeGeometry(0.156, l, 4).rotateX(half).translate(0, -0.018, 1.73 + l * 0.5),
          i % 2 ? bronze : jade,
        )
      })
    return
  }
  if (b.up) {
    shell(s, b, 0xfff8da, stone)
    s.at([x, 0, z], { N: Math.PI, S: 0, E: half, W: -half }[b.up], () => {
      // Thin nosings follow the continuous collision ramp.
      for (let i = 1; i < 15; i++) {
        const t = i / 15
        s.box(0, t * top + 0.006, 6 * t - 3, 4.79, 0.065, 0.094, i % 5 ? 0xf9cd91 : bronze, 'concrete')
      }
      for (const side of sides)
        s.beam([side * 2.24, 0.01, -3], [side * 2.24, top + 0.01, 3], 0.18, limestone, 0.15)
    })
    return
  }
  const h = top - y
  s.cut(x, y + h * 0.47, z, w * 0.94, h * 0.92, d * 0.94, 0.1, limestone, stone)
  s.cut(x, y + h - 0.12, z, w, 0.24, d, 0.075, old, 'granite')
  s.cut(x, y + h - 0.29, z, w * 0.98, 0.12, d * 0.98, 0.04, jade)
  faces(s, b, l => {
    if (l < 1.5) return
    const count = Math.floor(l / 0.75)
    for (let j = 0; j < count; j++)
      s.panel(((j + 0.5) / count - 0.5) * l, h * 0.38, 0.008, 0.5, 0.5, honey, 'solar')
  })
}

// The ring hangs from four independent fabric panels. Their catenary and
// central opening leave a pool of direct sunlight on the launcher below.
function canopy(s: Stage) {
  const pin = (i: number): XYZ => [
    Math.cos(i * half + Math.PI / 4) * 7.64,
    i % 2 ? 6.15 : 8.1,
    Math.sin(i * half + Math.PI / 4) * 7.64,
  ]
  for (let i = 0; i < 4; i++) {
    const a = pin(i),
      b = pin(i + 1)
    s.rod(a, [a[0] * 0.285, 7.73, a[2] * 0.285], 0.04, bronze)
    const position = (u: number, v: number): XYZ => {
      const theta = (i + u) * half + Math.PI / 4
      const edge = (axis: number) => a[axis] * (1 - u) + b[axis] * u
      const scallop = Math.sin(Math.PI * u)
      const y =
        edge(1) * (1 - v) +
        7.72 * v -
        scallop * (1 - v) * 0.72 -
        Math.sin(v * Math.PI) * (0.83 + 0.25 * scallop)
      return [
        edge(0) * (1 - v) + Math.cos(theta) * v * 2.25,
        y + 0.095 * Math.sin(22 * u + v * 0.68),
        edge(2) * (1 - v) + Math.sin(theta) * v * 2.25,
      ]
    }
    sheet(s, 32, 7, position, 0xf3efe1, 'wing', true)
    const rim = Array.from({ length: 17 }, (_, j) => position(j / 16, 0))
    s.pipe(rim, 0.052, gold, 'paint', 6, 34)
    for (let j = 1; j < 16; j++) {
      const [x, y, z] = rim[j]
      s.rod([x, y, z], [x + 0.03, y - 0.13 - 0.12 * (j % 2), z], 0.03, gold, 'paint', 5, 0.071)
    }
  }
  s.ring(0, 7.76, 0, 2.22, 0.145, gold, true, 'brass', 48)
  s.ring(0, 7.73, 0, 1.78, 0.059, bronze, true, 'paint', 48)
  for (let i = 0; i < 32; i++)
    s.at([0, 7.76, 0], (i * Math.PI) / 16, () => {
      s.rod([0, 0, 2.12], [0, -0.055, 1.46 + (i % 2) * 0.28], 0.138, gold, 'brass', 4, 0.029)
    })
}

function gate(s: Stage, i: number) {
  s.at([0, 0, 0], i * half, () => {
    for (const side of sides) {
      s.at([6 * side, 0, 15.8], 0, () => pillar(s, 6.5, 1.02))
      // Pennants hang on the outside of each gateway.
      s.at([6 * side, 0, 15.8], Math.PI, () => {
        s.rod([-0.92, 6.09, 1.36], [0.92, 6.09, 1.36], 0.051, bronze)
        sheet(
          s,
          14,
          8,
          (u, v) => [
            (u - 0.5) * 1.66,
            3.78 + 2.31 * v,
            1.375 + 0.069 * Math.sin(13 * u + v * 2) + 0.26 * square(1 - v),
          ],
          0xffffed,
          'wing',
          true,
        )
      })
    }
    s.at([0, 0, 15.8], 0, () => {
      arch(s, 5.94, 10.37, 3.04, 0.69, 1.7, limestone, stone)
      s.cut(0, 9.25, 0, 1.71, 1.69, 1.93, 0.1, honey, stone)
      for (const k of sides) {
        s.at([0, 0, k * 0.991], k > 0 ? 0 : Math.PI, () => {
          s.panel(0, 9.22, 0.034, 1.54, 1.54, 0xffffff, 'solar')
          s.box(0, 9.22, 0.001, 1.61, 1.61, 0.055, bronze)
        })
        for (const d of [0, 0.68]) {
          const arc: XYZ[] = Array.from({ length: 25 }, (_, i) => [
            (5.185 + d) * Math.cos((i * Math.PI) / 24),
            5.94 + (3.04 + d) * Math.sin((i * Math.PI) / 24),
            0.867 * k,
          ])
          s.pipe(arc, d ? 0.116 : 0.071, d ? 0x297878 : bronze, 'paint', 6, 32)
        }
      }
    })
    for (let j = 0; j < 8; j++) {
      const length = 6.125,
        x = (j - 3.5) * length
      s.cut(x, 0.634, 25.04, length - 0.016, 1.27, 1.08, 0.09, honey, stone)
      s.cut(x, 1.283, 25.01, length - 0.018, 0.13, 1.09, 0.054, old, 'granite')
      if ((i + j) % 3 === 1) continue
      s.cut(x, 1.61, 25.36, 1.57, 0.66, 1.62, 0.08, limestone, stone)
      const h = (i + j) % 2 ? 4 : 2.8
      s.rod([x, 1.92, 25.36], [x, h, 25.36], 0.56, honey, 'granite', 10, 0.48)
      s.cut(x, h + 0.13, 25.36, 1.26, 0.3, 1.26, 0.065, old, stone)
    }
  })
}

// Terraces, aqueducts and palm groves beyond the movement boundary.
function oasis(s: Stage) {
  const rand = sequence(451)
  s.mesh(new T.PlaneGeometry(158, 158).rotateX(-half).translate(0, -3, 0), 0xe3b47b, 'gravel')
  for (let i = 0; i < 4; i++)
    s.at([0, 0, 0], i * half, () => {
      for (let j = 0; j < 8; j++) {
        const x = j * 8 - 27,
          z = 29 + rand() * 4
        palm(s, x, z, 6.9 + rand() * 5.9, 67 + j + i * 99, 0.65 + rand() * 0.41, -2.9)
        for (let k = 0; k < 3; k++) {
          const h = rand() * 5.6
          s.mesh(
            new T.DodecahedronGeometry(1)
              .scale(2 + rand() * 4, h, 3 + rand() * 3)
              .rotateY(rand() * 3)
              .translate(x + rand() * 5, -3, 35 + rand() * 14),
            0xd8a47b,
            'granite',
          )
        }
      }
      for (let j = -4; j <= 4; j++) {
        const x = j * 9.45,
          z = 53 + i * 3,
          h = (i % 2 ? 2 : 6) + (j > -3 && j < 4 ? i * 2 : 0)
        s.cut(x, h * 0.5 - 1.55, z, 9.42, h + 3.02, 5, 0.12, old, stone)
        if ((j + 5 + i) % 4 !== 1) {
          s.box(x - 4, h + 2.7, z, 1.45, 5.54, 2.5, 0xefa965, stone)
          s.box(x + 4, h + 2.7, z, 1.45, 5.54, 2.5, 0xefa965, stone)
          s.at([x, h + 5.4, z], 0, () => arch(s, 0, 6.56, 2.37, 0.79, 2.16, honey, stone, 11))
        }
      }
      if (i === 2) return
      const x = i % 2 ? 14 : -22
      s.at([x, 0, 42], -0.08, () => {
        for (let j = 0; j < 5; j++)
          s.cut(0, 1 + j * 3.3, 0, 16 - j * 1.79, 3.33, 15 - j * 1.74, 0.08, limestone, stone)
        for (const side of sides) s.box(2.9 * side, 17.6, 0, 0.79, 4.7, 3.48, honey, stone)
        s.box(0, 20, 0, 7.5, 0.94, 4, bronze)
        s.box(0, 20.61, 0, 8.43, 0.34, 4.35, limestone)
        s.ring(0, 23.36, 0, 2.6, 0.21, gold, false, 'brass')
        for (const k of sides) s.rod([k * 0.75, 20.72, 0], [k * 0.75, 21.4, 0], 0.14, bronze)
        s.rod([0, 22.37, -0.07], [0, 22.37, 0.07], 1.4, gold, 'brass', 24)
      })
    })
}

// Two small flights ride the thermals above the outer wall. The elbow,
// long swept primaries and forked tail keep a readable silhouette at range.
function swifts(s: Stage) {
  const shape = new T.InstancedBufferGeometry()
  const verts: number[] = []
  const body = new T.OctahedronGeometry(1).scale(0.071, 0.072, 0.269)
  verts.push(...body.attributes.position.array)
  body.dispose()
  for (const d of sides) {
    const root: XYZ = [0, 0.012, -0.16],
      back: XYZ = [0, 0, 0.127]
    const elbow: XYZ = [d * 0.313, 0.081, -0.151],
      wrist: XYZ = [d * 0.316, 0.077, 0.029]
    const tip: XYZ = [d * 0.682, 0.037, 0.262]
    verts.push(...root, ...elbow, ...back, ...elbow, ...wrist, ...back, ...wrist, ...elbow, ...tip)
    verts.push(...back, d * 0.149, -0.022, 0.381, 0, 0.014, 0.235)
  }
  shape.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  const flock: number[] = [],
    rand = sequence(3395)
  for (let i = 0; i < 10; i++)
    flock.push((i < 6 ? 0.58 : 3.81) + rand() * 0.46, 25 + rand() * 8, 13 + rand() * 4, rand() * 6.28)
  shape.setAttribute('flight', new T.InstancedBufferAttribute(new Float32Array(flock), 4))
  shape.instanceCount = flock.length / 4
  const birds = new T.Mesh(
    shape,
    new T.ShaderMaterial({
      uniforms: { time: s.clock },
      side: T.DoubleSide,
      vertexShader: `
      uniform float time;
      attribute vec4 flight;
      varying float haze;
      void main(){
        float beat = (17. + flight.w)*time + flight.w;
        float effort = smoothstep(.23,.84,sin(time*1.5+flight.w));
        vec3 p=position;
        float span=abs(p.x);
        if(span>.21) {
          float flap=.105+sin(beat)*.64*effort;
          float outer=max(span-.32,0.);
          p.y+=min(span,.32)*sin(flap)+outer*sin(flap+cos(beat)*effort*.57);
          p.x*=cos(flap);
          p.z+=outer*abs(flap)*.31;
        }
        float a = flight.x + time*.245 + sin(time*.51+flight.w)*.058;
        float bank = -.29 + sin(time*.8+flight.w)*.28;
        p.xy = mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*p.xy;
        vec2 radius = vec2(cos(a),sin(a));
        p.xz = radius*(flight.y+p.x+1.34*sin(time*.42+flight.w)) - p.z*vec2(-radius.y,radius.x);
        p.y += flight.z+.81*sin(time*.67+flight.w)+.36*cos(a*3.);
        haze=smoothstep(15.,64.,distance(cameraPosition,p));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
      fragmentShader: `
      varying float haze;
      void main(){
        gl_FragColor=vec4(mix(vec3(.052,.06,.067),vec3(.32,.34,.37),haze),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  birds.frustumCulled = false
  s.root.add(birds)
}

function agave(s: Stage, x: number, z: number, height: number, rand: () => number) {
  s.at([x, 0.012, z], rand() * 6, () => {
    s.flat(0, 0.022, 0, height * 2, height * 2, 0x4d3619, 'shade')
    for (let i = 0; i < 17; i++) {
      const angle = 2.4 * i,
        r = (0.27 + (0.63 * i) / 17) * height,
        up = height * (0.9 - i * 0.028 + rand() * 0.17)
      const color = [0x4d892e, 0x8da63b, 0x427553, 0x639446, 0x44754d][i % 5]
      s.at([0, 0, 0], angle, () => {
        sheet(
          s,
          2,
          3,
          (u, v) => [
            (u - 0.5) * 0.25 * height * (1.09 - v * v),
            up * (v + 0.63 * v * (1 - v)) - 0.046 * height * Math.sin(u * Math.PI),
            v * v * r,
          ],
          color,
          'paint',
          true,
        )
      })
    }
    if (rand() < 0.52) {
      const y = height * 1.17
      s.rod([0, 0.12, 0], [0.05, y, 0], 0.021, 0x547731)
      for (let i = 0; i < 6; i++)
        s.at([0.05, y + i * 0.055, 0], 2.4 * i, () => {
          s.rod([0, 0, 0], [0, 0.14, 0.12], 0.056, i % 2 ? 0xff6736 : 0xffbf32, 'paint', 5, 0.021)
        })
    }
  })
}

function pottery(s: Stage, x: number, z: number, height: number) {
  const r = height * 0.38
  for (const [a, b, y1, y2, color] of [
    [0.44, 1, 0, 0.55, 0xb45e30],
    [1, 0.9, 0.55, 0.72, 0xb45e30],
    [0.9, 0.81, 0.72, 0.786, 0x135c67],
    [0.81, 0.39, 0.786, 0.92, 0xbc6138],
    [0.39, 0.4, 0.92, 1, 0xaa4b26],
  ]) {
    s.rod([x, y1 * height, z], [x, y2 * height, z], r * a, color, 'paint', 12, r * b)
  }
  s.ring(x, height, z, r * 0.41, 0.024, 0xda8448, true, 'paint', 12)
  s.rod([x, height, z], [x, height + 0.004, z], r * 0.36, 0x36161a)
}

export function court(s: Stage) {
  const rand = sequence(913)
  paving(s, 0, 0, 49, 49, 'gravel', 0xffdfab)
  // The four processional ways are cut where the ramp takes over.
  for (let i = 0; i < 4; i++) {
    gate(s, i)
    s.at([0, 0, 0], i * half, () => {
      paving(s, 0, 18.5, 8.98, 12, stone, 0xffffe4, 0.012)
      for (const k of sides) {
        paving(s, k * 3.46, 9.5, 2.07, 6, stone, 0xffe4bc, 0.012)
        s.box(k * 4.29, 0.014, 15.5, 0.25, 0.015, 18, old, 'granite')
        s.box(k * 3.97, 0.016, 15.5, 0.09, 0.013, 18, jade)
        pottery(s, 4.95 * k, 16.86, 0.87)
        pottery(s, 5.52 * k, 17.13, 0.58)
      }
      // Low windswept dune lips and scatter confined to the feet of masonry.
      for (const [x, z] of [
        [-9, 9],
        [9, 9],
        [19, 16],
        [19, -11],
        [-17, 18],
        [-6, 16],
        [6, 16],
        [0, 18.6],
        [21.5, 22.3],
      ]) {
        s.flat(x, 0.027, z, 5, 3.3, 0x9b552b, 'dirt', rand() * 5)
        for (let j = 0; j < 11; j++) {
          const angle = rand() * 6.28,
            r = 1.31 + rand() * 1.06
          const size = 0.06 + rand() ** 2 * 0.32
          s.mesh(
            new T.DodecahedronGeometry(size)
              .rotateZ(rand())
              .scale(1, 0.48, 0.75)
              .translate(x + r * Math.cos(angle), 0.018, z + r * Math.sin(angle)),
            rand() < 0.3 ? 0xb38255 : 0xfbc786,
            'granite',
          )
        }
      }
      palm(s, -21.54, 24.95, 9.6 + rand() * 3.8, 191 + i, 1.18)
      palm(s, 24.96, 10, 8 + rand() * 2.5, 112 + i, 0.89)
      for (const [x, z] of [
        [9, 7.65],
        [7.67, 8.3],
        [10.34, 9.23],
        [9.8, 10.33],
        [17.49, 12],
        [17.6, 13],
        [16.93, 11.48],
        [3.04, 18.5],
        [-2.35, 17.43],
        [7.09, 16.8],
        [5.33, 14.15],
        [14.64, 13.41],
        [4.5, 6.78],
        [-3.8, 6.88],
      ])
        agave(s, x, z, 0.45 + rand() * 0.53, rand)
      s.at([0, 1.04, 0], 0, () => {
        for (let j = 0; j < 11; j++) agave(s, -23 + j * 4.56, 25.69, 0.67 + rand() * 0.95, rand)
      })
    })
  }
  for (const b of s.plan.blocks) {
    if (b.kind === 'edge' || b.model === 'pier') continue
    if (b.model === 'obelisk') needle(s, b)
    else if (b.model === 'ruin') rubbleWall(s, b)
    else sanctuary(s, b)
  }
  canopy(s)
  oasis(s)
  swifts(s)
}
