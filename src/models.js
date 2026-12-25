import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const forms = {
  box: new T.BoxGeometry().toNonIndexed(),
  soft: new RoundedBoxGeometry(1, 1, 1, 1, 0.13),
  ball: new T.SphereGeometry(0.5, 12, 8).toNonIndexed(),
  tube: new T.CylinderGeometry(0.5, 0.5, 1, 20).toNonIndexed(),
  cone: new T.ConeGeometry(0.5, 1, 9).toNonIndexed(),
  roof: new T.ConeGeometry(0.71, 1, 4).rotateY(Math.PI / 4).toNonIndexed(),
}
// Bake static pieces into a single vertex-coloured draw call per moving assembly.
export function sculpt(build, metal = 0) {
  const parts = []
  function add(type, color, x, y, z, w, h, d, rz = 0, ry = 0) {
    const g = (type.isBufferGeometry ? type : forms[type].clone())
      .scale(w, h, d)
      .rotateZ(rz)
      .rotateY(ry)
      .translate(x, y, z)
    const colors = new Float32Array(g.attributes.position.count * 3),
      c = new T.Color(color)
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(g)
  }
  build(
    add,
    ...['box', 'soft', 'ball', 'tube', 'cone'].map(
      (type) =>
        (...args) =>
          add(type, ...args),
    ),
  )
  const merged = mergeGeometries(parts)
  parts.forEach((g) => g.dispose())
  const mesh = new T.Mesh(
    merged,
    new T.MeshStandardMaterial({ vertexColors: true, metalness: metal, roughness: metal ? 0.31 : 0.76 }),
  )
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
const ink = 0x24334b,
  cream = 0xffe6b0,
  gold = 0xffb348
export { token } from './tokens.js'
export function building(level, ny) {
  return sculpt((add, b, s, o, c) => {
    const hotel = level === 5
    for (let k = 0; k < (hotel ? 1 : level); k++) {
      const x = hotel ? 0 : (k - (level - 1) / 2) * 0.22,
        w = hotel ? 0.74 : 0.2,
        h = hotel ? 0.49 : ny ? 0.32 : 0.21
      b(cream, x, h / 2, 0, w, h, 0.29)
      if (ny) b(ink, x, h, 0, w + 0.02, 0.05, 0.31)
      else add('roof', hotel ? 0xe95336 : 0x169883, x, h + 0.07, 0, w + 0.04, 0.15, 0.36)
      for (let j = 0; j < (hotel ? 4 : 1); j++)
        b(ink, x + (hotel ? (j - 1.5) * 0.16 : 0), h * 0.57, 0.149, 0.086, h * 0.54, 0.01)
      if (hotel) {
        b(0xd83e36, x, h + 0.016, 0, 0.79, 0.072, 0.36)
        b(ink, x, 0.11, 0.155, 0.14, 0.22, 0.026)
        b(gold, x, 0.226, 0.198, 0.246, 0.037, 0.132)
        for (const side of [-1, 1]) {
          b(0xd83e36, x + side * 0.327, h * 0.5, 0.153, 0.049, h, 0.032)
          b(cream, x + side * 0.113, 0.101, 0.237, 0.018, 0.202, 0.018)
        }
        c(gold, x, h + 0.14, 0, 0.12, 0.1, 0.12)
      } else if (!ny) b(ink, x + 0.058, h + 0.071, -0.067, 0.041, 0.142, 0.054)
    }
  })
}
// One radius origin for the asphalt, kerbs, markings and moving cars.
const bend = 3.51
export function circuit(radius = 4.273) {
  const path = new T.CurvePath()
  const handle = bend + (radius - bend) * 0.55228475
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    const at = (u, v) =>
      new T.Vector3(Math.cos(a) * u + Math.sin(a) * v, 0, Math.cos(a) * v - Math.sin(a) * u)
    path.add(new T.LineCurve3(at(-bend, radius), at(bend, radius)))
    path.add(
      new T.CubicBezierCurve3(
        at(bend, radius),
        at(handle, radius),
        at(radius, handle),
        at(radius, bend),
      ),
    )
  }
  return path
}
export function avenue(add, b, ny) {
  const asphalt = 0x293748
  function surface(radius, color, y) {
    const outline = circuit(radius)
      .getPoints(12)
      .map((v) => new T.Vector2(v.x, -v.z))
    const g = new T.ShapeGeometry(new T.Shape(outline)).rotateX(-Math.PI / 2).toNonIndexed()
    add(g, color, 0, y, 0, 1, 1, 1)
  }
  // The square paving under the roundabout fills the four outside pockets.
  b(0x82979c, 0, -0.032, 0, 8.99, 0.06, 8.99)
  surface(4.475, 0xdbd8bd, 0.001)
  surface(4.425, asphalt, 0.004)
  surface(4.388, 0xb0c4c4, 0.006)
  surface(4.369, asphalt, 0.008)
  surface(3.89, 0xb0c4c4, 0.011)
  surface(3.87, asphalt, 0.013)
  surface(3.826, 0xdfdabc, 0.016)
  surface(3.77, ny ? 0x688293 : 0x68b987, 0.034)
  // Brass studs in the four corner aprons.
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      add('tube', 0x334959, x * 4.33, 0.012, z * 4.33, 0.203, 0.034, 0.203)
      add('tube', 0xffde86, x * 4.33, 0.036, z * 4.33, 0.13, 0.026, 0.13)
    }
  const middle = circuit(4.13)
  for (let j = 0; j < 4; j++) {
    for (let k = 0; k < 2; k++) {
      const segment = middle.curves[j * 2 + k],
        count = k ? 4 : 24
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count,
          p = segment.getPointAt(t),
          v = segment.getTangentAt(t)
        if (k === 0 && Math.abs(t - 0.5) < 0.068) continue
        b(0xffcb67, p.x, 0.015, p.z, k ? 0.131 : 0.159, 0.005, 0.028, 0, Math.atan2(-v.z, v.x))
      }
    }
  }
  for (let i = -3; i <= 3; i++)
    for (const j of [-1, 1]) {
      b(0xf4f2db, i * 0.109, 0.019, 4.13 * j, 0.053, 0.008, 0.412)
      b(0xf4f2db, 4.13 * j, 0.019, i * 0.109, 0.412, 0.008, 0.053)
    }
}
export function district(ny) {
  return sculpt((add, b, s, o, c, n) => {
    const road = 0x31435a
    avenue(add, b, ny)
    b(ny ? 0x247198 : 0x32c2c7, -1.97, 0.041, 0, 0.77, 0.02, 7.65)
    for (let z of [-2, 2]) {
      s(ny ? 0x526582 : 0xe08754, -1.97, 0.104, z, 1.23, 0.12, 0.46)
      for (let i = -5; i <= 5; i++) b(0xaf6644, -1.97 + i * 0.112, 0.166, z, 0.01, 0.01, 0.42)
      for (let j of [-1, 1]) {
        b(cream, -1.97, 0.258, z + j * 0.22, 1.3, 0.035, 0.05)
        for (let k = -3; k <= 3; k++)
          b(cream, -1.97 + k * 0.195, 0.201, z + j * 0.22, 0.027, 0.112, 0.029)
      }
    }
    s(ny ? 0xe7ac37 : 0x183f46, 0.061, 0.06, 0, 4.66, 0.085, 3.31)
    s(ny ? 0x163352 : 0x167567, 0.061, 0.103, 0, 4.52, 0.035, 3.19)
    let seed = ny ? 93 : 117
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    function tree(x, z) {
      c(0x865339, x, 0.19, z, 0.065, 0.32, 0.065)
      o(rand() < 0.5 ? 0x168264 : 0x8ccc60, x, 0.43, z, 0.32, 0.38 + rand() * 0.26, 0.32)
    }
    function villa(x, z, h, k) {
      const wall = [0xffcf8a, 0xdaece2, 0xf8bb95, 0xffebbd][k % 4]
      const roof = [0xc75236, 0x237e81, 0xb83f32][k % 3]
      b(wall, x, h / 2 + 0.05, z, 0.61, h, 0.54)
      b(cream, x, h + 0.046, z, 0.68, 0.055, 0.61)
      add('roof', roof, x, h + 0.194, z, 0.77, 0.26, 0.69)
      b(roof, x + 0.183, h + 0.266, z - 0.08, 0.092, 0.191, 0.095)
      for (let side of [-1, 1]) {
        b(ink, x, 0.18, z + side * 0.276, 0.113, 0.26, 0.022)
        for (const u of [-0.196, 0.196]) {
          b(0x295768, x + u, 0.22, z + side * 0.278, 0.121, 0.144, 0.024)
          b(cream, x + u, 0.22, z + side * 0.294, 0.017, 0.144, 0.011)
          b(0xffde86, x + side * 0.31, 0.217, z + u * 0.72, 0.02, 0.152, 0.114)
        }
        if (h > 0.55) b(0x385b70, x, h - 0.074, z + side * 0.278, 0.456, 0.106, 0.022)
      }
    }
    function beacon(x, z) {
      c(ink, x, 0.109, z, 0.66, 0.17, 0.66)
      for (let i = 0; i < 5; i++) {
        const size = 0.438 - i * 0.033
        c(i % 2 ? 0xd44730 : 0xffefcd, x, 0.299 + i * 0.217, z, size, 0.219, size)
      }
      c(ink, x, 1.298, z, 0.493, 0.078, 0.493)
      c(0xffde86, x, 1.46, z, 0.302, 0.26, 0.302)
      for (let j of [-1, 1])
        for (let l of [-1, 1]) b(ink, x + j * 0.116, 1.46, z + l * 0.116, 0.026, 0.274, 0.026)
      n(0xcd3e2e, x, 1.686, z, 0.49, 0.226, 0.49)
      o(gold, x, 1.815, z, 0.076, 0.076, 0.076)
    }
    function spire(x, z) {
      const limestone = 0xd2c1a7
      for (const [y, w, h] of [
        [0.05, 0.74, 0.47],
        [0.52, 0.56, 1.05],
        [1.57, 0.42, 0.31],
        [1.88, 0.31, 0.22],
        [2.1, 0.19, 0.19],
      ]) {
        b(limestone, x, y + h / 2, z, w, h, w)
        b(ink, x, y + h, z, w + 0.034, 0.043, w + 0.034)
        for (let side of [-1, 1])
          for (let i = -1; i <= 1; i++) {
            const line = i * w * 0.27
            b(0x34546a, x + line, y + h / 2, z + side * w * 0.502, w * 0.126, h * 0.82, 0.012)
            b(0x34546a, x + side * w * 0.502, y + h / 2, z + line, 0.012, h * 0.82, w * 0.126)
          }
      }
      c(gold, x, 2.384, z, 0.105, 0.18, 0.105)
      c(ink, x, 2.54, z, 0.026, 0.18, 0.026)
      o(0xffde86, x, 2.65, z, 0.067, 0.067, 0.067)
    }
    function tower(x, z, h, k) {
      const shade = [0xb25d48, 0x7ab1ca, 0x52819b, 0x99c3d2, 0xad5641, 0x356c84][k % 6]
      s(shade, x, h / 2 + 0.07, z, 0.66, h, 0.65)
      b(0xb2c9d2, x, h + 0.07, z, 0.72, 0.075, 0.72)
      b(road, x, h + 0.12, z, 0.53, 0.035, 0.53)
      b(shade, x - 0.07, h + 0.18, z, 0.28, 0.13, 0.25)
      if (k % 3 === 0) {
        // Water tower on a steel frame
        const tx = x + 0.124
        for (let j of [-1, 1]) b(ink, tx + j * 0.084, h + 0.197, z, 0.019, 0.158, 0.02)
        c(0xb76842, tx, h + 0.344, z, 0.242, 0.206, 0.242)
        c(ink, tx, h + 0.369, z, 0.25, 0.026, 0.25)
        n(ink, tx, h + 0.498, z, 0.301, 0.118, 0.301)
      } else if (k % 3 === 1) {
        for (let j of [-1, 1]) b(0x426288, x + 0.12 * j, h + 0.266, z, 0.207, 0.026, 0.36)
      } else if (h > 1.8) {
        c(ink, x, h + 0.43, z, 0.035, 0.59, 0.035)
        o(gold, x, h + 0.75, z, 0.075, 0.075, 0.075)
      }
      for (let y = 0.32; y < h; y += 0.235)
        for (let j of [-1, 1]) {
          const glass = rand() > 0.63 ? 0xffde86 : 0x30526a
          for (let col = -1; col <= 1; col++)
            b(
              col === 0 && k % 2 === 0 ? 0x30526a : glass,
              x + col * 0.182,
              y,
              z + j * 0.326,
              0.142,
              0.115,
              0.012,
            )
          if (k % 3 === 1) b(cream, x, y - 0.073, z + j * 0.346, 0.584, 0.026, 0.091)
          b(glass, x + j * 0.332, y, z, 0.012, 0.115, 0.51)
        }
    }
    for (let i = 0; i < 8; i++) {
      const x = -3.2 + i * 0.91
      if (i !== 1) {
        if (ny) {
          if (i === 4) spire(x, -2.69)
          else tower(x, -3.04, [0.9, 0, 1.32, 1.34, 0, 1.22, 1.24, 0.88][i], i)
        } else if (i === 2) beacon(x, -2.977)
        else villa(x, -3.12, 0.44 + 0.31 * rand(), i)
      }
      if (i % 3 !== 1) {
        if (ny) tower(x, 3.15, 0.35 + rand() * 0.33, i + 2)
        else villa(x, 3.15, 0.38 + rand() * 0.115, i + 2)
      }
      if (!ny || i !== 4) tree(x - 0.21, -2.49)
      tree(x + 0.28, 2.56)
    }
    for (let i = 0; i < 5; i++)
      for (let j of [-1, 1]) {
        const z = -1.7 + i * 0.86
        if (i !== 2) {
          if (ny) tower(j * 3.26, z, 0.64 + rand() * 0.78, i + 2)
          else if (i % 2) villa(j * 3.26, z, 0.48 + rand() * 0.21, i + 2)
          else tree(j * 3.25, z)
        }
        tree(j * 2.72, z + 0.21)
      }
    for (let j of [-1, 1]) {
      b(ny ? 0x9cb5c6 : cream, 0.43, 0.056, j * 2.04, 3.92, 0.026, 0.28)
      for (let x of [-1.33, 2.22]) tree(x, j * 2.38)
      for (let x of [-1.32, 0.43, 2.18]) {
        const z = j * 2.194
        c(ink, x, 0.276, z, 0.031, 0.444, 0.031)
        c(ink, x, 0.099, z, 0.073, 0.115, 0.073)
        o(0xffde86, x, 0.525, z, 0.122, 0.143, 0.122)
        n(ink, x, 0.605, z, 0.163, 0.067, 0.163)
      }
    }
  })
}
