import * as T from 'three'
import { sculpt, avenue } from './models.js'

const leaf = 0x164d40,
  brick = 0xbc593c,
  clay = 0xee986a,
  yellow = 0xffb817,
  milk = 0xfff4db,
  light = 0xffde86,
  ink = 0x193340
const sides = [-1, 1]
function cabin(add, b, s, o, c) {
  s(yellow, 0, 0, 0, 0.43, 0.33, 0.33)
  s(ink, 0, 0.053, 0, 0.437, 0.174, 0.339)
  for (let x of [-0.16, 0, 0.16]) b(milk, x, 0.051, 0, 0.019, 0.177, 0.344)
  b(yellow, 0, 0.184, 0, 0.443, 0.05, 0.349)
  for (const side of sides) b(ink, side * 0.146, 0.212, 0, 0.033, 0.009, 0.28)
  c(ink, 0, 0.261, 0, 0.028, 0.14, 0.028)
  b(ink, 0, 0.329, 0, 0.144, 0.04, 0.04)
}
function vehicle(b, s, mode, x, y, z) {
  const bus = mode === 35
  s(bus ? 0x56a949 : milk, x, y, z, 0.69, 0.237, 0.228)
  b(ink, x, y + 0.037, z, 0.697, 0.107, 0.236)
  b(mode === 15 ? 0xf29a32 : 0x17a464, x, y - 0.04, z, 0.695, 0.044, 0.236)
  for (const col of [-0.26, -0.12, 0.02, 0.16, 0.27]) b(milk, x + col, y + 0.04, z, 0.019, 0.124, 0.24)
  for (const side of sides) b(ink, x + 0.208 * side, y - 0.111, z, 0.113, 0.061, 0.204)
  for (const k of sides) {
    b(mode === 15 ? 0xf29a32 : leaf, x, y + 0.119, z + k * 0.082, 0.602, 0.014, 0.029)
    b(0x849499, x + k * 0.171, y + 0.134, z, 0.129, 0.028, 0.086)
  }
  if (mode === 15) b(ink, x, y + 0.146, z, 0.102, 0.067, 0.041)
}
export function paisaStreet(i) {
  return sculpt((add, b, s, o, c) => {
    if (i === 25) {
      cabin(add, b, s, o, c)
      return
    }
    if (i !== 0) return vehicle(b, s, i, 0, 0.16, 0)
    // Coffee cart with striped awning, thermos and two wheels.
    b(brick, 0, 0.163, 0, 0.616, 0.202, 0.236)
    for (const side of sides) {
      c(ink, side * 0.278, 0.34, 0, 0.029, 0.337, 0.029)
      o(ink, side * 0.207, 0.077, 0.129, 0.152, 0.152, 0.049)
    }
    for (let k = -3; k <= 3; k++) b(k % 2 ? milk : 0xe44731, k * 0.099, 0.514, 0, 0.1, 0.082, 0.346)
    c(0x267369, 0.16, 0.355, 0, 0.101, 0.18, 0.101)
    c(milk, -0.112, 0.314, 0, 0.093, 0.095, 0.093)
  })
}
export function paisaBuilding(level) {
  return sculpt((add, b, s, o) => {
    const hotel = level === 5
    for (let i = 0; i < (hotel ? 1 : level); i++) {
      const x = hotel ? 0 : (i - (level - 1) / 2) * 0.224,
        w = hotel ? 0.76 : 0.203,
        h = hotel ? 0.509 : 0.238
      b(brick, x, h / 2, 0, w, h, 0.278)
      b(milk, x, h, 0, w + 0.015, 0.032, 0.31)
      for (let y = 0.094; y < h; y += 0.163) {
        b(ink, x, y, 0.142, w * 0.76, 0.09, 0.016)
        b(clay, x, y - 0.061, 0.162, w, 0.022, 0.07)
      }
      b(leaf, x, h + 0.038, 0, w * 0.7, 0.044, 0.19)
      for (let k = 0; k < (hotel ? 4 : 1); k++)
        o(k % 2 ? yellow : 0xe95371, x + (hotel ? k * 0.14 - 0.21 : 0), h + 0.08, 0, 0.083, 0.077, 0.098)
      if (hotel) {
        b(leaf, 0, h + 0.132, 0.106, 0.29, 0.161, 0.026)
        for (let j of sides) b(milk, j * 0.042, h + 0.132, 0.127, 0.02, 0.115, 0.019)
        b(milk, 0, h + 0.132, 0.127, 0.089, 0.02, 0.019)
      }
    }
  })
}
function cablePoint(u, lane) {
  const x = 5.74 * u - 2.87
  return new T.Vector3(x, 1.55 + 0.22 * u - 0.36 * Math.sin(Math.PI * u), -2.31 + lane * 0.193)
}
export function valley() {
  return sculpt((add, b, s, o, c, n) => {
    avenue(add, b, false)
    // Three stepped neighbourhoods, with narrow stairs between blocks.
    for (let side of sides) {
      for (let step = 0; step < 3; step++) {
        const x = side * (2.67 + step * 0.414),
          h = 0.21 + step * 0.288
        b([0x509455, 0x307a56, leaf][step], x, h / 2, 0, 0.437, h, 3.89)
        for (let row = 0; row < 8; row++) {
          const z = -1.67 + row * 0.48
          if ((row + step) % 5 === 0) {
            n(leaf, x, h + 0.195, z, 0.317, 0.55, 0.32)
            continue
          }
          const height = 0.218 + ((row + step * 2) % 3) * 0.087
          b(
            [brick, clay, 0xda714a, 0xf6bf76][(row + step) % 4],
            x,
            h + height / 2,
            z,
            0.336,
            height,
            0.357,
          )
          b(row % 3 ? 0xa9462c : milk, x, h + height, z, 0.371, 0.042, 0.401)
          if (row % 3 === 0) {
            b(leaf, x - 0.069, h + height + 0.043, z, 0.095, 0.066, 0.27)
            for (const m of sides)
              o(
                m === 1 ? yellow : 0xef4574,
                x - 0.069,
                h + height + 0.097,
                z + m * 0.075,
                0.07,
                0.072,
                0.077,
              )
          } else
            for (let u = -2; u <= 2; u++)
              b(clay, x + u * 0.067, h + height + 0.024, z, 0.019, 0.016, 0.388)
          b(milk, x, h + 0.066, z + 0.198, 0.279, 0.021, 0.051)
          for (let k of sides) {
            b((row + step) % 2 ? light : ink, x + 0.073 * k, h + 0.129, z + 0.182, 0.069, 0.098, 0.015)
            b(ink, x - 0.17 * side, h + 0.136, z + k * 0.081, 0.018, 0.105, 0.076)
          }
        }
      }
      for (let k = 0; k < 7; k++) {
        const x = side * (0.48 + k * 0.466),
          height = 0.51 + 0.89 * Math.abs(Math.sin(k * 0.97 + 0.42 * side))
        // Faceted green ridgeline
        add('cone', k % 2 ? 0x287454 : leaf, x, height * 0.5, -3.309, 1.13, height, 0.89)
        b(brick, x, 0.218, -2.937, 0.397, 0.382, 0.345)
        b(k % 2 ? milk : clay, x, 0.423, -2.937, 0.442, 0.052, 0.388)
        for (let j of sides) b(k % 3 ? light : ink, x + j * 0.08, 0.257, -2.752, 0.075, 0.115, 0.016)
      }
      // Cable towers
      const anchor = cablePoint(side === 1 ? 1 : 0, 0)
      b(ink, anchor.x, anchor.y / 2, anchor.z, 0.086, anchor.y, 0.09)
      b(milk, anchor.x, anchor.y, anchor.z, 0.163, 0.083, 0.619)
      const line = new T.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => cablePoint(i / 16, side)))
      add(new T.TubeGeometry(line, 32, 0.013, 5, false).toNonIndexed(), ink, 0, 0, 0, 1, 1, 1)
    }
    // Futsal pitch
    s(leaf, 0, 0.072, 0, 4.62, 0.086, 3.44)
    for (let i = -4; i <= 4; i++) b(i % 2 ? 0x26826a : 0x2d9071, i * 0.49, 0.116, 0, 0.49, 0.013, 3.22)
    for (const side of sides) {
      b(milk, 0, 0.124, side * 1.48, 4.19, 0.003, 0.027)
      b(milk, side * 2.087, 0.124, 0, 0.026, 0.003, 2.973)
      b(milk, side * 1.39, 0.124, 0, 0.025, 0.003, 1.53)
      for (const j of sides) b(milk, side * 1.74, 0.124, j * 0.761, 0.71, 0.003, 0.022)
    }
    b(milk, 0, 0.124, 0, 0.026, 0.003, 2.95)
    add(
      new T.RingGeometry(0.706, 0.737, 48).rotateX(-Math.PI / 2).toNonIndexed(),
      milk,
      0,
      0.124,
      0,
      1,
      1,
      1,
    )
    // River, ripples and elevated metro line
    b(0x187f92, 0, 0.048, 2.94, 7.52, 0.032, 0.76)
    for (let i = 0; i < 23; i++)
      b(0x78cebe, Math.sin(i * 3.7) * 3.37, 0.068, 2.97 + Math.cos(i * 7) * 0.278, 0.184, 0.009, 0.02)
    for (let i = -4; i <= 4; i++) b(0xb2b5a4, i * 0.797, 0.19, 2.43, 0.145, 0.36, 0.24)
    b(0xc9c7b7, 0, 0.358, 2.43, 7.23, 0.122, 0.411)
    for (let j of sides) b(ink, 0, 0.43, 2.43 + j * 0.09, 7.19, 0.023, 0.024)
    for (let side of sides) {
      s(leaf, side * 3.32, 0.359, 2.43, 0.647, 0.625, 0.758)
      b(milk, side * 3.32, 0.697, 2.43, 0.71, 0.069, 0.814)
      for (let j of [-1, 0, 1]) b(0x2a8662, side * 3.32, 0.735, 2.43 + j * 0.221, 0.609, 0.021, 0.16)
      b(0x73bcc2, side * 3.32, 0.42, 2.815, 0.472, 0.23, 0.029)
    }
    for (let i = -4; i <= 4; i++) {
      b(0xe6c989, i * 0.51, 0.065, 1.941, 0.49, 0.025, 0.239)
      if (i % 2 === 0) {
        c(ink, i * 0.51, 0.276, 1.966, 0.034, 0.451, 0.034)
        o(light, i * 0.51, 0.511, 1.966, 0.112, 0.128, 0.112)
      }
    }
    for (const x of [-2.85, -1.6, -0.61, 0.71, 1.89, 2.99]) {
      for (let z of [-1.905, 3.486]) {
        c(0x75452e, x, 0.228, z, 0.069, 0.369, 0.069)
        for (let j = -1; j <= 1; j++)
          o(
            j === 0 ? 0xffdc39 : yellow,
            x + j * 0.129,
            0.528 - 0.11 * Math.abs(j),
            z + j * 0.051,
            0.326,
            0.344,
            0.31,
          )
      }
    }
  })
}

