import { valley, valleyMotion, paisaBuilding, paisaStreet } from './../src/medellin.js'
import { Scene } from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { die } from '../src/dice.js'
import { Vector3, Euler, Raycaster } from 'three'
import { tile, seat, faces, rotations, route } from '../src/layout.mjs'
import { session, parseProfile, level } from '../src/progress.mjs'
import { token, building, district, circuit } from '../src/models.js'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
test('40 tiles, eight seats, both directions and all sums', () => {
  const centers = new Set()
  for (let i = 0; i < 40; i++) {
    centers.add(JSON.stringify(tile(i)))
    assert.equal(new Set(Array.from({ length: 8 }, (_, j) => seat(i, j, 8).join(','))).size, 8)
    for (let n = -39; n < 40; n++) assert.equal(route(i, n).at(-1), (i + n + 40) % 40)
  }
  assert.equal(centers.size, 40)
})
test('all 36 dice pairs finish with the rolled face on top', () => {
  const axis = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ]
  for (const a of faces)
    for (const b of faces)
      for (const n of [a, b]) {
        const [x, z] = rotations[n]
        const normal = new Vector3(...axis[faces.indexOf(n)]).applyEuler(
          new Euler((x * Math.PI) / 2, 0, (z * Math.PI) / 2),
        )
        assert.ok(normal.y > 0.9999)
      }
})
test('profiles validate unlocks and ignore malformed settings', () => {
  assert.throws(() => parseProfile({ version: 2 }))
  const data = parseProfile({ version: 1, xp: 249, prefs: { sky: 2, fx: 200, dice: 1 } })
  assert.equal(data.prefs.sky, 0)
  assert.equal(data.prefs.fx, 4)
  assert.equal(data.prefs.dice, 0)
  assert.equal(level(250), 2)
  assert.equal(level(2250), 10)
})
test('human events, reward limits, bot wins and repeat finish', () => {
  const h = { human: true, money: 1500 },
    b = { human: false, money: 100 }
  const profile = parseProfile({ version: 1, xp: 0 })
  const game = session(profile, [h, b], 'classic', false)
  globalThis.square = []
  for (let i = 0; i < 10; i++) game.event('auction', b, 2)
  assert.equal(profile.xp, 0)
  for (let i = 0; i < 10; i++) game.event('auction', h, 2)
  assert.equal(profile.xp, 75)
  game.event('win', b)
  game.event('win', b)
  assert.equal(profile.xp, 175)
  assert.equal(profile.totals.games, 1)
})
test('15 models, both city themes and development levels have finite geometry', () => {
  const ids = [
    ...readFileSync('monopoly.js', 'utf8').matchAll(/id: '(\w+)',\s+label: .*?file: 'images/g),
  ].map((m) => m[1])
  assert.equal(ids.length, 15)
  const meshes = []
  for (const detail of [false, true]) {
    const animations = new Set()
    for (const id of ids) {
      const piece = token(id, 'red', detail ? 2 : 0, detail)
      piece.traverse((part) => {
        for (const attr of Object.values(part.geometry.attributes))
          assert.ok(attr.array.every(Number.isFinite), id + ' ' + part.name)
      })
      function sample(phase, drive, mood) {
        piece.pose(0.43, phase, drive, mood)
        piece.updateMatrixWorld(true)
        const values = []
        piece.traverse((part) => values.push(...part.matrixWorld.elements))
        assert.ok(values.every(Number.isFinite), id)
        return values.join(',')
      }
      const idle = sample(0, 0, 0),
        moving = sample(0.37, 1, 0)
      assert.notEqual(idle, moving, id)
      assert.notEqual(sample(0, 0, -1), sample(0, 0, 1), id)
      assert.equal(sample(0, 0, 0), idle, id)
      animations.add(moving)
      piece.dispose()
    }
    assert.equal(animations.size, 15)
  }
  for (const ny of [true, false]) {
    meshes.push(district(ny))
    for (let i = 1; i <= 5; i++) meshes.push(building(i, ny))
  }
  for (const mesh of meshes) assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
})
test('hotel adds five construction costs to player and AI valuations', () => {
  const square = Array.from({ length: 40 }, () => ({ owner: 0 }))
  square[1] = { price: 60, houseprice: 50, owner: 1, hotel: 1, house: 5 }
  const ctx = { player: [null, { money: 100 }], square, window: {} }
  runInNewContext(readFileSync('render.js', 'utf8'), ctx)
  assert.equal(ctx.__computeNetWorth(1), 410)
  runInNewContext(
    readFileSync('ai.js', 'utf8').replace(
      'window.AITest',
      'globalThis.__aiNetWorth=__aiNetWorth; window.AITest',
    ),
    ctx,
  )
  assert.equal(ctx.__aiNetWorth(1), 410)
  const worker = { self: {} }
  runInNewContext(readFileSync('ai-worker.js', 'utf8'), worker)
  assert.equal(worker.netWorth({ players: [{ idx: 1, money: 100 }], squares: square }, 1), 410)
})

test('road sections meet at the same point with continuous tangents', () => {
  for (const radius of [3.77, 4.13, 4.273, 4.475]) {
    const { curves } = circuit(radius)
    curves.forEach((segment, i) => {
      const next = curves[(i + 1) % curves.length]
      assert.ok(segment.getPoint(1).distanceTo(next.getPoint(0)) < 1e-6)
      assert.ok(segment.getTangent(1).dot(next.getTangent(0)) > 0.99999)
    })
  }
})
test('die has recessed dots on all six faces and no holes or raised pips', () => {
  const d = die()
  for (let n = 1; n <= 6; n++) {
    const [x, z] = rotations[n]
    d.rotation.set((x * Math.PI) / 2, 0, (z * Math.PI) / 2)
    d.updateMatrixWorld()
    let count = 0
    for (const a of [-0.211, 0, 0.211])
      for (const b of [-0.211, 0, 0.211]) {
        const [hit] = new Raycaster(new Vector3(a, 2, b), new Vector3(0, -1, 0)).intersectObject(d)
        assert.ok(hit && hit.point.y > 0.4 && hit.point.y < 0.441)
        if (hit.point.y < 0.42) count++
      }
    assert.equal(count, n)
  }
})

test('Medellin keeps the classic actions and has localized text for every card and tile', () => {
  const ctx = { GameConfig: {} }
  ctx.window = ctx
  ctx.t = (key) => ctx.GameConfig.strings.es[key]
  const loadFile = (name) => runInNewContext(readFileSync(name + '.js', 'utf8'), ctx)
  loadFile('edition-common')
  loadFile('classicedition')
  const actions = [...ctx.communityChestCards, ...ctx.chanceCards].map((c) => c.action)
  const values = () =>
    JSON.stringify(
      ctx.square.map((s) => [
        s.price,
        s.groupNumber,
        s.baserent,
        s.rent1,
        s.rent2,
        s.rent3,
        s.rent4,
        s.rent5,
        s.houseprice,
      ]),
    )
  const classic = values()
  loadFile('medellinedition')
  assert.equal(values(), classic)
  assert.equal(ctx.square.length, 40)
  assert.equal(ctx.square[24].name, 'La 33')
  assert.equal(ctx.square[15].name, 'Tranvía')
  const cards = [...ctx.communityChestCards, ...ctx.chanceCards]
  assert.equal(cards.length, 32)
  cards.forEach((card, i) => {
    assert.equal(card.action, actions[i])
    assert.ok(card.text.length > 10)
    assert.ok(ctx.GameConfig.strings.en[(i < 16 ? 'cc.' : 'chance.') + (i % 16)].length > 10)
  })
})
test('Medellin vehicles move, freeze and keep finite transforms', () => {
  const scene = new Scene()
  const local = valleyMotion(scene)
  scene.add(valley(), ...[0, 5, 15, 25, 35].map(paisaStreet), ...[1, 2, 3, 4, 5].map(paisaBuilding))
  for (const o of scene.children) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
  const frame = (time, motion) => {
    local.tick(time, motion, () => {})
    scene.updateMatrixWorld(true)
    return scene.children.slice(0, 3).map((o) => o.position.x)
  }
  assert.notDeepEqual(frame(0, true), frame(1500, true))
  assert.deepEqual(frame(0, false), frame(2000, false))
})
test('Medellin victory preserves the two original edition achievement', () => {
  const h = { money: 1500, human: true },
    p = parseProfile({ version: 1, xp: 0, totals: { nyc: 1 } })
  session(p, [h], 'medellin', false).event('win', h)
  assert.equal(p.totals.medellin, 1)
  assert.equal(p.totals.nyc, 1)
  assert.equal(p.badges[6], undefined)
})
test('i18n falls back to GameConfig.strings.en for edition-only keys', () => {
  const ctx = {
    GameConfig: { strings: { es: {}, en: { 'med.only': 'Only EN {x}' } } },
    localStorage: { getItem: () => 'es', setItem: () => {} },
    document: {
      documentElement: { lang: '' },
      body: { setAttribute: () => {} },
      querySelector: () => null,
      querySelectorAll: () => [],
    },
  }
  ctx.window = ctx
  runInNewContext(readFileSync('i18n.js', 'utf8'), ctx)
  ctx.I18N.set('es')
  assert.equal(ctx.t('med.only', { x: 42 }), 'Only EN 42')
})
test('Medellin includes localized popup.needForProperty and alert.doubleGo', () => {
  const ctx = { GameConfig: {} }
  ctx.window = ctx
  const loadFile = (name) => runInNewContext(readFileSync(name + '.js', 'utf8'), ctx)
  loadFile('edition-common')
  loadFile('classicedition')
  loadFile('medellinedition')
  assert.ok(ctx.GameConfig.strings.es['popup.needForProperty']?.includes('{place}'))
  assert.ok(ctx.GameConfig.strings.es['alert.doubleGo']?.includes('$400'))
})
test('valleyMotion chimes only on sequential station advance and tracks active bursts', () => {
  const scene = new Scene()
  const local = valleyMotion(scene)
  const chimes = []
  const chime = (name) => chimes.push(name)
  // Step period: PI / 0.39 s ~= 8055 ms; first stop transitions around t = 4028 ms.
  local.tick(0, true, chime) // station = 0
  assert.equal(chimes.length, 0)
  assert.equal(local.active(), false)
  local.tick(4500, true, chime) // station = 1 (sequential)
  assert.deepEqual(chimes, ['metro'])
  local.tick(30000, true, chime) // large jump (background tab return)
  assert.deepEqual(chimes, ['metro'])
  local.event('flowers')
  local.tick(performance.now() + 100, true, chime)
  assert.equal(local.active(), true)
})
