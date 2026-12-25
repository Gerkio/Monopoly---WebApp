import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const pi = Math.PI,
  tau = 2 * pi,
  sides = [-1, 1]
const black = 0x142035,
  ivory = 0xfff2d3
const shell = [0xdce3ec, 0xc88456, 0xf2c65a]
const shellBright = [0xf0f4f9, 0xdfa274, 0xffe084]
const shellDark = [0x586373, 0x6b4328, 0x7a5c1d]
const shellDeep = [0x212832, 0x2b1a0e, 0x33250b]
const vec = (...coords) => new T.Vector3(...coords)

// Each joint gets one merged mesh. Brushed die-cast metal, darker patina
// recesses, specular highlights, and pedestal enamel share a single material
// using per-vertex roughness/metalness attributes.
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
  const fIdx = finish >= 0 && finish <= 2 ? finish : 0
  const m = shell[fIdx],
    mBright = shellBright[fIdx],
    mDark = shellDark[fIdx],
    mDeep = shellDeep[fIdx],
    trim = fIdx === 2 ? 0xffeab8 : 0xffb64a
  const paint = new T.Color(color).lerp(new T.Color(0x295077), 0.12).getHex()
  const mat = castMaterial(),
    joints = {},
    segments = detail ? 28 : 14
  let batch

  function part(name, parent, pivot, draw) {
    batch = []
    draw()
    const merged = mergeGeometries(batch)
    batch.forEach((g) => g.dispose())
    const mesh = new T.Mesh(merged, mat)
    mesh.name = name
    mesh.position.set(...pivot)
    mesh.castShadow = mesh.receiveShadow = true
    parent?.add(mesh)
    joints[name] = mesh
    return mesh
  }

  function finishParams(tint) {
    if (tint === mBright) return [0.18, 0.9]
    if (tint === m) return [0.25, 0.85]
    if (tint === mDark) return [0.44, 0.72]
    if (tint === mDeep) return [0.58, 0.45]
    if (tint === trim) return [0.2, 0.88]
    if (tint === ivory) return [0.4, 0.05]
    if (tint === black) return [0.34, 0.18]
    return [0.28, 0.12] // pedestal player enamel
  }

  function put(shape, tint, x = 0, y = 0, z = 0, rz = 0, ry = 0, rx = 0) {
    const g = shape.index ? shape.toNonIndexed() : shape
    if (g !== shape) shape.dispose()
    g.deleteAttribute('uv')
    if (rx) g.rotateX(rx)
    if (rz) g.rotateZ(rz)
    if (ry) g.rotateY(ry)
    if (x || y || z) g.translate(x, y, z)
    if (!g.attributes.normal) g.computeVertexNormals()
    const count = g.attributes.position.count,
      colors = new Float32Array(count * 3),
      fin = new Float32Array(count * 2)
    const c = new T.Color(tint)
    const [rough, metal] = finishParams(tint)
    for (let i = 0; i < count; i++) {
      c.toArray(colors, 3 * i)
      fin[i * 2] = rough
      fin[i * 2 + 1] = metal
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    g.setAttribute('finish', new T.BufferAttribute(fin, 2))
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
  function box(t, x, y, z, w, h, d, r = 0.012, rz = 0, ry = 0, rx = 0) {
    put(
      r ? new RoundedBoxGeometry(w, h, d, detail ? 2 : 1, r) : new T.BoxGeometry(w, h, d),
      t,
      x,
      y,
      z,
      rz,
      ry,
      rx,
    )
  }
  function cyl(t, x, y, z, r, h, top = r, rz = 0, rx = 0, ry = 0, seg = segments) {
    put(new T.CylinderGeometry(top, r, h, seg), t, x, y, z, rz, ry, rx)
  }
  function lathe(t, profile, scaleZ = 1, seg = segments * 2) {
    const g = new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(Math.max(0.0001, r), h)),
      seg,
    )
    if (scaleZ !== 1) g.scale(1, 1, scaleZ)
    put(g, t)
  }
  function tube(t, r, ...points) {
    const curve = new T.CatmullRomCurve3(points.map((p) => vec(...p)))
    put(new T.TubeGeometry(curve, detail ? 20 : 10, r, detail ? 10 : 6, false), t)
  }
  function ring(t, x, y, z, r, wire, rx = 0, rz = 0, ry = 0, seg = segments) {
    put(new T.TorusGeometry(r, wire, detail ? 10 : 5, seg), t, x, y, z, rz, ry, rx)
  }
  function relief(t, profile, depth, z = 0, bevel = 0.012, x = 0, y = 0, rz = 0, ry = 0) {
    const shape = new T.Shape(profile.map(([px, py]) => new T.Vector2(px, py)))
    put(
      new T.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: !!bevel,
        bevelSegments: detail ? 3 : 1,
        bevelSize: bevel,
        bevelThickness: bevel,
      }),
      t,
      x,
      y,
      z - depth / 2,
      rz,
      ry,
    )
  }
  function rod(t, r, a, b, topR = r) {
    const va = vec(...a),
      vb = vec(...b),
      v = vb.clone().sub(va),
      len = v.length()
    if (len < 1e-5) return
    const mid = va.addScaledVector(v, 0.5)
    const g = new T.CylinderGeometry(topR, r, len, detail ? 12 : 6)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0, 1, 0), v.divideScalar(len)))
    put(g, t, mid.x, mid.y, mid.z)
  }
  // Smooth continuous lofted mesh from elliptical cross-sections (indexed first
  // so vertex normals interpolate smoothly like real poured die-cast metal).
  // axis = 'x': each section is [x, y, z, ry, rz]
  // axis = 'y': each section is [x, y, z, rx, rz]
  function loft(tint, sections, axis = 'x', radialSegs = detail ? 28 : 14, closed = true) {
    const pos = []
    const idx = []
    const nSec = sections.length
    for (let i = 0; i < nSec; i++) {
      const [cx, cy, cz, r1, r2] = sections[i]
      for (let k = 0; k < radialSegs; k++) {
        const ang = (k / radialSegs) * tau
        const ca = Math.cos(ang),
          sa = Math.sin(ang)
        if (axis === 'x') pos.push(cx, cy + sa * r1, cz + ca * r2)
        else pos.push(cx + ca * r1, cy, cz + sa * r2)
      }
    }
    for (let i = 0; i < nSec - 1; i++) {
      const base0 = i * radialSegs
      const base1 = (i + 1) * radialSegs
      for (let k = 0; k < radialSegs; k++) {
        const kn = (k + 1) % radialSegs
        const a = base0 + k,
          b = base0 + kn,
          c = base1 + kn,
          d = base1 + k
        if (axis === 'x') idx.push(a, b, c, a, c, d)
        else idx.push(a, c, b, a, d, c)
      }
    }
    if (closed) {
      const c0Idx = pos.length / 3
      pos.push(sections[0][0], sections[0][1], sections[0][2])
      for (let k = 0; k < radialSegs; k++) {
        const kn = (k + 1) % radialSegs
        if (axis === 'x') idx.push(c0Idx, kn, k)
        else idx.push(c0Idx, k, kn)
      }
      const cnIdx = pos.length / 3
      const sn = sections[nSec - 1]
      const baseN = (nSec - 1) * radialSegs
      pos.push(sn[0], sn[1], sn[2])
      for (let k = 0; k < radialSegs; k++) {
        const kn = (k + 1) % radialSegs
        if (axis === 'x') idx.push(cnIdx, baseN + k, baseN + kn)
        else idx.push(cnIdx, baseN + kn, baseN + k)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    put(g, tint)
  }

  // Tapered curved spline tube with smooth interpolated normals
  function taperTube(tint, pts, radii, radialSegs = detail ? 14 : 8, tubularSegs = detail ? 26 : 12) {
    const curve = new T.CatmullRomCurve3(pts.map((p) => vec(...p)))
    const frames = curve.computeFrenetFrames(tubularSegs, false)
    const pos = []
    const idx = []
    for (let i = 0; i <= tubularSegs; i++) {
      const u = i / tubularSegs
      const pt = curve.getPointAt(u)
      const rf = u * (radii.length - 1)
      const ri = Math.min(radii.length - 2, Math.floor(rf))
      const r = T.MathUtils.lerp(radii[ri], radii[ri + 1], rf - ri)
      const N = frames.normals[i],
        B = frames.binormals[i]
      for (let k = 0; k < radialSegs; k++) {
        const a = (k / radialSegs) * tau
        const ca = Math.cos(a),
          sa = Math.sin(a)
        pos.push(
          pt.x + r * (ca * N.x + sa * B.x),
          pt.y + r * (ca * N.y + sa * B.y),
          pt.z + r * (ca * N.z + sa * B.z),
        )
      }
    }
    for (let i = 0; i < tubularSegs; i++) {
      const base0 = i * radialSegs
      const base1 = (i + 1) * radialSegs
      for (let k = 0; k < radialSegs; k++) {
        const kn = (k + 1) % radialSegs
        idx.push(base0 + k, base0 + kn, base1 + kn, base0 + k, base1 + kn, base1 + k)
      }
    }
    const c0Idx = pos.length / 3
    pos.push(...pts[0])
    for (let k = 0; k < radialSegs; k++) {
      const kn = (k + 1) % radialSegs
      idx.push(c0Idx, kn, k)
    }
    const cnIdx = pos.length / 3
    const baseN = tubularSegs * radialSegs
    pos.push(...pts[pts.length - 1])
    for (let k = 0; k < radialSegs; k++) {
      const kn = (k + 1) % radialSegs
      idx.push(cnIdx, baseN + k, baseN + kn)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    put(g, tint)
  }

  // ---- Pedestal (preserves player color & metallic trim ring) ----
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

  // ---- Main sculpted die-cast body ----
  const body = part('body', root, [0, 0.156, 0], () => {
    switch (id) {
      case 'sombrero':
        // Classic Monopoly oval-section pewter Top Hat (curved upturned brim,
        // flared smooth crown, subtle dark recessed hatband)
        lathe(
          m,
          [
            [0.01, 0.025],
            [0.34, 0.015],
            [0.445, 0.022],
            [0.495, 0.055],
            [0.505, 0.075],
            [0.48, 0.092],
            [0.43, 0.072],
            [0.30, 0.068],
            [0.275, 0.09],
            [0.272, 0.165],
            [0.282, 0.36],
            [0.299, 0.56],
            [0.306, 0.595],
            [0.288, 0.618],
            [0.258, 0.625],
            [0.01, 0.612],
          ],
          0.8,
        )
        // Recessed hatband groove
        lathe(
          mDark,
          [
            [0.274, 0.088],
            [0.283, 0.095],
            [0.283, 0.16],
            [0.273, 0.168],
          ],
          0.8,
        )
        // Bright subtle ribbon bead at top/bottom edges of band
        lathe(
          mBright,
          [
            [0.281, 0.088],
            [0.288, 0.094],
            [0.281, 0.102],
          ],
          0.8,
        )
        lathe(
          mBright,
          [
            [0.280, 0.158],
            [0.287, 0.165],
            [0.280, 0.172],
          ],
          0.8,
        )
        break

      case 'dedal':
        // Classic pure pewter tapered thimble with lower fluted vertical ribs
        // and dense staggered recessed dimples over body + dome
        lathe(m, [
          [0.01, 0.01],
          [0.345, 0.01],
          [0.368, 0.032],
          [0.368, 0.085],
          [0.34, 0.108],
          [0.322, 0.24],
          [0.296, 0.45],
          [0.268, 0.59],
          [0.228, 0.65],
          [0.16, 0.688],
          [0.08, 0.706],
          [0.01, 0.71],
        ])
        // Rolled lower rim highlight
        ring(mBright, 0, 0.042, 0, 0.364, 0.022, pi / 2)
        ring(mDark, 0, 0.094, 0, 0.348, 0.012, pi / 2)
        // Vertical fluted ribbing around lower skirt
        {
          const ribCount = detail ? 34 : 20
          for (let k = 0; k < ribCount; k++) {
            const a = (k / ribCount) * tau
            box(mDark, 0.335 * Math.sin(a), 0.168, 0.335 * Math.cos(a), 0.014, 0.125, 0.016, 0.004, 0, a)
          }
        }
        // Staggered recessed dimples across tapered wall
        {
          const rows = detail ? 7 : 5
          const cols = detail ? 22 : 13
          for (let j = 0; j < rows; j++) {
            const h = 0.255 + j * (detail ? 0.056 : 0.078)
            const r = 0.322 - (h - 0.24) * 0.155
            for (let k = 0; k < cols; k++) {
              const a = ((k + 0.5 * (j % 2)) * tau) / cols
              put(
                new T.CircleGeometry(detail ? 0.02 : 0.026, detail ? 10 : 7),
                mDeep,
                (r + 0.004) * Math.sin(a),
                h,
                (r + 0.004) * Math.cos(a),
                0,
                a,
                -0.155,
              )
            }
          }
          // Crown dome dimples
          for (let j = 0; j < 2; j++) {
            const ringR = j === 0 ? 0.185 : 0.09
            const nDots = j === 0 ? (detail ? 12 : 8) : detail ? 6 : 5
            const h = j === 0 ? 0.668 : 0.701
            const tilt = j === 0 ? -0.95 : -1.32
            for (let k = 0; k < nDots; k++) {
              const a = ((k + 0.5 * j) * tau) / nDots
              put(
                new T.CircleGeometry(0.019, 8),
                mDeep,
                ringR * Math.sin(a),
                h,
                ringR * Math.cos(a),
                0,
                a,
                tilt,
              )
            }
          }
        }
        break

      case 'plancha':
        // Classic cast-iron flatiron: pointed teardrop soleplate with beveled
        // gleaming edge, matte darker top, clean splayed U-handle + thick grip
        relief(
          mBright,
          [
            [-0.4, -0.25],
            [-0.08, -0.255],
            [0.24, -0.19],
            [0.48, 0.0],
            [0.24, 0.19],
            [-0.08, 0.255],
            [-0.4, 0.25],
          ],
          0.072,
          0.048,
          0.014,
          0,
          0,
          0,
          0,
        )
        // Rotate soleplate flat into XZ plane (we build flat via Extrude rotated X)
        {
          const flatShape = new T.Shape([
            new T.Vector2(-0.4, -0.245),
            new T.Vector2(-0.06, -0.248),
            new T.Vector2(0.24, -0.175),
            new T.Vector2(0.49, 0.0),
            new T.Vector2(0.24, 0.175),
            new T.Vector2(-0.06, 0.248),
            new T.Vector2(-0.4, 0.245),
          ])
          // Clear previous vertical relief and place proper horizontal soleplate
          batch.pop().dispose()
          const rimGeo = new T.ExtrudeGeometry(flatShape, {
            depth: 0.068,
            bevelEnabled: true,
            bevelSegments: detail ? 3 : 1,
            bevelSize: 0.014,
            bevelThickness: 0.014,
          })
          rimGeo.rotateX(-pi / 2)
          put(rimGeo, m, 0, 0.014, 0)

          // Darker brushed matte top surface inset
          const topGeo = new T.ExtrudeGeometry(flatShape, {
            depth: 0.016,
            bevelEnabled: false,
          })
          topGeo.scale(0.93, 0.93, 1)
          topGeo.rotateX(-pi / 2)
          put(topGeo, mDark, -0.005, 0.082, 0)
        }
        // Splayed tubular handle posts rising front & back
        rod(m, 0.036, [-0.26, 0.08, 0], [-0.33, 0.45, 0], 0.034)
        rod(m, 0.036, [0.27, 0.08, 0], [0.22, 0.45, 0], 0.034)
        // Curved shoulders connecting posts to grip
        egg(m, -0.32, 0.455, 0, 0.072, 0.072, 0.072)
        egg(m, 0.21, 0.455, 0, 0.072, 0.072, 0.072)
        // Post collars on top of iron
        cyl(mBright, -0.26, 0.098, 0, 0.056, 0.02, 0.044)
        cyl(mBright, 0.27, 0.098, 0, 0.056, 0.02, 0.044)
        // Thick smooth cylindrical grip bar
        cyl(mBright, -0.055, 0.46, 0, 0.068, 0.46, 0.068, pi / 2)
        break

      case 'zapato':
        // Classic lace-up ankle boot with lugged sole, hollow collar,
        // split eyestay flaps with 4 eyelets per side, and tall heel pull-loop
        box(mDark, -0.25, 0.058, 0, 0.28, 0.11, 0.34, 0.022)
        // Lugged sole with tread notches
        loft(
          mDark,
          [
            [-0.41, 0.082, 0, 0.048, 0.17],
            [-0.18, 0.088, 0, 0.048, 0.155],
            [0.08, 0.042, 0, 0.042, 0.175],
            [0.32, 0.048, 0, 0.042, 0.175],
            [0.47, 0.092, 0, 0.036, 0.11],
          ],
          'x',
        )
        for (let tx = -0.35; tx <= 0.36; tx += 0.09)
          box(mDeep, tx, 0.009, 0, 0.036, 0.018, tx < -0.1 ? 0.32 : 0.31, 0.004)
        // Sculpted boot vamp & rounded toe box
        loft(
          m,
          [
            [-0.37, 0.27, 0, 0.16, 0.16],
            [-0.22, 0.31, 0, 0.21, 0.17],
            [-0.04, 0.26, 0, 0.17, 0.175],
            [0.14, 0.175, 0, 0.115, 0.18],
            [0.34, 0.145, 0, 0.092, 0.162],
            [0.46, 0.128, 0, 0.055, 0.112],
          ],
          'x',
        )
        // Ankle shaft walls wrapping around hollow collar
        cyl(m, -0.21, 0.42, 0, 0.165, 0.28, 0.172, 0, 0, 0)
        cyl(mDeep, -0.21, 0.555, 0, 0.135, 0.03, 0.135)
        // Rolled collar rim
        ring(mBright, -0.21, 0.555, 0, 0.155, 0.024, pi / 2)
        // Split front eyestay flaps with 4 eyelets per side
        for (const j of sides) {
          box(m, -0.045, 0.39, j * 0.095, 0.13, 0.29, 0.055, 0.018, -0.26)
          for (let k = 0; k < 4; k++) {
            const ex = -0.058 + k * 0.027,
              ey = 0.495 - k * 0.068
            ring(mBright, ex, ey, j * 0.124, 0.019, 0.007, 0, 0, 0, 12)
            egg(mDeep, ex, ey, j * 0.122, 0.026, 0.026, 0.014)
          }
        }
        // Signature tall curved heel pull-loop
        taperTube(
          m,
          [
            [-0.365, 0.52, -0.035],
            [-0.41, 0.68, -0.03],
            [-0.455, 0.85, 0],
            [-0.41, 0.68, 0.03],
            [-0.365, 0.52, 0.035],
          ],
          [0.028, 0.03, 0.034, 0.03, 0.028],
        )
        break

      case 'barco':
        // Iconic Monopoly Battleship (replaces sailboat)
        // Sharp flared wedge-prow warship hull
        loft(
          m,
          [
            [-0.51, 0.17, 0, 0.095, 0.032],
            [-0.38, 0.155, 0, 0.115, 0.145],
            [-0.14, 0.14, 0, 0.125, 0.18],
            [0.14, 0.14, 0, 0.125, 0.178],
            [0.37, 0.16, 0, 0.122, 0.118],
            [0.54, 0.195, 0, 0.12, 0.02],
          ],
          'x',
        )
        // Flat armored deck cap
        relief(
          mDark,
          [
            [-0.49, -0.03],
            [-0.34, -0.145],
            [0.15, -0.17],
            [0.42, -0.085],
            [0.535, 0],
            [0.42, 0.085],
            [0.15, 0.17],
            [-0.34, 0.145],
            [-0.49, 0.03],
          ],
          0.022,
          0,
          0.008,
        )
        // Rotate deck into XZ plane
        {
          const deckShape = new T.Shape([
            new T.Vector2(-0.49, -0.03),
            new T.Vector2(-0.34, -0.145),
            new T.Vector2(0.15, -0.17),
            new T.Vector2(0.42, -0.085),
            new T.Vector2(0.535, 0),
            new T.Vector2(0.42, 0.085),
            new T.Vector2(0.15, 0.17),
            new T.Vector2(-0.34, 0.145),
            new T.Vector2(-0.49, 0.03),
          ])
          batch.pop().dispose()
          const dg = new T.ExtrudeGeometry(deckShape, {
            depth: 0.028,
            bevelEnabled: true,
            bevelSize: 0.008,
            bevelThickness: 0.008,
          })
          dg.rotateX(-pi / 2)
          put(dg, mBright, 0, 0.242, 0)
        }
        // Bow prow anchor block
        box(m, 0.49, 0.29, 0, 0.095, 0.068, 0.085, 0.012)
        // Hull rivets along both flanks
        for (const j of sides) {
          for (let k = -4; k <= 4; k++) {
            const rx = k * 0.095
            const wFactor = 1 - Math.pow(rx / 0.56, 2) * 0.72
            egg(mBright, rx, 0.165, j * 0.18 * wFactor, 0.038, 0.038, 0.022)
          }
        }
        // Multi-tiered armored bridge / superstructure
        box(m, -0.06, 0.34, 0, 0.34, 0.14, 0.21, 0.018)
        box(mDark, -0.06, 0.33, 0, 0.24, 0.08, 0.222, 0.006) // recessed side casemate
        box(m, 0.06, 0.45, 0, 0.15, 0.13, 0.14, 0.015)
        box(mBright, 0.06, 0.54, 0, 0.11, 0.06, 0.13, 0.012)
        // Tall stepped mast with crow's-nest disc
        cyl(mBright, 0.05, 0.72, 0, 0.024, 0.34, 0.014)
        cyl(m, 0.05, 0.69, 0, 0.072, 0.028, 0.072)
        // Twin capped smokestacks
        for (const sx of [-0.075, -0.175]) {
          cyl(m, sx, 0.495, 0, 0.044, 0.18, 0.042, 0.09)
          cyl(mDeep, sx - 0.008, 0.585, 0, 0.048, 0.018, 0.048, 0.09)
        }
        // Aft rangefinder mast & stern turret
        cyl(mBright, -0.26, 0.46, 0, 0.018, 0.22, 0.012)
        egg(m, -0.26, 0.56, 0, 0.065)
        cyl(m, -0.34, 0.305, 0, 0.075, 0.065, 0.065)
        rod(mBright, 0.016, [-0.36, 0.315, -0.025], [-0.47, 0.325, -0.025])
        rod(mBright, 0.016, [-0.36, 0.315, 0.025], [-0.47, 0.325, 0.025])
        break

      case 'automovil':
        // Classic 1930s Grand Prix open-cockpit racer
        loft(
          m,
          [
            [-0.49, 0.24, 0, 0.085, 0.115],
            [-0.36, 0.27, 0, 0.145, 0.185],
            [-0.14, 0.28, 0, 0.155, 0.205],
            [0.08, 0.26, 0, 0.135, 0.195],
            [0.31, 0.23, 0, 0.125, 0.165],
            [0.48, 0.20, 0, 0.098, 0.125],
          ],
          'x',
        )
        // Lower side chassis rails
        for (const j of sides) box(mDark, -0.02, 0.16, j * 0.19, 0.62, 0.045, 0.065, 0.012)
        // Vertical front radiator grille with dark slats
        box(mBright, 0.48, 0.205, 0, 0.048, 0.185, 0.205, 0.032)
        for (let k = -3; k <= 3; k++)
          box(mDeep, 0.506, 0.205, k * 0.026, 0.012, 0.13, 0.011, 0)
        // Ribbed hood louvers along both flanks (flush)
        for (const j of sides) {
          for (let lx = 0.08; lx <= 0.36; lx += 0.045)
            box(mDark, lx, 0.275, j * 0.168, 0.012, 0.078, 0.012, 0.003)
          // 3 signature curved side exhaust pipes per flank
          for (let ex = 0; ex < 3; ex++) {
            const px = 0.18 - ex * 0.055
            cyl(mBright, px, 0.195, j * 0.215, 0.022, 0.08, 0.019, 0.18)
          }
          // Longitudinal running exhaust pipe
          cyl(mBright, -0.05, 0.162, j * 0.218, 0.021, 0.42, 0.021, pi / 2)
        }
        // Raised cowl / windscreen lip
        egg(mBright, -0.02, 0.37, 0, 0.19, 0.15, 0.34, 0.18)
        // Dark recessed open cockpit cavity
        egg(mDeep, -0.18, 0.335, 0, 0.28, 0.145, 0.26)
        // Rounded headrest boat-tail fairing behind cockpit
        egg(m, -0.35, 0.345, 0, 0.26, 0.22, 0.33)
        break

      case 'tren':
        // Classic American Steam Locomotive with cowcatcher, domes, cab & rods
        // Dark chassis frame
        box(mDark, -0.01, 0.185, 0, 0.92, 0.078, 0.34, 0.012)
        // Running boards along both sides
        for (const j of sides) box(mBright, 0.1, 0.275, j * 0.195, 0.56, 0.026, 0.055, 0.006)
        // Slanted 5-bar front cowcatcher plow
        box(mDark, 0.46, 0.12, 0, 0.09, 0.14, 0.32, 0.01, -0.42)
        for (let k = -2; k <= 2; k++)
          rod(mBright, 0.016, [0.42, 0.215, k * 0.062], [0.54, 0.048, k * 0.055])
        // Cylindrical boiler
        cyl(m, 0.14, 0.385, 0, 0.148, 0.56, 0.148, pi / 2)
        // Raised bright boiler bands
        for (const bx of [-0.02, 0.12, 0.26, 0.39])
          cyl(mBright, bx, 0.385, 0, 0.156, 0.026, 0.156, pi / 2)
        // Smokebox front door + boss + headlamp
        cyl(mDark, 0.422, 0.385, 0, 0.142, 0.026, 0.132, pi / 2)
        cyl(mBright, 0.44, 0.385, 0, 0.056, 0.028, 0.048, pi / 2)
        cyl(mBright, 0.40, 0.535, 0, 0.052, 0.068, 0.048, pi / 2)
        egg(ivory, 0.436, 0.535, 0, 0.062, 0.068, 0.068)
        // Flared funnel smokestack
        cyl(m, 0.325, 0.59, 0, 0.052, 0.14, 0.092)
        cyl(mDeep, 0.325, 0.662, 0, 0.096, 0.026, 0.092)
        // Two rounded steam/sand domes
        egg(mBright, 0.175, 0.53, 0, 0.112, 0.14, 0.112)
        egg(mBright, 0.035, 0.522, 0, 0.105, 0.125, 0.105)
        // Boiler side handrails
        for (const j of sides)
          rod(mBright, 0.011, [-0.11, 0.445, j * 0.158], [0.39, 0.445, j * 0.158])
        // Rear engineer cab with overhanging curved roof & dual recessed windows
        box(m, -0.275, 0.42, 0, 0.32, 0.39, 0.37, 0.018)
        egg(mBright, -0.275, 0.625, 0, 0.4, 0.095, 0.44)
        for (const j of sides) {
          for (const wx of [-0.34, -0.205])
            box(mDeep, wx, 0.465, j * 0.188, 0.092, 0.14, 0.018, 0.008)
        }
        // Small front steam cylinder chests
        for (const j of sides) box(m, 0.31, 0.19, j * 0.18, 0.14, 0.1, 0.08, 0.016)
        break

      case 'carretilla':
        // Authentic empty metallic wheelbarrow with rolled rim & dark interior
        // Hollow trapezoidal hopper tray (built from 4 angled walls + floor)
        box(mDark, 0.04, 0.25, 0, 0.42, 0.032, 0.34, 0.008) // tray floor
        box(m, 0.285, 0.345, 0, 0.034, 0.24, 0.43, 0.01, -0.45) // front sloped wall
        box(m, -0.195, 0.345, 0, 0.034, 0.24, 0.43, 0.01, 0.36) // back sloped wall
        for (const j of sides)
          box(m, 0.045, 0.345, j * 0.205, 0.56, 0.22, 0.03, 0.01, 0, 0, -j * 0.28)
        // Rolled top rim tubes around tray perimeter
        rod(mBright, 0.024, [-0.245, 0.445, -0.245], [0.34, 0.445, -0.245])
        rod(mBright, 0.024, [-0.245, 0.445, 0.245], [0.34, 0.445, 0.245])
        rod(mBright, 0.024, [-0.245, 0.445, -0.245], [-0.245, 0.445, 0.245])
        rod(mBright, 0.024, [0.34, 0.445, -0.245], [0.34, 0.445, 0.245])
        // Curved U-shaped front wheel guard loop + side struts
        taperTube(
          mBright,
          [
            [0.34, 0.14, -0.095],
            [0.49, 0.14, -0.075],
            [0.52, 0.14, 0],
            [0.49, 0.14, 0.075],
            [0.34, 0.14, 0.095],
          ],
          [0.02, 0.02, 0.022, 0.02, 0.02],
        )
        for (const j of sides) {
          // Fork struts holding front axle to tray underside (clean hollow interior)
          rod(m, 0.02, [0.34, 0.136, j * 0.07], [0.24, 0.255, j * 0.16])
          // Long tubular rear handles + ribbed grips
          rod(m, 0.024, [-0.55, 0.405, j * 0.19], [0.34, 0.136, j * 0.075])
          rod(mDark, 0.031, [-0.56, 0.408, j * 0.192], [-0.41, 0.365, j * 0.17])
          // Bent U-shaped rear support legs
          taperTube(
            m,
            [
              [-0.22, 0.25, j * 0.15],
              [-0.17, 0.024, j * 0.16],
              [-0.08, 0.024, j * 0.16],
              [0.02, 0.23, j * 0.13],
            ],
            [0.02, 0.02, 0.02, 0.02],
          )
        }
        // Cross brace between rear legs
        rod(mDark, 0.016, [-0.125, 0.045, -0.16], [-0.125, 0.045, 0.16])
        break

      case 'motocicleta':
        // Classic cruiser motorcycle with raked forks, V-twin engine,
        // teardrop tank, swept handlebars, dual exhausts, low saddle & fenders
        for (const j of sides) {
          // Dual telescopic front forks
          rod(mBright, 0.026, [0.21, 0.56, j * 0.068], [0.345, 0.17, j * 0.068])
          // Rear swingarm
          rod(m, 0.024, [-0.34, 0.17, j * 0.068], [-0.04, 0.19, j * 0.078])
          // Upswept twin exhaust pipes
          taperTube(
            mBright,
            [
              [0.08, 0.28, j * 0.1],
              [0.0, 0.16, j * 0.125],
              [-0.26, 0.165, j * 0.128],
              [-0.43, 0.23, j * 0.125],
            ],
            [0.026, 0.028, 0.032, 0.036],
          )
          // Footpeg
          rod(mDark, 0.016, [0.07, 0.16, j * 0.08], [0.07, 0.155, j * 0.18])
        }
        // Front curved fender
        taperTube(
          m,
          [
            [0.24, 0.31, 0],
            [0.34, 0.365, 0],
            [0.44, 0.33, 0],
          ],
          [0.045, 0.056, 0.042],
        )
        // Rear curved fender + license plate tab
        taperTube(
          m,
          [
            [-0.20, 0.31, 0],
            [-0.34, 0.365, 0],
            [-0.47, 0.305, 0],
          ],
          [0.066, 0.074, 0.064],
        )
        box(mDark, -0.49, 0.335, 0, 0.016, 0.072, 0.095, 0.004, 0.32)
        // Lofted teardrop fuel tank
        loft(
          m,
          [
            [-0.08, 0.40, 0, 0.062, 0.075],
            [0.06, 0.455, 0, 0.095, 0.135],
            [0.19, 0.47, 0, 0.088, 0.11],
            [0.24, 0.46, 0, 0.048, 0.052],
          ],
          'x',
        )
        // Low contoured saddle seat
        egg(mDark, -0.175, 0.382, 0, 0.25, 0.095, 0.185, 0.14)
        // V-twin engine block + finned cylinders + round air cleaner
        box(mDark, 0.01, 0.255, 0, 0.24, 0.17, 0.16, 0.025)
        for (const ang of [-0.42, 0.42]) {
          cyl(m, 0.01 + Math.sin(ang) * 0.08, 0.34, 0, 0.058, 0.14, 0.062, -ang)
          cyl(mBright, 0.01 + Math.sin(ang) * 0.105, 0.39, 0, 0.064, 0.02, 0.064, -ang)
        }
        cyl(mBright, 0.01, 0.315, 0.11, 0.068, 0.045, 0.068, 0, pi / 2)
        // Round headlight + swept cruiser handlebars
        cyl(mBright, 0.305, 0.485, 0, 0.068, 0.068, 0.068, pi / 2)
        egg(ivory, 0.34, 0.485, 0, 0.028, 0.105, 0.105)
        taperTube(
          mBright,
          [
            [0.14, 0.62, -0.23],
            [0.22, 0.59, -0.09],
            [0.22, 0.56, 0],
            [0.22, 0.59, 0.09],
            [0.14, 0.62, 0.23],
          ],
          [0.018, 0.018, 0.02, 0.018, 0.018],
        )
        break

      case 'aguila':
        // Perched metallic bald eagle with broad chest, scalloped neck ruff,
        // muscular thighs and compact fanned tail
        loft(
          m,
          [
            [-0.08, 0.26, 0, 0.16, 0.145],
            [-0.02, 0.38, 0, 0.21, 0.195],
            [0.05, 0.52, 0, 0.195, 0.18],
            [0.10, 0.64, 0, 0.14, 0.14],
          ],
          'y',
        )
        // Scalloped neck feather ruff
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * tau
          egg(
            mBright,
            0.075 + 0.12 * Math.cos(a),
            0.575,
            0.115 * Math.sin(a),
            0.095,
            0.115,
            0.095,
            0.25 * Math.cos(a),
            0,
            -0.25 * Math.sin(a),
          )
        }
        // Feathered upper thighs
        for (const j of sides)
          egg(m, -0.02, 0.28, j * 0.092, 0.17, 0.19, 0.13, -0.15)
        // Fanned compact tail feathers
        for (let j = -2; j <= 2; j++)
          egg(mDark, -0.25, 0.23, j * 0.048, 0.32, 0.055, 0.085, 0.42, -j * 0.18)
        break

      case 'fenix':
        // Regal armored metallic Phoenix with sleek lofted torso & overlapping scalloped chest plates
        loft(
          m,
          [
            [-0.06, 0.26, 0, 0.115, 0.10],
            [-0.02, 0.39, 0, 0.165, 0.148],
            [0.05, 0.53, 0, 0.152, 0.138],
            [0.10, 0.65, 0, 0.105, 0.10],
          ],
          'y',
        )
        // Flush overlapping scalloped chest armor plates & subtle rivets
        for (let r = 0; r < 3; r++) {
          const py = 0.35 + r * 0.088
          for (const j of [-1, 0, 1]) {
            egg(
              r % 2 ? mBright : m,
              0.105 + r * 0.014,
              py,
              j * 0.052,
              0.08,
              0.095,
              0.09,
              -0.25,
            )
          }
        }
        for (const j of sides) {
          egg(m, -0.025, 0.275, j * 0.072, 0.12, 0.16, 0.1, -0.1)
          for (let k = 0; k < 3; k++)
            egg(mBright, 0.14 + k * 0.006, 0.37 + k * 0.078, j * 0.058, 0.018)
        }
        break

      case 'oso':
        // Realistic walking grizzly bear with signature shoulder hump & blended muscle masses
        loft(
          m,
          [
            [-0.36, 0.36, 0, 0.14, 0.14],
            [-0.22, 0.40, 0, 0.195, 0.188],
            [-0.04, 0.39, 0, 0.188, 0.182],
            [0.10, 0.445, 0, 0.21, 0.195], // grizzly shoulder hump
            [0.24, 0.405, 0, 0.168, 0.158],
            [0.31, 0.43, 0, 0.125, 0.12], // thick neck blend
          ],
          'x',
        )
        for (const j of sides) {
          egg(m, 0.15, 0.34, j * 0.12, 0.22, 0.24, 0.17, -0.15) // muscular shoulders
          egg(m, -0.20, 0.34, j * 0.115, 0.24, 0.24, 0.17, 0.15) // muscular hips
        }
        break

      case 'trex':
        // Realistic horizontal-stance metallic T-Rex torso & S-curved neck
        loft(
          m,
          [
            [-0.20, 0.39, 0, 0.132, 0.118],
            [-0.06, 0.435, 0, 0.185, 0.158],
            [0.09, 0.465, 0, 0.178, 0.152],
            [0.21, 0.505, 0, 0.142, 0.124],
            [0.28, 0.59, 0, 0.11, 0.1],
          ],
          'x',
        )
        // Subtle thigh/shoulder massing for organic pewter silhouette
        for (const j of sides) egg(m, -0.06, 0.41, j * 0.115, 0.23, 0.24, 0.15, 0.18)
        break

      case 'gato':
        // Graceful seated pewter cat: curved upright chest into seated haunches
        loft(
          m,
          [
            [-0.07, 0.05, 0, 0.205, 0.185],
            [-0.04, 0.18, 0, 0.202, 0.185],
            [0.02, 0.34, 0, 0.162, 0.155],
            [0.08, 0.48, 0, 0.138, 0.132],
            [0.10, 0.58, 0, 0.112, 0.108],
          ],
          'y',
        )
        // Tucked rounded seated hind haunches & smooth front shoulders
        for (const j of sides) {
          egg(m, -0.09, 0.175, j * 0.125, 0.27, 0.26, 0.16, 0.22)
          egg(m, 0.07, 0.33, j * 0.085, 0.14, 0.18, 0.12, -0.15)
        }
        break

      case 'perro':
        // Iconic Scottish Terrier (Scottie dog): solid sculpted torso with soft fur texture
        loft(
          m,
          [
            [-0.30, 0.35, 0, 0.145, 0.125],
            [-0.14, 0.365, 0, 0.172, 0.148],
            [0.04, 0.385, 0, 0.178, 0.155],
            [0.19, 0.43, 0, 0.162, 0.142],
            [0.24, 0.49, 0, 0.115, 0.11], // blended thick neck
          ],
          'x',
        )
        // Lower shaggy terrier skirt fur
        box(m, -0.04, 0.265, 0, 0.44, 0.13, 0.245, 0.055)
        // Subtle recessed fur striations instead of stark stripes
        for (const j of sides)
          for (let fx = -0.20; fx <= 0.14; fx += 0.085)
            box(mDark, fx, 0.34, j * 0.148, 0.014, 0.12, 0.012, 0.004, 0.24)
        break
    }
  })

  // ---- Articulated sub-parts (wheels, turrets, wings, heads, limbs, tails) ----
  const wheels = []
  function axle(x, r, z, width = 0.092, spokes = true) {
    for (const j of z ? sides : [0]) {
      wheels.push(
        part('wheel' + wheels.length, body, [x, r, j * z], () => {
          cyl(mDark, 0, 0, 0, r, width, r, 0, pi / 2)
          // Subtle tread band
          ring(m, 0, 0, 0, r * 0.96, width * 0.14, 0, 0, 0, detail ? 22 : 12)
          for (const side of sides) {
            const f = side * (width * 0.52)
            ring(mBright, 0, 0, f, r * 0.72, 0.014, 0, 0, 0, detail ? 20 : 12)
            if (spokes) {
              for (let k = 0; k < 6; k++)
                rod(
                  mBright,
                  0.009,
                  [0, 0, f],
                  [Math.cos((k * pi) / 3) * r * 0.7, Math.sin((k * pi) / 3) * r * 0.7, f],
                )
            } else {
              // Vintage cast disc wheel hub
              cyl(m, 0, 0, f, r * 0.68, 0.016, r * 0.68, 0, pi / 2)
              ring(mDark, 0, 0, f + side * 0.006, r * 0.42, 0.01, 0, 0, 0, detail ? 16 : 10)
            }
            cyl(mBright, 0, 0, f + side * 0.009, r * 0.22, 0.022, r * 0.22, 0, pi / 2)
          }
        }),
      )
    }
  }

  if (id === 'automovil') {
    axle(-0.31, 0.148, 0.235, 0.088, false)
    axle(0.32, 0.148, 0.235, 0.088, false)
  }
  if (id === 'tren') {
    // 2 small front pilot wheels + 2 large rear spoked drive wheels per side
    axle(0.35, 0.088, 0.195, 0.068, false)
    axle(0.185, 0.088, 0.195, 0.068, false)
    axle(-0.045, 0.132, 0.195, 0.078, true)
    axle(-0.315, 0.132, 0.195, 0.078, true)
    for (const j of sides)
      part('link' + j, body, [-0.18, 0.132, j * 0.244], () =>
        box(mBright, 0, 0, 0, 0.34, 0.032, 0.024, 0.008),
      )
  }
  if (id === 'motocicleta') {
    axle(0.345, 0.17, 0, 0.082, true)
    axle(-0.34, 0.168, 0, 0.092, true)
  }
  if (id === 'carretilla') {
    axle(0.34, 0.136, 0, 0.084, true)
  }
  if (id === 'barco') {
    // Articulated forward twin-barrel gun turret
    part('turret', body, [0.275, 0.295, 0], () => {
      cyl(m, 0, 0.02, 0, 0.086, 0.078, 0.074)
      box(mBright, 0.02, 0.03, 0, 0.11, 0.056, 0.1, 0.016)
      for (const j of sides)
        rod(mBright, 0.017, [0.04, 0.035, j * 0.026], [0.215, 0.06, j * 0.026], 0.014)
    })
  }

  const bird = id === 'aguila' || id === 'fenix',
    fire = id === 'fenix'
  const bear = id === 'oso',
    cat = id === 'gato',
    dog = id === 'perro',
    rex = id === 'trex'

  if (bird) {
    // Gripping taloned feet
    for (const j of sides)
      part('claw' + j, body, [-0.015, 0.25, j * (fire ? 0.075 : 0.09)], () => {
        rod(m, 0.028, [0, 0, 0], [0.055, -0.21, j * 0.016], 0.022)
        egg(mBright, 0.065, -0.215, j * 0.016, 0.105, 0.048, 0.075)
        for (const toe of [-1, 0, 1])
          taperTube(
            mBright,
            [
              [0.06, -0.21, 0.016 * j],
              [0.125, -0.215, toe * 0.042 + 0.016 * j],
              [0.155, -0.245, toe * 0.05 + 0.016 * j],
            ],
            [0.016, 0.012, 0.005],
          )
        // Rear hallux talon
        taperTube(
          mBright,
          [
            [0.045, -0.21, 0.016 * j],
            [-0.015, -0.22, 0.016 * j],
            [-0.04, -0.245, 0.016 * j],
          ],
          [0.015, 0.01, 0.005],
        )
      })

    if (fire) {
      // Dramatic grand upward-swept scalloped armored Phoenix wings
      for (const j of sides)
        part('wing' + j, body, [0.01, 0.49, j * 0.115], () => {
          // Leading armored wing shoulder arch
          taperTube(
            mBright,
            [
              [0, 0, 0],
              [-0.04, 0.16, j * 0.16],
              [-0.07, 0.38, j * 0.34],
              [-0.04, 0.61, j * 0.44],
            ],
            [0.065, 0.055, 0.04, 0.02],
          )
          // 7 sweeping curved primary & secondary feathers forming a grand V
          for (let i = 0; i < 7; i++) {
            const frac = i / 6
            const fh = 0.36 - frac * 0.14
            egg(
              i % 2 ? m : mBright,
              -0.06 - frac * 0.18,
              0.46 - frac * 0.36,
              j * (0.40 - frac * 0.14),
              0.095,
              fh,
              0.036,
              0.22 + frac * 0.62,
              j * (0.14 + frac * 0.08),
              j * (0.35 + frac * 0.18),
            )
          }
        })
      // Graceful triple curling ribbon tail plumes sweeping behind
      part('tail', body, [-0.09, 0.27, 0], () => {
        for (const sIdx of [-1, 0, 1]) {
          taperTube(
            sIdx === 0 ? mBright : m,
            [
              [0, 0, sIdx * 0.04],
              [-0.22, -0.06, sIdx * 0.09],
              [-0.42, 0.06, sIdx * 0.13],
              [-0.36, 0.24, sIdx * 0.08],
            ],
            [0.045, 0.038, 0.03, 0.01],
          )
        }
      })
    } else {
      // Eagle muscular mantling wings with layered feather scallops
      for (const j of sides)
        part('wing' + j, body, [0.02, 0.50, j * 0.135], () => {
          egg(m, -0.05, -0.06, j * 0.075, 0.24, 0.31, 0.125, -0.25, 0, -j * 0.18)
          for (let row = 0; row < 2; row++)
            for (let i = 0; i < 4; i++)
              egg(
                row === 0 ? mBright : mDark,
                -0.03 - i * 0.055,
                -0.06 - row * 0.12 - i * 0.02,
                j * (0.125 - row * 0.015),
                0.082,
                0.155,
                0.042,
                -0.42 - i * 0.1,
                0,
                -j * 0.14,
              )
        })
    }

    // Noble raptor head with fierce brow, recessed eyes & hooked beak
    part('head', body, [0.10, 0.65, 0], () => {
      egg(mBright, 0, 0.035, 0, 0.275, 0.245, 0.245)
      // Sharp hooked raptor beak
      taperTube(
        m,
        [
          [0.10, 0.035, 0],
          [0.21, 0.02, 0],
          [0.245, -0.042, 0],
        ],
        [0.068, 0.042, 0.01],
      )
      egg(mDeep, 0.14, -0.006, 0, 0.09, 0.014, 0.075, -0.2)
      // Fierce brow ridge + recessed eyes
      for (const j of sides) {
        box(m, 0.08, 0.085, j * 0.09, 0.11, 0.028, 0.045, 0.01, -0.22)
        egg(mDeep, 0.086, 0.058, j * 0.095, 0.048)
        egg(mBright, 0.098, 0.065, j * 0.108, 0.014)
        if (fire) {
          // Regal phoenix swept crest plumes
          taperTube(
            mBright,
            [
              [-0.02, 0.135, j * 0.025],
              [-0.14, 0.21, j * 0.04],
              [-0.24, 0.18, j * 0.05],
            ],
            [0.032, 0.022, 0.006],
          )
        }
      }
    })
  }

  if (bear || cat || dog || rex) {
    if (rex) {
      // Tiny iconic curved 2-fingered arms
      for (const j of sides)
        part('arm' + j, body, [0.16, 0.435, j * 0.125], () => {
          taperTube(
            m,
            [
              [0, 0, 0],
              [0.055, -0.085, j * 0.03],
              [0.13, -0.075, j * 0.04],
            ],
            [0.035, 0.025, 0.018],
          )
          for (const d of sides)
            rod(mBright, 0.01, [0.12, -0.075, j * 0.04], [0.165, -0.105, j * 0.04 + d * 0.018], 0.004)
        })
    }

    const headPivot = rex
      ? [0.28, 0.62, 0]
      : cat
        ? [0.10, 0.62, 0]
        : dog
          ? [0.21, 0.54, 0]
          : [0.29, 0.46, 0]

    const head = part('head', body, headPivot, () => {
      if (rex) {
        // Sculpted theropod skull with brow ridges & upper tooth row
        loft(
          m,
          [
            [-0.04, 0.03, 0, 0.125, 0.125],
            [0.10, 0.045, 0, 0.115, 0.11],
            [0.24, 0.035, 0, 0.082, 0.088],
            [0.31, 0.022, 0, 0.055, 0.068],
          ],
          'x',
        )
        for (const j of sides) {
          box(mBright, 0.04, 0.12, j * 0.095, 0.13, 0.038, 0.055, 0.016, -0.14)
          egg(mDeep, 0.075, 0.08, j * 0.098, 0.048)
          egg(mDeep, 0.275, 0.06, j * 0.062, 0.024) // nostril
          for (let i = 0; i < 6; i++)
            cyl(mBright, 0.08 + i * 0.036, -0.055, j * 0.076, 0.004, 0.048, 0.016, 0.08, 0, 0, 6)
        }
      } else if (dog) {
        // Iconic Scottish Terrier head: blocky rectangular bearded snout angled slightly down
        egg(m, -0.02, 0.04, 0, 0.21, 0.2, 0.2)
        box(m, 0.125, -0.015, 0, 0.24, 0.155, 0.155, 0.042, -0.18)
        // Bearded jaw fringe
        box(mDark, 0.11, -0.085, 0, 0.21, 0.055, 0.145, 0.022, -0.12)
        egg(mDeep, 0.245, 0.02, 0, 0.052, 0.044, 0.062) // nose
        for (const j of sides) {
          // Sharp upright triangular Scottie ears
          cyl(m, -0.04, 0.195, j * 0.068, 0.055, 0.155, 0.006, 0.05, j * 0.1, 0, 6)
          egg(mDeep, 0.05, 0.075, j * 0.085, 0.036)
        }
      } else if (cat) {
        // Graceful feline head with crisp upright triangular ears & delicate snout
        egg(m, 0, 0.035, 0, 0.23, 0.21, 0.225)
        egg(mBright, 0.105, -0.01, 0, 0.12, 0.095, 0.13)
        egg(mDeep, 0.16, 0.012, 0, 0.034, 0.024, 0.042)
        for (const j of sides) {
          // Almond recessed eyes
          egg(mDeep, 0.085, 0.055, j * 0.075, 0.044, 0.036, 0.036)
          // Upright pointed triangular ears with dark inner recess
          cyl(m, -0.02, 0.165, j * 0.078, 0.062, 0.145, 0.005, 0, j * 0.2, 0, 8)
          cyl(mDark, -0.008, 0.155, j * 0.074, 0.035, 0.09, 0.004, 0, j * 0.2, 0, 6)
        }
      } else {
        // Realistic grizzly bear head with elongated tapered snout & small round ears
        loft(
          m,
          [
            [-0.08, 0.01, 0, 0.135, 0.135],
            [0.03, 0.015, 0, 0.128, 0.128],
            [0.14, -0.012, 0, 0.078, 0.082],
            [0.21, -0.022, 0, 0.054, 0.058],
          ],
          'x',
        )
        egg(mDeep, 0.215, -0.01, 0, 0.045, 0.038, 0.052)
        for (const j of sides) {
          egg(m, -0.02, 0.128, j * 0.1, 0.082, 0.082, 0.062)
          egg(mDark, -0.006, 0.128, j * 0.106, 0.044, 0.044, 0.024)
          egg(mDeep, 0.075, 0.05, j * 0.088, 0.034)
        }
      }
    })

    if (rex) {
      // Articulated open lower jaw with lower teeth row
      part('jaw', head, [0.02, -0.075, 0], () => {
        box(m, 0.115, -0.025, 0, 0.255, 0.066, 0.165, 0.028)
        box(mDeep, 0.125, 0.008, 0, 0.21, 0.022, 0.12, 0.006)
        for (const j of sides)
          for (let i = 0; i < 5; i++)
            cyl(mBright, 0.065 + i * 0.036, 0.022, j * 0.062, 0.013, 0.034, 0.003, 0, 0, 0, 6)
      })
    }

    if (cat) {
      // Slender straight vertical front legs resting on pedestal + paws
      for (const j of sides) {
        part('leg' + j + ':1', body, [0.11, 0.28, j * 0.082], () => {
          cyl(m, 0, -0.12, 0, 0.048, 0.24, 0.056)
          egg(mBright, 0.03, -0.248, 0, 0.115, 0.068, 0.095)
        })
      }
      // Smooth tapered tail curving gracefully around seated flank
      part('tail', body, [-0.14, 0.08, 0], () => {
        taperTube(
          m,
          [
            [0, 0, 0],
            [-0.14, -0.01, 0.14],
            [-0.08, 0.01, 0.28],
            [0.08, 0.04, 0.27],
            [0.14, 0.12, 0.21],
          ],
          [0.052, 0.048, 0.044, 0.038, 0.028],
        )
      })
    } else if (rex) {
      // Powerful muscular hind legs + 3-toed clawed feet
      for (const j of sides)
        part('leg' + j + ':-1', body, [-0.075, 0.37, j * 0.138], () => {
          egg(m, -0.01, -0.08, 0, 0.22, 0.28, 0.14, 0.22)
          rod(m, 0.058, [-0.04, -0.14, 0], [-0.01, -0.32, 0], 0.048)
          egg(mBright, 0.045, -0.335, 0, 0.17, 0.078, 0.14)
          for (const toe of [-1, 0, 1])
            taperTube(
              mBright,
              [
                [0.06, -0.34, toe * 0.038],
                [0.15, -0.348, toe * 0.05],
                [0.185, -0.365, toe * 0.056],
              ],
              [0.024, 0.018, 0.006],
            )
        })
      // Long tapering horizontal counterbalance tail
      part('tail', body, [-0.17, 0.39, 0], () => {
        taperTube(
          m,
          [
            [0, 0, 0],
            [-0.18, 0.015, 0],
            [-0.36, 0.04, 0],
            [-0.50, 0.075, 0],
          ],
          [0.132, 0.095, 0.055, 0.014],
        )
      })
    } else {
      // Quadruped legs for Scottie dog (boxy straight) & Grizzly bear (thick clawed)
      for (const j of sides)
        for (const k of sides)
          part(
            'leg' + j + ':' + k,
            body,
            [dog ? 0.175 * k : 0.195 * k, dog ? 0.285 : 0.31, j * (bear ? 0.135 : 0.1)],
            () => {
              if (dog) {
                box(m, 0, -0.115, 0, 0.125, 0.23, 0.1, 0.028)
                egg(mBright, 0.03, -0.24, 0, 0.14, 0.075, 0.105)
              } else {
                rod(m, 0.072, [0, 0, 0], [0.01, -0.25, 0], 0.095)
                egg(mBright, 0.048, -0.268, 0, 0.185, 0.088, 0.14)
                for (const toe of [-1, 0, 1])
                  egg(mDark, 0.132, -0.285, toe * 0.042, 0.034, 0.024, 0.016)
              }
            },
          )
      // Upright carrot tail for Scottie dog / tiny tucked rump tail for bear
      part('tail', body, [dog ? -0.29 : -0.37, dog ? 0.39 : 0.36, 0], () => {
        if (bear) egg(m, -0.035, 0.015, 0, 0.092, 0.086, 0.092)
        else taperTube(m, [[0, 0, 0], [-0.04, 0.11, 0], [-0.06, 0.21, 0]], [0.056, 0.04, 0.014])
      })
    }
  }

  root.dispose = () => {
    root.traverse((o) => o.geometry?.dispose())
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
        for (const j of sides)
          joints['link' + j].position.set(
            -0.18 + 0.058 * Math.cos(wheelAngle),
            0.132 + 0.058 * sin(wheelAngle),
            j * 0.244,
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
        body.rotation.z += 0.31 * b + idle * 0.06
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
        joints.turret.rotation.y = 0.32 * sin(t * 1.4) * (1 - drive) + 0.48 * b
        break
      case 'fenix':
      case 'aguila':
        for (const j of sides) {
          joints['claw' + j].rotation.z = drive * (-0.93 + 0.18 * b)
          joints['wing' + j].rotation.x =
            -j *
            (0.18 + 0.12 * idle + (fire ? 0.72 : 0.62) * sin(a * (fire ? 2 : 1)) * drive + mood * 0.42)
        }
        if (fire && joints.tail) joints.tail.rotation.z = 0.16 * sin(t * 2.2) + 0.34 * b
        body.rotation.z -= drive * (fire ? 0.24 : 0.17)
        body.position.y += 0.14 * drive
        break
      case 'gato': {
        const pounce = sin(a * 2.2) * drive
        for (const j of sides) joints['leg' + j + ':1'].rotation.z = j * pounce * 0.55
        joints.tail.rotation.y = sin(t * 2.8) * 0.4 + 0.48 * b
        body.rotation.z += pounce * 0.22
        body.position.y += Math.abs(pounce) * 0.14
        break
      }
      default: {
        const gait = sin(a * (bear ? 1 : dog ? 2 : 1.5)) * drive
        for (const j of sides) {
          for (const k of rex ? [-1] : sides)
            joints['leg' + j + ':' + k].rotation.z = j * k * gait * (bear ? 0.36 : 0.71)
          if (rex) joints['arm' + j].rotation.z = j * gait * 0.44 + mood * 0.49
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