export function valleyMotion(scene) {
  const cabins = sides.map(() => sculpt(cabin))
  const train = sculpt((add, b, s) => {
    for (let i = -1; i <= 1; i++) vehicle(b, s, 5, i * 0.716, 0, 0)
  })
  const steam = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: milk, transparent: true, opacity: 0.58, depthWrite: false }),
    9,
  )
  const petals = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({ color: 0xffca30 }),
    72,
  )
  steam.frustumCulled = petals.frustumCulled = false
  petals.count = steam.count = 0
  const dummy = new T.Object3D()
  scene.add(train, ...cabins, steam, petals)
  let station = -1
  let bloom = -Infinity,
    coffee = -Infinity
  return {
    active() {
      return petals.count > 0 || steam.count > 0
    },
    event(type) {
      if (type === 'flowers') bloom = performance.now()
      if (type === 'coffee') coffee = performance.now()
    },
    tick(time, animate, chime) {
      const t = animate ? time / 1000 : 1.77
      const u = 0.5 + 0.489 * Math.sin(t * 0.37)
      cabins.forEach((car, i) => {
        car.position.copy(cablePoint(i ? u : 1 - u, sides[i]))
        car.position.y -= 0.329
        car.rotation.z = animate ? 0.037 * Math.sin(t * 2 + i) : 0
      })
      const stop = Math.floor((t * 0.39 + Math.PI / 2) / Math.PI)
      if (animate && station >= 0 && stop === station + 1) chime('metro')
      station = animate ? stop : -1
      train.position.set(2.39 * Math.sin(t * 0.39), 0.586, 2.43)
      const age = (time - bloom) / 2170
      petals.count = animate && age >= 0 && age < 1 ? 72 : 0
      for (let i = 0; i < petals.count; i++) {
        const theta = i * 2.4 + age * 0.8
        const r = 1.52 + age * 2.1 + 0.5 * Math.sin(i)
        dummy.position.set(
          Math.cos(theta) * r,
          0.16 + Math.sin(age * Math.PI) * (1.45 + (i % 4) * 0.37),
          Math.sin(theta) * r,
        )
        dummy.rotation.set(i + age * 7, theta, age * 6)
        dummy.scale.set(0.093, 0.026, 0.055).multiplyScalar(Math.sin(age * Math.PI))
        dummy.updateMatrix()
        petals.setMatrixAt(i, dummy.matrix)
      }
      if (petals.count) petals.instanceMatrix.needsUpdate = true
      const elapsed = (time - coffee) / 1420
      steam.count = animate && elapsed >= 0 && elapsed < 1 ? 9 : 0
      for (let k = 0; k < steam.count; k++) {
        const v = Math.max(0, (elapsed - k * 0.046) * 1.52)
        dummy.position.set(5.09 + 0.083 * Math.sin(v * 6), 0.51 + v * 0.96, 4.74)
        dummy.scale.setScalar(0.09 * Math.sin(Math.PI * Math.min(1, v)))
        dummy.updateMatrix()
        steam.setMatrixAt(k, dummy.matrix)
      }
      if (steam.count) steam.instanceMatrix.needsUpdate = true
    },
  }
}
