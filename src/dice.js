import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { faces } from './layout.mjs'

const quarter = Math.PI / 2
const orientations = [
  [0, quarter],
  [0, -quarter],
  [-quarter, 0],
  [quarter, 0],
  [0, 0],
  [0, Math.PI],
]
export const bevel = 0.128
const flat = 0.44 - bevel
// Keep the rolled edges. Replace each central quad with a perforated face
// and inset bowls whose outer rings share the exact hole vertices.
export function die() {
  const segments = 5,
    grid = (2 * segments + 1) ** 2
  const shell = new RoundedBoxGeometry(0.88, 0.88, 0.88, segments, bevel)
  const indices = []
  for (let i = 0; i < shell.attributes.position.count; i++)
    if (Math.floor(i / 6) % grid !== Math.floor(grid / 2)) indices.push(i)
  shell.setIndex(indices)
  const panels = [shell.toNonIndexed()],
    inlays = []
  faces.forEach((n, i) => {
    const rotation = new T.Matrix4().makeRotationFromEuler(new T.Euler(...orientations[i], 0))
    const shape = new T.Shape(
      [
        [-flat, -flat],
        [flat, -flat],
        [flat, flat],
        [-flat, flat],
      ].map(([x, y]) => new T.Vector2(x, y)),
    )
    const points = n % 2 ? [[0, 0]] : []
    if (n > 1) points.push([-1, 1], [1, -1])
    if (n > 3) points.push([1, 1], [-1, -1])
    if (n === 6) points.push([1, 0], [-1, 0])
    const radius = n === 1 ? 0.101 : 0.078
    for (const [col, row] of points) {
      const x = col * 0.211,
        y = row * 0.211
      const hole = new T.Path()
      hole.absarc(x, y, radius, 0, 2 * Math.PI, false)
      shape.holes.push(hole)
      const bowl = new T.LatheGeometry(
        [
          [0, -0.033],
          [0.53, -0.029],
          [0.82, -0.019],
          [0.94, -0.006],
          [1, 0],
        ]
          .reverse()
          .map(([r, h]) => new T.Vector2(radius * r, h)),
        24,
      )
        .rotateX(Math.PI / 2)
        .translate(x, y, 0.44)
        .applyMatrix4(rotation)
        .toNonIndexed()
      const colors = []
      for (let j = 0; j < bowl.attributes.position.count; j++) colors.push(n === 1 ? 1 : 0)
      bowl.setAttribute('accent', new T.Float32BufferAttribute(colors, 1))
      inlays.push(bowl)
    }
    panels.push(
      new T.ShapeGeometry(shape, 12).translate(0, 0, 0.44).applyMatrix4(rotation).toNonIndexed(),
    )
  })
  const bodyGeo = mergeGeometries(panels)
  const pipsGeo = mergeGeometries(inlays)
  shell.dispose()
  panels.forEach((g) => g.dispose())
  inlays.forEach((g) => g.dispose())
  const body = new T.Mesh(
    bodyGeo,
    new T.MeshPhysicalMaterial({ roughness: 0.24, clearcoat: 0.48, clearcoatRoughness: 0.19 }),
  )
  const pips = new T.Mesh(
    pipsGeo,
    new T.MeshStandardMaterial({ roughness: 0.39, vertexColors: true }),
  )
  const { accent } = pips.geometry.attributes
  const colors = new T.BufferAttribute(new Float32Array(3 * accent.count), 3)
  pips.geometry.setAttribute('color', colors)
  body.finish = (style) => {
    body.material.color.set([0xf6f8ff, 0xffe2af, 0x08715a, 0x29273f][style])
    const ink = new T.Color(style >= 2 ? 0xfff5d4 : 0x101a30),
      one = new T.Color(style >= 2 ? 0xffb238 : 0xc82037)
    for (let j = 0; j < accent.count; j++) (accent.getX(j) ? one : ink).toArray(colors.array, 3 * j)
    colors.needsUpdate = true
  }
  body.finish(0)
  body.castShadow = true
  body.add(pips)
  return body
}
