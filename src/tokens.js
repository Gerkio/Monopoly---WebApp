import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const pi = Math.PI,
  tau = 2 * pi,
  sides = [-1, 1]
const black = 0x142035,
  rubber = 0x222736,
  ivory = 0xfff2d3,
  amber = 0xffad38,
  glass = 0x216485,
  red = 0xe43827
const shell = [0xd2e2f6, 0xca7140, 0xffbf43]
const vec = (...coords) => new T.Vector3(...coords)

// Each joint gets one merged mesh. Metal, enamel and rubber use per-vertex
// surface parameters so trim and details do not add material groups.
function castMaterial() {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    metalness: 1,
    side: T.DoubleSide,
  })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 finish; varying vec2 vFinish;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvFinish = finish;',
      )
    shader.fragmentShader =
      'varying vec2 vFinish;\n' +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor = vFinish.x;',
        )
        .replace(
          '#include <metalnessmap_fragment>',
          '#include <metalnessmap_fragment>\nmetalnessFactor = vFinish.y;',
        )
  }
  return material
}
export function token(id, color, finish = 0, detail = false) {
  const m = shell[finish],
    trim = finish === 2 ? 0xffe9b6 : 0xffb64a
  const paint = new T.Color(color).lerp(new T.Color(0x295077), 0.12).getHex()
  const mat = castMaterial(),
    joints = {},
    segments = detail ? 32 : 14
  let batch
  function part(name, parent, pivot, draw) {
    batch = []
    draw()
    const mesh = new T.Mesh(mergeGeometries(batch), mat)
    mesh.name = name
    mesh.position.set(...pivot)
    mesh.castShadow = mesh.receiveShadow = true
    parent?.add(mesh)
    joints[name] = mesh
    return mesh
  }
  function put(shape, tint, x = 0, y = 0, z = 0, rz = 0, ry = 0, rx = 0) {
    const g = shape.index ? shape.toNonIndexed() : shape
    g.deleteAttribute('uv')
    g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z)
    const count = g.attributes.position.count,
      colors = new Float32Array(count * 3),
      finish = new Float32Array(count * 2)
    const c = new T.Color(tint)
    const metal = tint === m || tint === trim
    for (let i = 0; i < count; i++) {
      c.toArray(colors, 3 * i)
      finish[i * 2] = metal ? 0.24 : tint === rubber ? 0.82 : 0.32
      finish[i * 2 + 1] = metal ? 0.71 : tint === glass ? 0.4 : 0.08
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    g.setAttribute('finish', new T.BufferAttribute(finish, 2))
    batch.push(g)
  }
  function egg(t, x, y, z, w, h = w, d = w, rz = 0, ry = 0, rx = 0) {
    put(
      new T.SphereGeometry(0.5, detail ? 20 : 10, detail ? 14 : 7).scale(w, h, d),
      t,
      x,
      y,
      z,
      rz,
      ry,
      rx,
    )
  }
  function box(t, x, y, z, w, h, d, r = 0.012, rz = 0) {
    put(
      r ? new RoundedBoxGeometry(w, h, d, detail ? 2 : 1, r) : new T.BoxGeometry(w, h, d),
      t,
      x,
      y,
      z,
      rz,
    )
  }
  function cyl(t, x, y, z, r, h, top = r, rz = 0, rx = 0) {
    put(new T.CylinderGeometry(top, r, h, segments), t, x, y, z, rz, 0, rx)
  }
  function lathe(t, profile, scaleZ = 1) {
    put(
      new T.LatheGeometry(
        profile.map(([r, h]) => new T.Vector2(r, h)),
        segments * 2,
      ).scale(1, 1, scaleZ),
      t,
    )
  }
  function tube(t, r, ...points) {
    const curve = new T.CatmullRomCurve3(points.map((p) => vec(...p)))
    put(new T.TubeGeometry(curve, detail ? 18 : 8, r, detail ? 9 : 5, false), t)
  }
  function ring(t, x, y, z, r, wire, rx = 0) {
    put(new T.TorusGeometry(r, wire, detail ? 10 : 5, segments), t, x, y, z, 0, 0, rx)
  }
  function relief(t, profile, depth, z = 0, bevel = 0.012) {
    const shape = new T.Shape(profile.map(([x, y]) => new T.Vector2(x, y)))
    put(
      new T.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: !!bevel,
        bevelSegments: detail ? 3 : 1,
        bevelSize: bevel,
        bevelThickness: bevel,
      }),
      t,
      0,
      0,
      z - depth / 2,
    )
  }
  function rod(t, r, a, b) {
    const v = vec(...b).sub(vec(...a)),
      mid = vec(...a).addScaledVector(v, 0.5)
    const g = new T.CylinderGeometry(r, r, v.length(), detail ? 10 : 6)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0, 1, 0), v.normalize()))
    put(g, t, ...mid.toArray())
  }
  const root = part('pedestal', null, [0, 0, 0], () => {
    lathe(black, [
      [0, 0],
      [0.427, 0],
      [0.475, 0.024],
      [0.475, 0.075],
      [0.44, 0.145],
      [0, 0.145],
    ])
    lathe(paint, [
      [0.475, 0.034],
      [0.485, 0.046],
      [0.484, 0.099],
      [0.439, 0.142],
      [0.36, 0.145],
    ])
    lathe(trim, [
      [0.48, 0.093],
      [0.486, 0.104],
      [0.474, 0.115],
      [0.448, 0.116],
    ])
    cyl(black, 0, 0.146, 0, 0.377, 0.014)
    ring(trim, 0, 0.156, 0, 0.349, 0.008, pi / 2)
    if (detail)
      for (let k = 0; k < 32; k++) {
        const a = (tau * k) / 32
        put(
          new T.BoxGeometry(k % 4 ? 0.009 : 0.021, 0.006, k % 4 ? 0.026 : 0.047),
          ivory,
          0.405 * Math.sin(a),
          0.142,
          0.405 * Math.cos(a),
          0,
          a,
        )
      }
  })
  root.userData = { id, finish }
  const body = part('body', root, [0, 0.156, 0], () => {
    switch (id) {
      case 'sombrero':
        lathe(
          m,
          [
            [0, 0.02],
            [0.4, 0.02],
            [0.47, 0.049],
            [0.475, 0.074],
            [0.451, 0.091],
            [0.27, 0.095],
            [0.255, 0.19],
            [0.253, 0.31],
            [0.289, 0.565],
            [0.303, 0.597],
            [0.295, 0.637],
            [0.26, 0.65],
            [0, 0.65],
          ],
          0.91,
        )
        lathe(
          paint,
          [
            [0.273, 0.104],
            [0.269, 0.224],
            [0.254, 0.23],
          ],
          0.91,
        )
        lathe(
          trim,
          [
            [0.273, 0.112],
            [0.274, 0.128],
          ],
          0.91,
        )
        box(trim, 0.07, 0.17, 0.238, 0.133, 0.09, 0.024)
        box(black, 0.07, 0.17, 0.252, 0.092, 0.049, 0.012)
        break
      case 'dedal':
        lathe(m, [
          [0, 0.008],
          [0.319, 0.008],
          [0.356, 0.04],
          [0.356, 0.106],
          [0.32, 0.145],
          [0.257, 0.603],
          [0.218, 0.66],
          [0.143, 0.683],
          [0, 0.69],
        ])
        cyl(paint, 0, 0.123, 0, 0.344, 0.07, 0.331)
        for (let h of [0.08, 0.16]) ring(trim, 0, h, 0, 0.353 - h * 0.122, 0.013, pi / 2)
        for (let j = 0; j < (detail ? 6 : 4); j++)
          for (let k = 0; k < (detail ? 17 : 10); k++) {
            const a = ((k + 0.5 * (j % 2)) * tau) / (detail ? 17 : 10),
              h = 0.213 + j * (detail ? 0.072 : 0.106),
              r = 0.32 - (h - 0.145) * 0.136
            put(
              new T.CircleGeometry(detail ? 0.027 : 0.033, 8),
              black,
              r * Math.sin(a),
              h,
              r * Math.cos(a),
              0,
              a,
              -0.135,
            )
          }
        break
      case 'plancha':
        relief(
          m,
          [
            [-0.42, 0.02],
            [0.49, 0.02],
            [0.39, 0.113],
            [-0.36, 0.186],
          ],
          0.4,
        )
        box(black, 0, 0.015, 0, 0.9, 0.03, 0.42)
        tube(
          black,
          0.043,
          [-0.27, 0.17, 0],
          [-0.27, 0.4, 0],
          [-0.18, 0.48, 0],
          [0.146, 0.46, 0],
          [0.27, 0.33, 0],
          [0.31, 0.13, 0],
        )
        cyl(paint, -0.02, 0.475, 0, 0.066, 0.39, 0.066, pi / 2 - 0.05)
        cyl(trim, 0.08, 0.186, 0, 0.069, 0.053)
        for (let j of sides)
          for (let x of [-0.29, -0.17, -0.05, 0.07, 0.19]) egg(black, x, 0.077, 0.213 * j, 0.042)
        break
      case 'zapato':
        box(black, -0.26, 0.056, 0, 0.29, 0.109, 0.35, 0.028)
        relief(
          rubber,
          [
            [-0.4, 0.085],
            [-0.14, 0.07],
            [0.09, 0.008],
            [0.36, 0.009],
            [0.474, 0.073],
            [0.47, 0.108],
            [-0.38, 0.15],
          ],
          0.374,
        )
        relief(
          m,
          [
            [-0.38, 0.154],
            [-0.384, 0.55],
            [-0.06, 0.535],
            [0.081, 0.31],
            [0.29, 0.243],
            [0.369, 0.099],
            [0.09, 0.079],
          ],
          0.298,
          0,
          0.044,
        )
        egg(m, 0.26, 0.162, 0, 0.48, 0.229, 0.408)
        box(paint, -0.22, 0.568, 0, 0.425, 0.094, 0.405, 0.043)
        egg(black, -0.22, 0.608, 0, 0.29, 0.044, 0.285)
        for (let k = 0; k < 4; k++)
          rod(
            trim,
            0.016,
            [0.009 + k * 0.037, 0.52 - k * 0.059, -0.115],
            [0.009 + k * 0.037, 0.52 - k * 0.059, 0.115],
          )
        break
      case 'barco':
        relief(
          m,
          [
            [-0.49, 0.2],
            [-0.35, 0.044],
            [0.27, 0.036],
            [0.516, 0.248],
            [0.125, 0.199],
          ],
          0.32,
          0,
          0.028,
        )
        box(black, 0, 0.204, 0, 0.834, 0.035, 0.355)
        cyl(trim, -0.059, 0.56, 0, 0.018, 0.85)
        for (const j of sides) {
          rod(trim, 0.01, [-0.059, 0.88, 0], [j * 0.4, 0.201, 0])
          for (let k = -2; k <= 2; k++) egg(glass, 0.124 * k, 0.139, 0.18 * j, 0.053)
        }
        break
      case 'automovil':
        box(m, 0, 0.237, 0, 1, 0.208, 0.472, 0.083)
        box(paint, 0.19, 0.339, 0, 0.526, 0.14, 0.434, 0.051)
        box(glass, -0.136, 0.397, 0, 0.42, 0.218, 0.389, 0.081)
        box(m, -0.15, 0.509, 0, 0.368, 0.05, 0.38, 0.024)
        box(black, 0.493, 0.25, 0, 0.034, 0.148, 0.295)
        for (let i = -2; i <= 2; i++) box(trim, 0.513, 0.244, i * 0.05, 0.012, 0.106, 0.013, 0)
        for (const j of sides) {
          egg(ivory, 0.47, 0.345, 0.178 * j, 0.105)
          box(red, -0.481, 0.239, 0.165 * j, 0.045, 0.069, 0.081)
          box(trim, -0.17, 0.421, 0.195 * j, 0.021, 0.139, 0.014, 0)
          box(ivory, 0.196, 0.41, 0.054 * j, 0.475, 0.008, 0.04, 0)
        }
        break
      case 'tren':
        box(black, 0, 0.18, 0, 0.969, 0.081, 0.4)
        box(paint, -0.268, 0.416, 0, 0.35, 0.447, 0.395, 0.029)
        box(black, -0.262, 0.654, 0, 0.444, 0.061, 0.465, 0.025)
        cyl(m, 0.171, 0.374, 0, 0.15, 0.54, 0.15, pi / 2)
        for (let x of [0.04, 0.31, 0.435]) cyl(trim, x, 0.374, 0, 0.159, 0.033, 0.159, pi / 2)
        cyl(paint, 0.293, 0.597, 0, 0.056, 0.201, 0.104)
        cyl(black, 0.293, 0.705, 0, 0.113, 0.052)
        cyl(trim, 0.045, 0.527, 0, 0.07, 0.12)
        egg(ivory, 0.452, 0.375, 0, 0.046, 0.168, 0.168)
        for (let j of sides) box(glass, -0.27, 0.499, 0.201 * j, 0.205, 0.177, 0.021)
        break
      case 'carretilla':
        relief(
          paint,
          [
            [-0.32, 0.43],
            [-0.2, 0.223],
            [0.239, 0.214],
            [0.348, 0.442],
          ],
          0.409,
          0,
          0.02,
        )
        box(trim, 0.014, 0.448, 0, 0.726, 0.036, 0.464)
        box(black, 0.014, 0.467, 0, 0.663, 0.01, 0.402)
        for (let j of sides) {
          rod(m, 0.026, [-0.531, 0.365, j * 0.18], [0.34, 0.135, j * 0.075])
          rod(black, 0.036, [-0.543, 0.372, j * 0.18], [-0.356, 0.324, j * 0.159])
          rod(m, 0.024, [-0.15, 0.224, j * 0.14], [-0.187, 0.025, j * 0.14])
        }
        for (let k = -1; k < 2; k++) cyl(trim, k * 0.17, 0.503, k * 0.052, 0.105, 0.09 + 0.051 * (k + 1))
        break
      case 'motocicleta':
        for (let j of sides) {
          rod(m, 0.025, [0.275, 0.56, j * 0.069], [0.327, 0.171, j * 0.068])
          rod(trim, 0.023, [-0.333, 0.166, 0.06 * j], [-0.043, 0.37, 0.06 * j])
          rod(m, 0.028, [-0.41, 0.195, 0.117 * j], [0.06, 0.157, 0.116 * j])
        }
        egg(paint, 0.061, 0.435, 0, 0.422, 0.213, 0.27, 0.18)
        box(black, -0.234, 0.411, 0, 0.285, 0.083, 0.253, 0.034)
        box(m, -0.04, 0.266, 0, 0.294, 0.181, 0.201, 0.035)
        for (let y of [0.227, 0.263, 0.3]) box(black, -0.04, y, 0, 0.25, 0.014, 0.216, 0)
        egg(ivory, 0.317, 0.492, 0, 0.153)
        rod(black, 0.023, [0.25, 0.57, -0.223], [0.25, 0.57, 0.223])
        break
      case 'aguila':
      case 'fenix':
        egg(id === 'fenix' ? 0xc74423 : m, 0, 0.404, 0, 0.343, 0.593, 0.314, -0.48)

        for (let j = -1; j <= 1; j++)
          egg(id === 'fenix' ? red : black, -0.252, 0.351, 0.076 * j, 0.491, 0.109, 0.112, 0.34)
        break
      default: {
        const rex = id === 'trex',
          bear = id === 'oso'
        egg(
          m,
          -0.07,
          0.366,
          0,
          bear ? 0.704 : 0.629,
          bear ? 0.489 : 0.363,
          bear ? 0.499 : 0.32,
          rex ? 0.52 : 0.05,
        )
        egg(m, 0.127, 0.493, 0, 0.327, 0.392, 0.318, -0.38)
        cyl(paint, 0.158, 0.554, 0, 0.181, 0.074, 0.184, -0.39)
        egg(trim, 0.293, 0.49, 0, 0.089)
      }
    }
  })
  const wheels = []
  function axle(x, r, z) {
    for (const j of z ? sides : [0]) {
      wheels.push(
        part('wheel' + wheels.length, body, [x, r, j * z], () => {
          cyl(rubber, 0, 0, 0, r, 0.099, r, 0, pi / 2)
          for (const side of sides) {
            const f = side * 0.052
            ring(m, 0, 0, f, r * 0.72, 0.012)
            for (let k = 0; k < 6; k++)
              rod(
                trim,
                0.009,
                [0, 0, f],
                [Math.cos((k * pi) / 3) * r * 0.7, Math.sin((k * pi) / 3) * r * 0.7, f],
              )
            cyl(paint, 0, 0, f, r * 0.29, 0.025, r * 0.29, 0, pi / 2)
          }
        }),
      )
    }
  }
  if (id === 'automovil' || id === 'tren') {
    const train = id === 'tren'
    for (let x of train ? [-0.31, 0, 0.31] : [-0.31, 0.31])
      axle(x, train ? 0.127 : 0.148, train ? 0.2 : 0.231)
    if (train)
      for (let j of sides)
        part('link' + j, body, [0, 0.127, j * 0.272], () => box(trim, 0, 0, 0, 0.67, 0.031, 0.023))
  }
  if (id === 'motocicleta') for (let j of sides) axle(0.33 * j, 0.17, 0)
  if (id === 'carretilla') axle(0.34, 0.136, 0)
  if (id === 'sombrero')
    part('plume', body, [-0.12, 0.16, 0.23], () => {
      egg(trim, -0.12, 0.19, 0, 0.125, 0.452, 0.049, 0.59)
      rod(ivory, 0.008, [0, 0, 0.02], [-0.215, 0.34, 0.02])
    })
  if (id === 'barco')
    part('sail', body, [-0.059, 0.2, 0], () => {
      relief(
        ivory,
        [
          [0.03, 0.06],
          [0.39, 0.075],
          [0.03, 0.624],
        ],
        0.021,
      )
      relief(
        paint,
        [
          [-0.034, 0.066],
          [-0.314, 0.082],
          [-0.034, 0.542],
        ],
        0.022,
      )
      relief(
        red,
        [
          [0, 0.68],
          [0, 0.77],
          [-0.21, 0.729],
        ],
        0.012,
      )
    })
  const bird = id === 'aguila' || id === 'fenix',
    fire = id === 'fenix'
  const bear = id === 'oso',
    cat = id === 'gato',
    dog = id === 'perro',
    rex = id === 'trex'
  if (bird) {
    for (const j of sides)
      part('claw' + j, body, [-0.022, 0.263, j * 0.074], () => {
        rod(trim, 0.026, [0, 0, 0], [0.066, -0.221, j * 0.018])
        egg(amber, 0.078, -0.222, j * 0.016, 0.127, 0.053, 0.081)
        for (let toe = -1; toe <= 1; toe++)
          tube(
            trim,
            0.013,
            [0.071, -0.221, 0.016 * j],
            [0.131, -0.221, toe * 0.041 + 0.016 * j],
            [0.152, -0.249, toe * 0.048 + 0.016 * j],
          )
      })
    for (let j of sides)
      part('wing' + j, body, [0, 0.51, j * 0.096], () => {
        egg(fire ? red : m, -0.041, 0.091, j * 0.134, 0.37, 0.136, 0.375, 0, 0, j * -0.44)
        for (let i = 0; i < 6; i++)
          egg(
            fire ? (i % 2 ? red : amber) : i < 3 ? paint : m,
            0.087 - i * 0.075,
            0.203 - i * 0.026,
            j * (0.411 - i * 0.031),
            0.106,
            0.089,
            0.46 - i * 0.03,
            0,
            -j * (0.18 + i * 0.13),
            -j * 0.42,
          )
      })
    part('head', body, [0.12, 0.65, 0], () => {
      egg(fire ? amber : ivory, 0, 0.026, 0, 0.315, 0.292, 0.293)
      egg(amber, 0.154, 0.018, 0, 0.153, 0.091, 0.108, -0.28)
      tube(trim, 0.025, [0.153, 0.034, 0], [0.211, 0.016, 0], [0.221, -0.037, 0])
      egg(black, 0.165, -0.013, 0, 0.088, 0.008, 0.091, -0.23)
      for (let j of sides) {
        egg(black, 0.091, 0.066, j * 0.108, 0.053)
        egg(ivory, 0.103, 0.078, j * 0.126, 0.014)
        if (fire) egg(red, -0.119, 0.143, 0.052 * j, 0.314, 0.074, 0.071, -0.51)
      }
    })
  }
  if (bear || cat || dog || rex) {
    if (rex)
      for (let j of sides)
        part('arm' + j, body, [0.119, 0.425, 0.138 * j], () => {
          tube(m, 0.034, [0, 0, 0], [0.052, -0.088, j * 0.041], [0.144, -0.068, 0.058 * j])
          for (let digit of sides)
            rod(ivory, 0.012, [0.13, -0.068, 0.058 * j], [0.179, -0.098, 0.058 * j + 0.022 * digit])
        })
    if (rex)
      part('crest', body, [0, 0, 0], () => {
        for (let i = 0; i < 5; i++)
          cyl(paint, -0.34 + i * 0.086, 0.424 + i * 0.069, 0, 0.056, 0.16, 0.002, 0.48)
      })
    const head = part('head', body, [0.17, 0.6, 0], () => {
      egg(m, 0, 0.04, 0, 0.41, 0.405, 0.421)
      if (rex) {
        box(m, 0.18, 0.039, 0, 0.36, 0.187, 0.31, 0.069)
        for (let j of sides)
          for (let i = 0; i < 5; i++)
            cyl(ivory, 0.126 + i * 0.049, -0.069, j * 0.119, 0.002, 0.069, 0.026)
      } else {
        egg(ivory, 0.156, -0.019, 0, dog ? 0.282 : 0.186, 0.161, 0.234)
        egg(cat ? red : black, dog ? 0.286 : 0.244, 0.014, 0, 0.067, 0.053, 0.088)
        if (dog) egg(red, 0.209, -0.096, 0, 0.062, 0.124, 0.073, 0.28)
      }
      for (let j of sides) {
        egg(black, 0.138, 0.085, j * 0.137, 0.071, 0.087, 0.062)
        egg(ivory, 0.159, 0.103, j * 0.156, 0.02)
        if (bear) {
          egg(m, -0.056, 0.191, j * 0.155, 0.156)
          egg(paint, -0.012, 0.203, j * 0.167, 0.085)
        }
        if (cat) {
          cyl(m, -0.034, 0.216, j * 0.123, 0.097, 0.209, 0.005, 0, j * 0.247)
          for (let k = -1; k <= 1; k++)
            rod(black, 0.004, [0.211, -0.037, 0.062 * j], [0.204, k * 0.061 - 0.037, 0.29 * j])
        }
        if (rex) rod(paint, 0.022, [0.061, 0.164, j * 0.147], [0.184, 0.126, j * 0.151])
        if (rex) egg(black, 0.32, 0.087, j * 0.124, 0.033)
      }
    })
    if (rex)
      part('jaw', head, [0.054, -0.1, 0], () => {
        box(m, 0.129, -0.035, 0, 0.309, 0.088, 0.255, 0.036)
        box(red, 0.15, 0.01, 0, 0.246, 0.023, 0.192)
      })
    for (let j of sides) {
      if (dog)
        part('ear' + j, head, [-0.064, 0.151, j * 0.169], () =>
          egg(paint, -0.032, -0.115, j * 0.038, 0.161, 0.315, 0.1, -0.24),
        )
      for (let k of rex ? [-1] : sides)
        part(
          'leg' + j + ':' + k,
          body,
          [rex ? -0.102 : 0.194 * k, 0.303, j * (bear ? 0.148 : 0.11)],
          () => {
            const w = bear || rex ? 0.201 : 0.12
            egg(m, 0, -0.107, 0, w, 0.321, w)
            egg(paint, 0.033, -0.249, 0, w + 0.069, 0.108, w)
          },
        )
    }
    part('tail', body, [-0.283, 0.366, 0], () => {
      if (bear) egg(m, -0.105, 0.045, 0, 0.126)
      else if (rex) cyl(m, -0.178, -0.072, 0, 0.122, 0.496, 0.014, 1.9)
      else
        tube(
          m,
          0.039,
          [0, 0, 0],
          [-0.115, 0.097, 0],
          [-0.152, 0.284, 0],
          cat ? [-0.073, 0.411, 0] : [-0.25, 0.339, 0],
        )
    })
  }
  root.dispose = () => {
    root.traverse((o) => o.geometry.dispose())
    mat.dispose()
  }
  // Phase is measured in tiles, independently of display refresh and playback speed.
  root.pose = (t, phase = 0, drive = 0, mood = 0) => {
    const sin = Math.sin,
      a = phase * pi,
      b = sin(a) * drive,
      h = b * b,
      idle = sin(t * 2.4) * (1 - drive),
      beat = sin(2 * a) * drive
    body.position.set(0, 0.156 + 0.012 * (1 + idle) + 0.116 * Math.max(0, mood), 0)
    body.rotation.set(0, 0, mood * 0.25)
    const wheelAngle = -phase / (0.7 * (wheels[0]?.position.y || 1))
    for (const wheel of wheels) wheel.rotation.z = wheelAngle
    if (joints.head) {
      joints.head.rotation.y = 0.235 * sin(t * 1.74) * (1 - drive) + b * 0.061
      joints.head.rotation.z = idle * 0.1 + beat * 0.13 + mood * 0.25
    }
    switch (id) {
      case 'automovil':
        body.rotation.x = b * 0.138
        body.rotation.z += beat * 0.053
        break
      case 'tren':
        for (let j of sides)
          joints['link' + j].position.set(
            0.071 * Math.cos(wheelAngle),
            0.127 + 0.071 * sin(wheelAngle),
            j * 0.272,
          )
        body.rotation.z += 0.024 * beat
        break
      case 'motocicleta':
        body.rotation.x = 0.36 * b + 0.09 * idle
        body.rotation.z += drive * 0.137
        body.position.y += 0.047 * drive
        break
      case 'carretilla':
        body.rotation.z -= 0.19 * drive + 0.08 * h
        body.position.y += 0.34 * (0.19 * drive + 0.08 * h)
        break
      case 'sombrero':
        joints.plume.rotation.z = idle * 0.21 + 0.32 * beat
        body.rotation.z += 0.31 * b
        body.rotation.y = tau * phase
        body.position.y += 0.17 * Math.abs(b)
        break
      case 'dedal':
        body.rotation.x = 0.09 * idle + 0.33 * b
        body.rotation.y = -tau * phase
        body.position.y += 0.113 * Math.abs(b)
        break
      case 'plancha':
        body.position.x = 0.087 * b
        body.rotation.y = 0.2 * beat + 0.087 * idle
        break
      case 'zapato':
        body.rotation.z += 0.48 * beat
        body.position.y += 0.214 * Math.abs(beat)
        break
      case 'barco':
        body.rotation.x = 0.176 * idle + 0.334 * b
        body.rotation.z += 0.115 * beat
        joints.sail.rotation.y = 0.245 * sin(3 * t) + 0.45 * drive
        break
      case 'fenix':
      case 'aguila':
        for (let j of sides) {
          joints['claw' + j].rotation.z = drive * (-0.93 + 0.18 * b)
          joints['wing' + j].rotation.x =
            -j *
            (0.24 + 0.153 * idle + (fire ? 0.84 : 0.59) * sin(a * (fire ? 2 : 1)) * drive + mood * 0.45)
        }
        body.rotation.z -= drive * (fire ? 0.24 : 0.17)
        body.position.y += 0.14 * drive
        break
      default: {
        const gait = sin(a * (bear ? 1 : dog ? 2 : rex ? 1.5 : 2.5)) * drive
        for (let j of sides) {
          for (let k of rex ? [-1] : sides)
            joints['leg' + j + ':' + k].rotation.z = j * k * gait * (bear ? 0.36 : 0.71)
          if (rex) joints['arm' + j].rotation.z = j * gait * 0.44 + mood * 0.49
          if (dog) joints['ear' + j].rotation.z = -0.15 - 0.7 * h
        }
        if (rex) joints.jaw.rotation.z = -0.19 - 0.17 * idle - 0.31 * h - 0.32 * Math.abs(mood)
        joints.tail.rotation.y = sin(t * (dog ? 9 : 3.1)) * (dog ? 0.75 : 0.37) + 0.44 * b
        body.rotation.x = gait * (bear ? 0.18 : 0.072)
        body.position.y += Math.abs(gait) * 0.062
      }
    }
  }
  return root
}
