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
    const g = forms[type].clone().scale(w, h, d).rotateZ(rz).rotateY(ry).translate(x, y, z)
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
  const mesh = new T.Mesh(
    mergeGeometries(parts),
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
export function district(ny) {
  return sculpt((add, b, s, o, c, n) => {
    const road = 0x31435a,
      turf = 0x50ac86,
      trim = 0xffedbd
    s(road, 0, -0.077, 0, 8.96, 0.142, 8.96)
    s(turf, 0, 0.012, 0, 7.68, 0.045, 7.68)
    for (let i = -13; i <= 13; i++)
      for (let j of [-1, 1]) {
        b(trim, i * 0.3, 0.008, 4.14 * j, 0.145, 0.012, 0.026)
        b(trim, 4.14 * j, 0.008, i * 0.3, 0.026, 0.012, 0.145)
      }
    for (let i = -3; i <= 3; i++)
      for (let j of [-1, 1]) {
        b(trim, i * 0.109, 0.009, 4.14 * j, 0.055, 0.01, 0.38)
        b(trim, 4.14 * j, 0.009, i * 0.109, 0.38, 0.01, 0.055)
      }
    b(0x46c4cf, -1.97, 0.041, 0, 0.77, 0.02, 7.65)
    for (let z of [-2, 2]) {
      s(0xe08754, -1.97, 0.104, z, 1.23, 0.12, 0.46)
      for (let i = -5; i <= 5; i++) b(0xaf6644, -1.97 + i * 0.112, 0.166, z, 0.01, 0.01, 0.42)
      for (let j of [-1, 1]) {
        b(cream, -1.97, 0.258, z + j * 0.22, 1.3, 0.035, 0.05)
        for (let k = -3; k <= 3; k++)
          b(cream, -1.97 + k * 0.195, 0.201, z + j * 0.22, 0.027, 0.112, 0.029)
      }
    }
    s(0x286666, 0.061, 0.06, 0, 4.66, 0.085, 3.31)
    s(0x348779, 0.061, 0.103, 0, 4.52, 0.035, 3.19)
    let seed = 93
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    function tree(x, z) {
      c(0x865339, x, 0.19, z, 0.065, 0.32, 0.065)
      o(rand() < 0.5 ? 0x168264 : 0x8ccc60, x, 0.43, z, 0.32, 0.38 + rand() * 0.26, 0.32)
    }
    function tower(x, z, h, k) {
      const shade = [0xff9a67, 0xffcf82, 0x92bfdb, 0xfff0cf, 0xe97869, 0x5796ae][k % 6]
      s(shade, x, h / 2 + 0.07, z, 0.66, h, 0.65)
      b(cream, x, h + 0.07, z, 0.72, 0.075, 0.72)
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
      if (i !== 1) tower(x, -3.12, (ny ? 1.5 : 1) * (0.66 + rand() * 1.38), i)
      if (i % 3 !== 1) tower(x, 3.15, 0.36 + rand() * 0.42, i + 2)
      tree(x - 0.21, -2.49)
      tree(x + 0.28, 2.56)
    }
    for (let i = 0; i < 5; i++)
      for (let j of [-1, 1]) {
        const z = -1.7 + i * 0.86
        if (i !== 2) tower(j * 3.26, z, (ny ? 1.25 : 1) * (0.58 + rand() * 0.72), i + 2)
        tree(j * 2.72, z + 0.21)
      }
    for (let j of [-1, 1]) {
      b(cream, 0.43, 0.056, j * 2.04, 3.92, 0.026, 0.28)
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
