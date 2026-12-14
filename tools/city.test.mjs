import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Euler } from 'three'
import { tile, seat, faces, rotations, route } from '../src/layout.mjs'
import { session, parseProfile, level } from '../src/progress.mjs'
import { token, building, district } from '../src/models.js'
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
