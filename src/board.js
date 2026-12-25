import { valley, valleyMotion, paisaStreet, paisaBuilding } from './medellin.js'
import * as T from 'three'
import { die, bevel } from './dice.js'
import { gsap } from 'gsap'
import { tile, seat, rotations, route } from './layout.mjs'
import { sculpt, token, building, district, circuit } from './models.js'
import { lighting } from './lighting.js'

const pi = Math.PI,
  tau = 2 * pi
const mint = 0x6ce5b3,
  navy = 0x152944,
  gold = 0xfebe56
const shades = [
  '#f8d172',
  '#a5bbce',
  '#49cbdc',
  '#b5744a',
  '#6dcaff',
  '#eb64b0',
  '#ff983e',
  '#ec4449',
  '#ffd44d',
  '#28b887',
  '#4867ef',
]
function texture(size, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  paint(canvas.getContext('2d'), size)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
function top(map, w, h) {
  const plane = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
  plane.rotation.x = -pi / 2
  return plane
}
function sign(ctx, text, x, y, size, width, color) {
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.font = '900 ' + size + 'px Arial'
  ctx.fillText(text, x, y, width)
}
function drawTiles(ctx, slots, es, ny, med) {
  slots.forEach((s, i) => {
    const { owner, mortgage, groupNumber: g } = s
    ctx.save()
    ctx.translate((i % 8) * 256, Math.floor(i / 8) * 256)
    const paper = ctx.createLinearGradient(0, 0, 30, 256)
    paper.addColorStop(
      0,
      med
        ? i % 10
          ? '#fff4db'
          : '#ffdf63'
        : ny
          ? i % 10
            ? '#243e5b'
            : '#ffda66'
          : i % 10
            ? '#fffef8'
            : '#fff1ca',
    )
    paper.addColorStop(
      1,
      med
        ? i % 10
          ? '#f3e3bf'
          : '#f2bd30'
        : ny
          ? i % 10
            ? '#112339'
            : '#ffa91b'
          : i % 10
            ? '#f2ead7'
            : '#ffcf7e',
    )
    ctx.fillStyle = mortgage ? '#99abbc' : paper
    ctx.fillRect(0, 0, 256, 256)
    const color =
      med && g < 3
        ? g === 1
          ? '#75be76'
          : '#f3ba2c'
        : ny
          ? g >= 3
            ? s.color
            : g === 1
              ? '#ffbe23'
              : '#8ad7e7'
          : shades[g] || shades[0]
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 256, 58)
    ctx.fillStyle = '#12284033'
    ctx.fillRect(0, 58, 256, 4)
    ctx.fillStyle = '#ffffff48'
    ctx.fillRect(0, 0, 256, 5)
    ctx.strokeStyle = '#6d533837'
    ctx.lineWidth = 2
    ctx.strokeRect(5, 5, 246, 246)
    if (!owner) {
      ctx.fillStyle = '#192d4828'
      ctx.fillRect(35, 205, 186, 2)
    }
    const dark = med ? '#183832' : ny && i % 10 && !mortgage ? '#f5faff' : '#192d48'
    if (ny) {
      ctx.fillStyle = '#f5ba36'
      if (i % 10 === 0) {
        for (let j = 0; j < 16; j++) {
          ctx.fillStyle = '#1a293f'
          ctx.fillRect(j * 16, 46 + 12 * (j % 2), 16, 12)
        }
      } else if (!owner) ctx.fillRect(38, 203, 180, 2)
    }
    const labels = med
      ? {}
      : {
          0: es ? 'SALIDA' : 'GO',
          10: es ? 'CÁRCEL' : 'JAIL',
          20: es ? 'PARQUEO' : 'PARKING',
          30: es ? 'A PRISIÓN' : 'TO JAIL',
        }
    const icon =
      med && i === 25
        ? 'M'
        : med && i === 28
          ? '≈'
          : {
              2: '◆',
              17: '◆',
              33: '◆',
              7: '?',
              22: '?',
              36: '?',
              12: 'ϟ',
              28: '●',
              4: '$',
              38: '$',
              0: '←',
              10: '▥',
              20: 'P',
              30: '!',
            }[i] || '⇆'
    if (!g || g < 3) {
      ctx.save()
      ctx.translate(128, 99)
      if (i >= 20 && i < 30) ctx.rotate(pi)
      sign(ctx, icon, 0, 26, 73, 210, dark)
      ctx.restore()
    }
    if (g >= 3) {
      ctx.save()
      ctx.translate(128, 29)
      if (i >= 20 && i < 30) ctx.rotate(pi)
      ctx.fillStyle = '#122941'
      ctx.beginPath()
      if (ny) ctx.arc(0, 0, 26, 0, tau)
      else ctx.roundRect(-37, -23, 74, 46, 16)
      ctx.fill()
      sign(ctx, ny ? String(g - 2) : String(g - 2).padStart(2, '0'), 0, 13, 35, 62, '#ffffff')
      ctx.restore()
    }
    const words = (labels[i] || s.name).toUpperCase().split(' ')
    if (i >= 20 && i < 30) {
      ctx.translate(256, g >= 3 ? 258 : 346)
      ctx.rotate(pi)
    }
    const cut = words.length > 1 ? Math.ceil(words.length / 2) : 1
    if (words.length === 1) {
      sign(ctx, words[0], 128, g >= 3 ? 133 : 179, g >= 3 ? 35 : 31, 239, dark)
    } else {
      sign(ctx, words.slice(0, cut).join(' '), 128, g >= 3 ? 113 : 162, g >= 3 ? 35 : 31, 239, dark)
      sign(ctx, words.slice(cut).join(' '), 128, g >= 3 ? 152 : 196, 32, 235, dark)
    }
    if (i >= 20 && i < 30) {
      ctx.rotate(-pi)
      ctx.translate(-256, g >= 3 ? -258 : -346)
    }
    if (owner) {
      const ownerBg = med ? '#183832' : '#122941'
      ctx.fillStyle = player[owner]?.color || ownerBg
      ctx.fillRect(0, 207, 256, 49)
      ctx.fillStyle = ownerBg
      ctx.fillRect(53, 207, 150, 49)
    }
    if (i >= 20 && i < 30) {
      ctx.translate(256, 462)
      ctx.rotate(pi)
    }
    const pot = i === 20 && GameConfig.houseRules?.freeParkingJackpot ? GameState.freeParkingPot : 0
    sign(
      ctx,
      mortgage
        ? es
          ? 'HIP.'
          : 'MTG'
        : owner
          ? 'P' + owner
          : s.price || pot
            ? '$' + (s.price || pot)
            : '',
      128,
      245,
      39,
      236,
      owner ? 'white' : dark,
    )
    ctx.restore()
  })
}
function street(i, ny) {
  return sculpt((add, b, s, o, c) => {
    if (ny && i === 35) {
      s(0xe9f5ff, 0, 0.15, 0, 0.75, 0.14, 0.125)
      b(0x4a88cf, -0.05, 0.16, 0, 0.17, 0.045, 0.62)
      b(0x245490, -0.291, 0.25, 0, 0.105, 0.16, 0.047)
      for (const j of [-1, 1]) o(navy, 0.016, 0.099, 0.188 * j, 0.168, 0.077, 0.071)
    } else if (ny && i % 10 === 5) {
      const taxi = i === 5
      s(taxi ? 0xffb009 : 0xafc6d3, 0, 0.134, 0, taxi ? 0.56 : 0.746, 0.202, 0.284)
      s(navy, 0, 0.247, 0, taxi ? 0.312 : 0.72, 0.119, 0.268)
      b(taxi ? gold : 0xcde0ea, 0, 0.312, 0, taxi ? 0.26 : 0.732, 0.031, 0.265)
      if (taxi) b(0xfff2d5, 0, 0.353, 0, 0.115, 0.053, 0.086)
      else for (const x of [-0.24, -0.12, 0, 0.12, 0.24]) b(0x9bafbc, x, 0.252, 0, 0.021, 0.104, 0.28)
      for (const x of [-0.165, 0.165]) o(navy, x, 0.06, 0.141, 0.126, 0.126, 0.04)
    } else if (ny && i === 28) {
      c(0x829eb2, 0, 0.172, 0, 0.337, 0.325, 0.337)
      c(gold, 0, 0.291, 0, 0.353, 0.048, 0.353)
      o(0xbcd2dc, 0, 0.332, 0, 0.338, 0.132, 0.338)
    } else if (i % 10 === 5) {
      s(0x30445c, 0, 0.13, 0, 0.69, 0.24, 0.26)
      b(gold, 0, 0.19, 0.133, 0.55, 0.059, 0.02)
      c(navy, 0.21, 0.29, 0, 0.1, 0.17, 0.1)
      for (const x of [-0.21, 0.16]) o(navy, x, 0.06, 0.14, 0.15, 0.15, 0.06)
    } else if (i === 28) {
      c(navy, 0, 0.14, 0, 0.17, 0.29, 0.17)
      c(0x63bbd6, 0, 0.36, 0, 0.42, 0.25, 0.42)
      add('roof', navy, 0, 0.55, 0, 0.48, 0.15, 0.48)
    } else if (i === 10) {
      for (let x = -0.4; x <= 0.41; x += 0.2) b(navy, x, 0.18, 0, 0.05, 0.38, 0.05)
      b(navy, 0, 0.4, 0, 0.94, 0.065, 0.09)
    } else if (i === 20) {
      s(0xe44a38, 0, 0.12, 0, 0.59, 0.18, 0.26)
      s(navy, 0, 0.23, 0, 0.35, 0.14, 0.24)
    } else if (i === 0) {
      for (let x of [-0.4, 0.4]) b(navy, x, 0.19, 0, 0.07, 0.4, 0.08)
      b(0xe35538, 0, 0.42, 0, 0.95, 0.09, 0.11)
    } else if (i === 30 || i === 12) {
      c(navy, 0, 0.15, 0, 0.13, 0.3, 0.13)
      o(i === 30 ? 0xf34536 : gold, 0, 0.33, 0, 0.24, 0.24, 0.24)
    } else if (i === 4 || i === 38) {
      b(0xffe5b4, 0, 0.14, 0, 0.53, 0.28, 0.25)
      add('roof', navy, 0, 0.37, 0, 0.62, 0.18, 0.34)
    } else s([7, 22, 36].includes(i) ? 0xf17946 : 0x27a5ae, 0, 0.09, 0, 0.45, 0.17, 0.3)
  })
}
// One instanced draw for exhaust, spray or a tapering line of sparks.
function createTrail(scene) {
  const mesh = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.72, depthWrite: false }),
    22,
  )
  mesh.frustumCulled = false
  mesh.count = 0
  scene.add(mesh)
  const normal = new T.Vector3(),
    node = new T.Object3D(),
    color = new T.Color()
  return {
    clear() {
      mesh.count = 0
    },
    draw(curve, phase, count, id, drive, y) {
      const steam = id === 'tren' || id === 'plancha',
        wake = id === 'barco',
        fire = id === 'fenix'
      mesh.count = drive ? 22 : 0
      for (let i = 0; i < mesh.count; i++) {
        const age = (i + 1) / mesh.count,
          side = i % 2 ? 1 : -1
        const u = Math.max(0, (phase - age * (steam ? 1 : 1.62)) / count)
        curve.getPoint(u, node.position)
        curve.getTangent(u, normal)
        const spread = side * age * (wake ? 0.49 : 0.19 * Math.sin(5 * i))
        if (id === 'tren') node.position.addScaledVector(normal, 0.2)
        node.position.x -= normal.z * spread
        node.position.z += normal.x * spread
        node.position.y = steam
          ? (id === 'tren' ? 0.68 : 0.26) + age * 0.52
          : wake
            ? 0.092
            : Math.max(0.11, y + 0.09) + age * (fire ? 0.45 : 0.144) * (1 + Math.sin(i * 7))
        node.scale.setScalar(drive * (steam ? 0.135 : 0.066) * (1 - age) ** 0.62)
        node.rotation.set(i, age * 6 + phase, 0)
        node.updateMatrix()
        mesh.setMatrixAt(i, node.matrix)
        mesh.setColorAt(
          i,
          color.set(
            steam ? 0xe2efff : wake ? 0x58dfff : fire && i % 3 ? 0xff5421 : i % 2 ? 0xffcf48 : 0xfff4c0,
          ),
        )
      }
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    },
  }
}
const pieceScale = (n) => (n > 4 ? 0.295 : n > 1 ? 0.38 : 0.67)
export function createBoard(host, prefs, inspect, fail, sound) {
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  const canvas = renderer.domElement
  host.append(canvas)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 100)
  const tracking = { weight: 0, center: new T.Vector3() },
    trail = createTrail(scene),
    aim = new T.Vector3()
  const showcase = new T.Scene(),
    lens = new T.PerspectiveCamera(33, 1, 0.01, 10)
  lens.position.set(0, 1.55, 2.59)
  lens.lookAt(0, 0.56, 0)
  const keyLight = new T.DirectionalLight(0xffe5c4, 2.1)
  keyLight.position.set(-1, 2, 2)
  showcase.add(keyLight, new T.HemisphereLight(0xf5fcff, 0x5976aa, 1.14))
  const rim = new T.DirectionalLight(0x9aeaff, 2.1)
  rim.position.set(1, 1, -2)
  showcase.add(rim)
  let exhibit = null,
    spin = -0.5
  let demo = false
  function preview(n, mount, id) {
    demo = !!mount
    spin = -0.58
    if (exhibit) {
      exhibit.dispose()
      showcase.remove(exhibit)
      exhibit = null
    }
    if (n) {
      const get = (k) => document.getElementById('player' + n + k).value
      exhibit = token(id || get('avatar'), mount ? '#17bba3' : get('color'), prefs.finish, true)
      showcase.add(exhibit)
      const holder = mount || document.querySelector('.player-customizer-preview')
      holder.append(canvas)
    } else host.prepend(canvas)
    refresh()
  }
  const ny = GameConfig.edition === 'nyc',
    med = GameConfig.edition === 'medellin'
  const base = sculpt((add, b, s) => {
    s(navy, 0, -0.42, 0, 12.16, 0.65, 12.16)
    s(gold, 0, -0.235, 0, 12.1, 0.11, 12.1)
    s(med ? 0x164d40 : ny ? 0xffbe30 : 0x203f52, 0, -0.14, 0, 12.07, 0.17, 12.07)
    for (let i = 0; i < 40; i++) {
      const { x, z, width, angle } = tile(i)
      add('soft', ny ? 0x607c98 : 0xcda976, x, -0.022, z, width - 0.025, 0.15, 1.375, 0, angle)
    }
  })
  const city = med ? valley() : district(ny),
    local = med ? valleyMotion(scene) : null
  const studio = lighting(renderer, scene, camera, showcase, city)
  scene.add(base, city)
  const sky = new T.HemisphereLight(0xfff7ed, 0xb1c6ff, 1.65),
    sun = new T.DirectionalLight(0xffe6b9, 2.1)
  sun.position.set(-5, 11, 4)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.1, far: 32 })
  sun.shadow.normalBias = 0.023
  sun.shadow.mapSize.set(1024, 1024)
  renderer.shadowMap.type = T.PCFShadowMap
  scene.add(sky, sun)
  const atlas = texture(2048, () => {}),
    surfaces = [],
    lots = [],
    cache = new Map()
  const es = () => I18N.get() === 'es'
  const panels = new T.Group()
  scene.add(panels)
  for (let i = 0; i < 40; i++) {
    const { x, z, angle, width } = tile(i),
      lot = new T.Group()
    lot.position.set(x, 0.06, z)
    lot.rotation.y = angle
    panels.add(lot)
    lots.push(lot)
    const plate = top(atlas, width - 0.043, 1.354)
    const uv = plate.geometry.attributes.uv
    for (let j = 0; j < 4; j++)
      uv.setXY(
        j,
        ((i % 8) + 0.007 + uv.getX(j) * 0.986) / 8,
        1 - (Math.floor(i / 8) + 0.993 - uv.getY(j) * 0.986) / 8,
      )
    plate.userData.index = i
    surfaces.push(plate)
    lot.add(plate)
    if (square[i].groupNumber < 3) {
      const detail = med && [0, 5, 15, 25, 35].includes(i) ? paisaStreet(i) : street(i, ny)
      if (med && i === 25) detail.position.y = 0.172
      detail.position.z = -0.46
      lot.add(detail)
    }
  }
  const roadPath = circuit()
  const cars = (
    ny ? [0xffad00, 0xffbe11, 0xffad00, 0xffc31b] : [gold, 0xe86047, 0x8fceff, 0xfff1ce]
  ).map((color) => {
    const car = sculpt((add, b, s) => {
      s(color, 0, 0.095, 0, 0.36, 0.14, 0.17)
      s(navy, 0, 0.181, 0, 0.21, 0.08, 0.16)
      b(color, 0, 0.223, 0, 0.148, 0.014, 0.14)
      if (ny) {
        b(0xffde86, 0, 0.25, 0, 0.074, 0.044, 0.075)
        for (let j of [-1, 1])
          for (let x of [-0.084, 0, 0.084]) b(navy, x, 0.124, j * 0.086, 0.042, 0.037, 0.009)
      }
      for (const j of [-1, 1]) {
        b(0xffde86, 0.176, 0.105, j * 0.049, 0.015, 0.045, 0.041)
        b(0xf13c44, -0.176, 0.105, j * 0.049, 0.015, 0.036, 0.048)
        for (const k of [-1, 1]) b(navy, 0.104 * k, 0.045, j * 0.084, 0.069, 0.08, 0.02)
      }
    })
    scene.add(car)
    return car
  })
  const decks = ['deck-cc', 'deck-chance'].map((id, i) => {
    const deck = sculpt((add, b, s) => {
      s(0xffefc4, 0, 0.104, 0, 0.65, 0.2, 0.96)
      b(med ? (i ? 0xcb4b36 : 0x164d40) : i ? 0xec7245 : 0x138ca5, 0, 0.216, 0, 0.64, 0.025, 0.95)
    })
    const icon = top(
      texture(128, (ctx) => {
        if (med) {
          ctx.fillStyle = i ? '#cb4b36' : '#164d40'
          ctx.fillRect(0, 0, 128, 128)
          sign(ctx, i ? 'QUÉ' : 'LA', 64, 53, 45, 120, '#ffdf64')
          sign(ctx, i ? 'VUELTA' : 'VACA', 64, 107, 47, 124, 'white')
          return
        }
        sign(ctx, i ? '?' : '◆', 64, 102, 113, 108, 'white')
      }),
      0.42,
      0.47,
    )
    icon.position.y = 0.23
    deck.add(icon)
    deck.position.set(i ? 1.77 : -1.67, 0.13, 0)
    deck.name = id
    scene.add(deck)
    return deck
  })
  const dice = [die(), die()]
  dice.forEach((d, i) => {
    d.position.set(i ? 0.575 : -0.575, 0.563, 0)
    d.rotation.set(...rotations[i ? 5 : 3].map((v) => (v * pi) / 2), 0)
    scene.add(d)
  })
  const contactMap = texture(64, (ctx, size) => {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    gradient.addColorStop(0, '#000c')
    gradient.addColorStop(0.48, '#0007')
    gradient.addColorStop(1, '#0000')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, size, size)
  })
  const contacts = dice.map(() => {
    const shade = new T.Mesh(
      new T.PlaneGeometry(1.42, 1.42),
      new T.MeshBasicMaterial({ map: contactMap, transparent: true, depthWrite: false }),
    )
    const pulse = new T.Mesh(
      new T.RingGeometry(0.88, 1, 56),
      new T.MeshBasicMaterial({ color: gold, transparent: true, depthWrite: false }),
    )
    shade.rotation.x = pulse.rotation.x = -pi / 2
    pulse.visible = false
    scene.add(shade, pulse)
    return { shade, pulse }
  })
  const ring = new T.Mesh(
    new T.RingGeometry(0.42, 0.477, 48),
    new T.MeshBasicMaterial({ color: mint, side: T.DoubleSide }),
  )
  ring.rotation.x = -pi / 2
  scene.add(ring)
  const highlight = new T.Mesh(
    new T.PlaneGeometry(1, 1.35),
    new T.MeshBasicMaterial({ color: 0xffc74a, opacity: 0.34, transparent: true, depthWrite: false }),
  )
  highlight.rotation.x = -pi / 2
  highlight.visible = false
  scene.add(highlight)
  function hover(i) {
    highlight.visible = i != null
    if (i != null) {
      const { x, z, angle, width } = tile(i)
      highlight.scale.x = width
      highlight.rotation.set(-pi / 2, angle, 0, 'YXZ')
      highlight.position.set(x, 0.071, z)
    }
    dirty = true
  }
  function clearHover() {
    hover(null)
  }
  const pieces = new Map(),
    focus = new T.Vector3(),
    target = { x: 0, z: 0, k: 1 }
  const spark = new T.InstancedMesh(
    new T.BoxGeometry(0.074, 0.12, 0.035),
    new T.MeshBasicMaterial({ color: gold }),
    48,
  )
  spark.frustumCulled = false
  spark.count = 0
  scene.add(spark)
  const dummy = new T.Object3D()
  let stamp = '',
    playing = false,
    active = null,
    zoom = 1,
    disposed = false,
    frame,
    dirty = true,
    low = false
  let last = 0,
    slow = 0,
    drag = null
  const intro = { progress: 1 }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const motion = () => !reduced.matches && prefs.speed !== 3
  const viewport = new T.Vector2()
  function refresh() {
    if (disposed) return
    const quality = prefs.quality || (low ? 1 : innerWidth < 760 ? 2 : 3)
    const ratio = Math.min(devicePixelRatio, [1, 1, 1.4, 1.7, 2][quality])
    const size = exhibit ? canvas.parentElement.clientWidth || 240 : 0
    const width = size || host.clientWidth || 1
    const height = size || host.clientHeight || 1
    renderer.getSize(viewport)
    if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio)
    if (viewport.x !== width || viewport.y !== height) renderer.setSize(width, height)
    if (!exhibit) studio.refresh(quality, prefs.sky)
    renderer.shadowMap.enabled = quality >= 3
    if (sun.shadow.mapSize.width !== (quality === 4 ? 2048 : 1024)) {
      sun.shadow.mapSize.setScalar(quality === 4 ? 2048 : 1024)
      sun.shadow.map?.dispose()
      sun.shadow.map = null
    }
    sun.castShadow = renderer.shadowMap.enabled
    sky.color.set([0xfff4ec, 0xe6faff, 0xa5bafa][prefs.sky])
    sky.intensity = [1.7, 2, 0.94][prefs.sky]
    sun.color.set([0xffdeb0, 0xfff9ee, 0x92bcff][prefs.sky])
    sun.intensity = [2.2, 2.05, 1.32][prefs.sky]
    city.material.emissive.set(prefs.sky === 2 ? 0x101328 : 0)
    dice.forEach((d) => d.finish(prefs.dice))
    cars.forEach((c) => (c.visible = quality > 1))
    document.body.dataset.sky = prefs.sky
    camera.aspect = host.clientWidth / Math.max(host.clientHeight, 1)
    camera.updateProjectionMatrix()
    dirty = true
  }
  function sync() {
    if (drag !== null && !exhibit && !canRoll()) cancelGrab()
    const slots = square.slice(0, 40)
    const key =
      slots.map((s) => [s.owner, s.house, +s.mortgage].join('.')).join('/') +
      es() +
      GameState.freeParkingPot
    if (key !== stamp) {
      stamp = key
      dirty = true
      drawTiles(atlas.image.getContext('2d'), slots, es(), ny, med)
      atlas.needsUpdate = true
      lots.forEach((lot, i) => {
        const level = slots[i].house
        if (level === lot.userData.level) return
        lot.userData.level = level
        if (lot.userData.house) {
          gsap.killTweensOf(lot.userData.house.scale)
          lot.remove(lot.userData.house)
          lot.userData.house = null
        }
        if (level) {
          if (!cache.has(level)) cache.set(level, med ? paisaBuilding(level) : building(level, ny))
          const house = cache.get(level).clone()
          house.position.z = -0.46
          lot.add(house)
          lot.userData.house = house
          if (motion()) gsap.from(house.scale, { y: 0.01, duration: 0.46, ease: 'back.out(1.6)' })
        }
      })
    }
    ring.visible = playing
    if (!playing) return
    const live = player.slice(1, pcount + 1)
    for (const [p, obj] of pieces)
      if (!live.includes(p)) {
        pieces.delete(p)
        const remove = () => {
          scene.remove(obj)
          obj.dispose()
        }
        if (motion())
          gsap.to(obj.scale, {
            x: 0,
            y: 0,
            z: 0,
            duration: 0.54,
            ease: 'back.in(2)',
            onComplete: remove,
          })
        else remove()
      }
    for (const p of live) {
      let obj = pieces.get(p)
      if (!obj || obj.userData.finish !== prefs.finish) {
        if (obj) {
          scene.remove(obj)
          obj.dispose()
        }
        obj = token(p.avatar, p.color, prefs.finish)
        pieces.set(p, obj)
        scene.add(obj)
        obj.userData.finish = prefs.finish
      }
      if (active === p) continue
      const i = p.jail ? 10 : p.position
      const group = live.filter((q) => q.jail === p.jail && (p.jail || q.position === i))
      const [x, z] = seat(i, group.indexOf(p), group.length, p.jail)
      obj.position.set(x, 0.065, z)
      obj.scale.setScalar(pieceScale(group.length))
      obj.rotation.set(0, -0.5, 0)
    }
    const current = pieces.get(player[turn])
    if (current) ring.position.set(current.position.x, 0.075, current.position.z)
  }
  function view(time) {
    const cut = tracking.weight
    aim.copy(focus).lerp(tracking.center, cut)
    const a = playing
      ? 0.58 * (1 - intro.progress) + cut * 0.19 * Math.sin(time * 0.0015)
      : 0.58 + (motion() ? 0.052 * Math.sin(time * 0.00032) : 0)
    const tilt = playing
      ? 0.73 +
        0.39 * intro.progress -
        cut * (0.33 - 0.2 * T.MathUtils.smoothstep(-tracking.center.z, 2, 5))
      : 0.73
    const radius = ((playing ? 25.15 : 30) * Math.max(1, 1 / camera.aspect)) / (zoom + cut * 1.44)
    camera.position
      .set(Math.sin(a) * Math.cos(tilt), Math.sin(tilt), Math.cos(a) * Math.cos(tilt))
      .multiplyScalar(radius)
      .add(aim)
    camera.lookAt(aim)
  }
  let lastLocal = 0
  function tick(time) {
    if (disposed) return
    try {
      if (!prefs.quality && !low && last && time - last > 46 && time - last < 500) {
        if (++slow > 55) {
          low = true
          refresh()
        }
      } else slow = Math.max(0, slow - 0.25)
      last = time
      if (!document.hidden && exhibit) {
        exhibit.rotation.y = spin + (motion() && drag === null ? Math.sin(time * 0.001) * 0.25 : 0)
        const t = motion() ? time / 1000 : 0
        const drive = demo && motion() ? 1 : 0
        exhibit.pose(t, drive * t * 1.13, drive)
        renderer.render(showcase, lens)
      } else if (
        !document.hidden &&
        (dirty ||
          local?.active?.() ||
          (motion() &&
            (!playing ||
              cars[0].visible ||
              (med && time - lastLocal >= 66) ||
              gsap.globalTimeline.getChildren().length)) ||
          active ||
          gsap.isTweening(target))
      ) {
        if (dirty && !active) sync()
        const current = playing && pieces.get(player[turn])
        if (current) ring.position.set(current.position.x, 0.075, current.position.z)
        for (const [p, obj] of pieces) {
          if (active === p) continue
          const t = motion() ? time / 1000 : 0
          const reaction = obj.userData.reaction
          const mood =
            reaction && motion()
              ? reaction.sign * Math.sin(pi * T.MathUtils.clamp((time - reaction.at) / 880, 0, 1))
              : 0
          obj.pose(t + p.position * 0.21, 0, 0, mood)
        }
        view(time)
        cars.forEach((car, i) => {
          if (!car.visible) return
          const u = ((motion() ? time * 0.000028 : 0) + i * 0.25) % 1
          roadPath.getPoint(u, car.position)
          car.position.y = 0.019
          const dir = roadPath.getTangent(u)
          car.rotation.y = Math.atan2(-dir.z, dir.x)
        })
        contacts.forEach(({ shade }, i) => {
          const { x, y, z } = dice[i].position
          shade.position.set(x, 0.126, z)
          shade.material.opacity = 0.78 / (1 + Math.max(0, y - 0.56) * 2)
          shade.scale.setScalar(0.86 + y * 0.21)
        })
        local?.tick(time, motion(), sound)
        lastLocal = time
        studio.draw()
        dirty = false
      }
      frame = requestAnimationFrame(tick)
    } catch (err) {
      fail(err)
    }
  }
  function burst(i) {
    if (!motion()) return
    const { x, z } = tile(i)
    gsap.killTweensOf(spark)
    spark.count = prefs.quality === 1 ? 10 : prefs.coins ? 48 : 26
    gsap.to(spark, {
      duration: 0.82,
      onUpdate() {
        const t = this.progress()
        for (let k = 0; k < spark.count; k++) {
          const r = ((k % 7) + 3) * 0.106 * t
          dummy.position.set(
            x + Math.cos(k * 2.4) * r,
            0.12 + Math.sin(t * pi) * (1 + (k % 5) * 0.24),
            z + Math.sin(k * 2.4) * r,
          )
          dummy.rotation.set(k, t * 10, t * 7)
          dummy.scale.setScalar(1 - t * 0.86)
          dummy.updateMatrix()
          spark.setMatrixAt(k, dummy.matrix)
        }
        spark.instanceMatrix.needsUpdate = true
      },
      onComplete: () => {
        spark.count = 0
      },
    })
  }
  function moveCamera(x = 0, z = 0, k = 1, duration = 0.38) {
    if (!motion() || prefs.camera === 2) {
      x = z = 0
      k = 1
      duration = 0
    }
    if (prefs.camera === 1) {
      x *= 0.3
      z *= 0.3
      k = 1 + (k - 1) * 0.3
    }
    gsap.to(target, {
      x,
      z,
      k,
      duration,
      overwrite: true,
      onUpdate: () => {
        focus.set(target.x, 0, target.z)
        zoom = target.k
        dirty = true
      },
    })
  }
  function reset() {
    moveCamera()
  }
  function event(type, p, n) {
    dirty = true
    if (!playing) return
    if (type === 'flowers' && motion()) local?.event(type)
    if (type === 'turn') reset()
    const actor = pieces.get(p)
    if (actor && ['win', 'purchase', 'build', 'jail', 'mortgage', 'sell', 'auction'].includes(type))
      actor.userData.reaction = {
        at: performance.now(),
        sign: ['jail', 'mortgage', 'sell'].includes(type) ? -1 : 1,
      }
    if (['purchase', 'auction', 'build', 'bidding', 'mortgage', 'release', 'sell'].includes(type)) {
      const lot = lots[n]
      if (motion())
        gsap.fromTo(
          lot.position,
          { y: 0.06 },
          { y: 0.27, duration: 0.29, yoyo: true, repeat: 1, overwrite: true },
        )
      const { x, z } = tile(n)
      moveCamera(x * 0.32, z * 0.32, 1.21)
      gsap.killTweensOf(reset)
      if (type !== 'bidding') gsap.delayedCall(1.05, reset)
    }
    if (['purchase', 'auction', 'build', 'rent', 'win'].includes(type))
      burst(type === 'auction' || type === 'build' ? n : p.position)
    if (type === 'card' && motion()) {
      const deck = decks.find((d) => d.name === n)
      if (deck) {
        gsap.to(deck.position, { y: 1.15, duration: 0.32, yoyo: true, repeat: 1 })
        gsap.to(deck.rotation, { z: tau, duration: 0.65 })
      }
    }
    if (type === 'jail' || type === 'win') {
      const { x, z } = tile(type === 'jail' ? 10 : p.position)
      moveCamera(x * 0.42, z * 0.42, 1.42)
      if (type === 'jail') gsap.delayedCall(1.05, reset)
    }
  }
  let impulse = 0
  const grabbed = dice.map((d) => d.quaternion.clone())
  function roll(a, b) {
    gsap.killTweensOf(reset)
    moveCamera(0, 0, 1.58, 0.46)
    drag = null
    const strength = impulse
    impulse = 0
    const timeline = gsap.timeline({ paused: true })
    dice.forEach((d, i) => {
      const [rx, rz] = rotations[i ? b : a],
        state = { t: 0 }
      const release = d.position.clone().sub(new T.Vector3(i ? 0.575 : -0.575, 0.563, 0))
      const start = d.quaternion.clone()
      const end = new T.Quaternion().setFromEuler(new T.Euler((rx * pi) / 2, 0, (rz * pi) / 2))
      const axis = new T.Vector3(i ? 1 : -1, 0.25 + strength, i ? -0.63 : -0.87).normalize()
      const spin = new T.Quaternion()
      const up = new T.Vector3()
      const inverse = new T.Quaternion()
      const { pulse } = contacts[i]
      const turns = (i ? 2 : 3) + Math.round(strength)
      timeline.to(
        state,
        {
          t: 1,
          duration: 1.21,
          ease: 'none',
          onUpdate() {
            const t = state.t,
              u = 1 - (1 - t) ** 2
            const h =
              t < 0.55
                ? 1.68 * Math.sin((t * pi) / 0.55)
                : t < 0.85
                  ? 0.47 * Math.sin(((t - 0.55) * pi) / 0.3)
                  : 0.116 * Math.sin(((t - 0.85) * pi) / 0.15)
            const wave = (t - 0.55) / 0.31
            pulse.visible = motion() && wave >= 0 && wave < 1
            if (pulse.visible) {
              pulse.position.set((i ? 1 : -1) * 0.95, 0.133, (i ? 1 : -1) * -0.222)
              pulse.scale.setScalar(0.36 + 0.64 * wave)
              pulse.material.opacity = 0.68 * (1 - wave) ** 2
            }
            // Mix the final orientation with whole rotations so even a flick
            // from an arbitrary pose always lands on the engine's rolled face.
            d.quaternion.slerpQuaternions(start, end, u)
            d.quaternion.premultiply(spin.setFromAxisAngle(axis, turns * tau * u))
            // The support height of a rounded cube varies with its rotation.
            up.set(0, 1, 0).applyQuaternion(inverse.copy(d.quaternion).invert())
            const clearance = bevel + (0.44 - bevel) * (Math.abs(up.x) + Math.abs(up.y) + Math.abs(up.z))
            d.position.set(
              (i ? 1 : -1) * (0.575 + 0.38 * Math.sin(pi * t)),
              0.123 + clearance + h * (1 + 0.2 * strength),
              (i ? 1 : -1) * Math.sin(t * tau) * 0.72,
            )
            d.position.addScaledVector(release, Math.max(0, 1 - t / 0.55) ** 2)
            dirty = true
          },
        },
        i * 0.05,
      )
    })
    return timeline
  }
  function walk(p, start, steps) {
    active = p
    sync()
    gsap.killTweensOf(reset)
    const obj = pieces.get(p),
      path = route(start, steps),
      timeline = gsap.timeline({ paused: true })
    const count = path.length - 1
    if (!obj || !count) return timeline.to({}, { duration: 0.01 })
    const group = player
      .slice(1, pcount + 1)
      .filter((q) => q.jail === p.jail && q.position === p.position)
    const [x, z] = seat(p.position, group.indexOf(p), group.length, p.jail)
    const endScale = pieceScale(group.length),
      startScale = obj.scale.x
    const points = path.map((i) => {
      const c = tile(i)
      return new T.Vector3(c.x, 0, c.z)
    })
    points[0].copy(obj.position).setY(0)
    points[count].set(x, 0, z)
    const curve = new T.CatmullRomCurve3(points)
    const flight = ['fenix', 'aguila'].includes(p.avatar)
    const lift =
      {
        sombrero: 0.31,
        dedal: 0.24,
        zapato: 0.28,
        trex: 0.14,
        oso: 0.085,
        gato: 0.21,
        perro: 0.17,
        barco: 0.064,
      }[p.avatar] ?? 0.028
    const state = { v: 0 },
      smooth = (v) => T.MathUtils.smoothstep(v, 0, 1)
    const follow = !motion() || prefs.camera === 2 ? 0 : prefs.camera === 1 ? 0.19 : 1
    const point = new T.Vector3(),
      direction = new T.Vector3()
    let coffee = med && steps > 0 ? path.indexOf(0, 1) : -1
    let step = -1,
      previousYaw = -0.5
    return timeline.to(state, {
      v: 1,
      duration: 0.43 + Math.min(12, count) * 0.178 + Math.max(0, count - 12) * 0.062,
      ease: 'none',
      onUpdate() {
        const v = state.v,
          entry = smooth(v / 0.19),
          exit = smooth((1 - v) / 0.19),
          drive = entry * exit
        const u = T.MathUtils.clamp((v - 0.075) / 0.81, 0, 1)
        // Short acceleration and braking ramps preserve the rhythm across long routes.
        const ramp = (t) => (t < 0.1 ? t * t * 5 : t > 0.9 ? 0.9 - (1 - t) ** 2 * 5 : t - 0.05)
        const travel = ramp(u) / 0.9,
          phase = travel * count
        if (coffee > 0 && phase >= coffee) {
          coffee = -1
          if (motion()) {
            local.event('coffee')
            sound('coffee')
          }
        }
        curve.getPoint(travel, point)
        curve.getTangent(travel, direction)
        const yaw = Math.atan2(-direction.z, direction.x)
        // Unwrap the heading at corners before blending into the rest pose.
        const desired = drive === 0 ? -0.5 : yaw
        const difference = desired - previousYaw
        previousYaw += Math.atan2(Math.sin(difference), Math.cos(difference))
        const rest = exit < 1 ? -0.5 + tau * Math.round((previousYaw + 0.5) / tau) : -0.5
        obj.rotation.y = T.MathUtils.lerp(rest, previousYaw, drive)
        const hop = Math.sin(phase * pi) ** 2
        obj.position.copy(point)
        obj.position.y = 0.065 + drive * (lift * hop + (flight ? 0.49 : 0))
        const scale = T.MathUtils.lerp(v < 0.5 ? startScale : endScale, 0.71, drive)
        const compression = Math.sin(pi * smooth((v - 0.885) / 0.115)) * 0.12
        obj.scale.set(
          scale * (1 + compression * 0.4),
          scale * (1 - compression),
          scale * (1 + compression * 0.4),
        )
        obj.pose(performance.now() / 1000, phase, drive)
        if (Math.floor(phase / 2) !== step && phase < count && motion() && !document.hidden) {
          step = Math.floor(phase / 2)
          Sound.move()
        }
        const cut = smooth(v / 0.32) * smooth((1 - v) / 0.32) * follow
        tracking.weight = cut
        tracking.center.copy(point).addScaledVector(direction, 0.43 * drive)
        tracking.center.y = 0.32
        if (motion() && prefs.quality !== 1 && !low)
          trail.draw(curve, phase, count, p.avatar, drive, obj.position.y)
        dirty = true
      },
    })
  }
  const ray = new T.Raycaster()
  const pointer = new T.Vector2(),
    origin = new T.Vector3(),
    hit = new T.Vector3()
  const grabPlane = new T.Plane(new T.Vector3(0, 1, 0), -0.563)
  const offset = new T.Vector3()
  function pick(e) {
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2),
      camera,
    )
    // Include recessed pips and keep at least a finger-sized target on small screens.
    const picked = ray.intersectObjects(dice, true)[0]?.object
    if (picked) return dice.includes(picked) ? picked : picked.parent
    if (e.pointerType !== 'mouse') {
      for (const d of dice) {
        const pos = d.position.clone().project(camera)
        if (
          Math.hypot(
            e.clientX - r.left - ((pos.x + 1) * r.width) / 2,
            e.clientY - r.top - ((1 - pos.y) * r.height) / 2,
          ) < 26
        )
          return d
      }
    }
    return ray.intersectObjects(surfaces, false)[0]?.object
  }
  canvas.onpointerdown = (e) => {
    if (drag !== null || e.button !== 0 || !e.isPrimary) return
    pointer.set(e.clientX, e.clientY)
    if (!exhibit) {
      if (!playing || GameState.walking) return
      const obj = pick(e)
      if (!dice.includes(obj)) {
        if (obj && document.getElementById('control').offsetWidth) inspect(obj.userData.index)
        return
      }
      if (!canRoll() || !ray.ray.intersectPlane(grabPlane, origin)) return
      impulse = 0
      dice.forEach((d, i) => grabbed[i].copy(d.quaternion))
    }
    e.preventDefault()
    drag = e.pointerId
    canvas.setPointerCapture(drag)
    canvas.style.cursor = 'grabbing'
  }
  canvas.onpointermove = (e) => {
    if (drag === e.pointerId) {
      const dx = e.clientX - pointer.x,
        dy = e.clientY - pointer.y
      pointer.set(e.clientX, e.clientY)
      if (exhibit) {
        spin += dx * 0.026
        return
      }
      const r = canvas.getBoundingClientRect()
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - r.left) / r.width) * 2 - 1,
          1 - ((e.clientY - r.top) / r.height) * 2,
        ),
        camera,
      )
      if (!ray.ray.intersectPlane(grabPlane, hit)) return
      offset.copy(hit).sub(origin)
      // Soft bounds keep both dice inside the tray and away from the card decks.
      offset.set(0.86 * Math.tanh(offset.x / 0.86), 0, 1.05 * Math.tanh(offset.z / 1.05))
      impulse = Math.min(1, impulse + Math.hypot(dx, dy) / Math.min(145, r.width * 0.33))
      dice.forEach((d, i) => {
        d.position.set(
          (i ? 1 : -1) * (0.575 + 0.1 * impulse) + offset.x,
          0.94 + impulse * 0.41,
          offset.z,
        )
        d.rotateOnWorldAxis(xAxis, dy * 0.019)
        d.rotateOnWorldAxis(zAxis, -dx * 0.019)
      })
      dirty = true
    } else if (!exhibit && drag === null && playing && e.pointerType === 'mouse') {
      const obj = pick(e)
      hover(obj?.userData.index)
      canvas.style.cursor = dice.includes(obj) && canRoll() ? 'grab' : obj ? 'pointer' : 'default'
    }
  }
  const xAxis = new T.Vector3(1, 0, 0),
    zAxis = new T.Vector3(0, 0, 1)
  canvas.onpointerleave = () => hover(null)
  function canRoll() {
    return (
      player[turn]?.human &&
      document.getElementById('nextbutton').offsetWidth &&
      !GameState.walking &&
      !GameState.turnLocked &&
      !GameState.pendingBuyDecision &&
      [t('ui.rollDice'), t('ui.rollAgain')].includes(document.getElementById('nextbutton').value)
    )
  }
  canvas.onpointerup = (e) => {
    if (drag !== e.pointerId) return
    drag = null
    canvas.style.cursor = ''
    if (exhibit) return
    const btn = document.getElementById('nextbutton')
    if (canRoll()) btn.click()
    else cancelGrab()
  }
  function cancelGrab() {
    canvas.style.cursor = ''
    drag = null
    impulse = 0
    if (!exhibit)
      dice.forEach((d, i) => {
        d.position.set(i ? 0.575 : -0.575, 0.563, 0)
        d.quaternion.copy(grabbed[i])
      })
    dirty = true
  }
  canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
    if (drag === e.pointerId) cancelGrab()
  }
  function blur() {
    if (drag !== null) cancelGrab()
  }
  window.addEventListener('blur', blur)
  function contextLost(e) {
    e.preventDefault()
    fail(new Error('WebGL context lost'))
  }
  canvas.addEventListener('webglcontextlost', contextLost)
  const observer = new ResizeObserver(refresh)
  observer.observe(host)
  refresh()
  frame = requestAnimationFrame(tick)
  return {
    refresh,
    preview,
    demo(value) {
      demo = value
    },
    rotate(direction) {
      spin += (direction * pi) / 4
    },
    reset,
    event,
    roll,
    walk,
    select(i) {
      const { x, z } = tile(i)
      moveCamera(x * 0.42, z * 0.42, 1.4)
      hover(i)
      gsap.killTweensOf([reset, clearHover])
      gsap.delayedCall(1.4, reset)
      gsap.delayedCall(1.4, clearHover)
    },
    invalidate() {
      dirty = true
    },
    start() {
      playing = true
      refresh()
      sync()
      if (motion() && !prefs.camera)
        gsap.fromTo(intro, { progress: 0 }, { progress: 1, duration: 1.24, ease: 'power3.out' })
    },
    finish() {
      active = null
      tracking.weight = 0
      contacts.forEach(({ pulse }) => (pulse.visible = false))
      trail.clear()
      dirty = true
      reset()
    },
    dispose() {
      if (disposed) return
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      canvas.removeEventListener('webglcontextlost', contextLost)
      window.removeEventListener('blur', blur)
      gsap.killTweensOf([target, reset, clearHover, spark, intro])
      lots.forEach((lot) => {
        gsap.killTweensOf(lot.position)
        if (lot.userData.house) gsap.killTweensOf(lot.userData.house.scale)
      })
      decks.forEach((deck) => {
        gsap.killTweensOf(deck.position)
        gsap.killTweensOf(deck.rotation)
      })
      pieces.forEach((obj) => gsap.killTweensOf(obj.scale))
      const resources = new Set()
      const clear = (o) => {
        if (o.isInstancedMesh) o.dispose()
        if (o.geometry) resources.add(o.geometry)
        for (const material of [].concat(o.material || [])) {
          if (material.map) resources.add(material.map)
          resources.add(material)
        }
      }
      scene.traverse(clear)
      showcase.traverse(clear)
      cache.forEach((model) => model.traverse(clear))
      resources.forEach((resource) => resource.dispose())
      sun.shadow.dispose()
      cache.clear()
      pieces.clear()
      studio.dispose()
      renderer.dispose()
      canvas.remove()
    },
  }
}
