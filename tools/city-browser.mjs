import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 4317 } })
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const url = server.resolvedUrls.local[0]
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, locale: 'es-CO' })
  page.setDefaultTimeout(12000)
  page.on('requestfailed', (r) => console.log(r.url(), r.failure().errorText))
  page.on('pageerror', (e) => {
    errors.push(e)
    console.error(e)
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 800))
    if (['warning', 'error'].includes(msg.type())) console.log(msg.text().slice(0, 230))
  })
  const shot = async (name) => page.screenshot({ path: 'tools/snapshots/' + name + '.jpg', quality: 80 })
  await page.goto(url)
  await page.waitForTimeout(900)
  await shot('menu')
  await page.click('.ct-gallery')
  await page.waitForSelector('.ct-display canvas')
  await page.waitForTimeout(440)
  await shot('gallery')
  const models = await page
    .locator('.ct-showroom option')
    .evaluateAll((options) => options.map((o) => ({ name: o.value, label: o.textContent })))
  assert.equal(models.length, 15)
  await page.click('.ct-showroom .ct-switch:last-child button:nth-child(2)')
  for (const model of models) {
    await page.selectOption('.ct-showroom select', model.name)
    const shot = await page
      .locator('.ct-display')
      .screenshot({ path: 'tools/snapshots/' + model.name + '.png' })
    model.src = 'data:image/png;base64,' + shot.toString('base64')
  }
  const proof = await browser.newPage({ viewport: { width: 1250, height: 900 } })
  await proof.setContent(
    '<style>body{margin:0;background:#0c192b;color:#e0ebff;font:600 16px Arial;display:grid;grid-template-columns:repeat(5,1fr)}figure{text-align:center;margin:0;height:300px}img{display:block;width:250px;margin-bottom:11px}</style>' +
      models
        .map((m) => '<figure><img src="' + m.src + '"><figcaption>' + m.label + '</figcaption></figure>')
        .join(''),
  )
  await proof.screenshot({ path: 'tools/snapshots/collection.png' })
  await proof.close()
  await page.keyboard.press('Escape')
  await page.waitForSelector('.ct-board canvas')
  assert.ok(await page.evaluate(() => window.City?.active))
  await page.click('#ct-hero .ct-primary')
  await shot('setup')
  await page.click('.ct-steps .ct-primary')
  await shot('players')
  await page.click('#player1input .setup-player-preview')
  await page.waitForSelector('.player-customizer-preview canvas')
  await page.waitForTimeout(350)
  await shot('custom')
  await page.click('.player-customizer-done')
  await page.selectOption('#playernumber', '2')
  await page.click('.ct-steps .ct-primary')
  await shot('rules')
  await page.click('#start-game-btn')
  await page.waitForTimeout(2350)
  await shot('game')
  await page.evaluate(() => {
    window.calls = 0
    const original = game.rollDice
    game.rollDice = () => {
      calls++
      original()
    }
    game.getDie = (i) => (i === 1 ? 1 : 2)
  })
  const desktop = await page.locator('.ct-board canvas').boundingBox()
  await page.mouse.move(desktop.x + desktop.width * 0.46, desktop.y + desktop.height * 0.49)
  await page.mouse.down()
  await page.mouse.move(desktop.x + desktop.width * 0.56, desktop.y + desktop.height * 0.58, {
    steps: 6,
  })
  await page.mouse.up()
  await page.evaluate(() => {
    game.next()
    roll()
  })
  await page.waitForFunction(() => player[turn].position === 3)
  await page.waitForTimeout(412)
  await shot('tracking')
  await page.waitForFunction(() => window.calls === 1 && !GameState.walking)
  await shot('rolled')
  assert.deepEqual(
    await page.evaluate(() => [player[turn].position, GameState.pendingBuyDecision, window.calls]),
    [3, true, 1],
  )
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(400)
  await shot('mobile')
  await page.click('#buybtn-landed')
  assert.deepEqual(
    await page.evaluate(() => [square[3].owner, player[1].money, GameState.pendingBuyDecision]),
    [1, 1440, false],
  )
  await page.click('#manage-menu-item')
  await page.waitForSelector('#propertycheckbox3')
  await shot('manage')
  await page.click('#buy-menu-item')
  await page.click('#nextbutton')
  await page.waitForTimeout(500)
  const board = await page.locator('.ct-board canvas').boundingBox()
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  const touch = (type, x, y) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: x == null ? [] : [{ x: board.x + board.width * x, y: board.y + board.height * y }],
    })
  await touch('touchStart', 0.5, 0.5)
  await touch('touchMove', 0.62, 0.62)
  await touch('touchCancel')
  assert.equal(await page.evaluate(() => calls), 1)
  await touch('touchStart', 0.46, 0.49)
  await touch('touchMove', 0.51, 0.53)
  await touch('touchMove', 0.63, 0.6)
  await page.waitForTimeout(160)
  await shot('touch-grab')
  await touch('touchEnd')
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false })
  await page.waitForFunction(() => calls === 2 && !GameState.walking)
  assert.deepEqual(await page.evaluate(() => [player[1].money, player[2].money]), [1444, 1496])
  await page.evaluate(() => {
    player[turn].position = 6
    land()
  })
  await page.click('#auctionbtn-landed')
  await page.waitForSelector('#bid')
  await page.waitForTimeout(400)
  await shot('auction')
  await page.click('.ct-increments button:nth-child(2)')
  assert.equal(await page.inputValue('#bid'), '10')
  await page.click('.auction-btn-bid')
  await page.click('.auction-btn-pass')
  await page.waitForFunction(() => square[6].owner !== 0)
  await page.evaluate(() => {
    turn = 2
    player[2].money = -500
    player[2].creditor = 0
    game.bankruptcy()
  })
  await page.waitForSelector('#victory-overlay')
  await page.waitForTimeout(1300)
  await shot('won')
  await page.locator('#victory-overlay .ct-btn').first().click()
  await page.waitForSelector('.ct-graph')
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage.getItem('monopoly:city:v1')).totals.games),
    1,
  )
  await page.reload()
  await page.waitForTimeout(500)
  await shot('phone-home')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.context().setOffline(true)
  await page.click('#ct-hero .ct-primary')
  await page.selectOption('#edition-select', 'nyc')
  await page.waitForURL('**/?edition=nyc')
  assert.equal(await page.evaluate(() => City.active && GameConfig.edition), 'nyc')
  await page.click('.ct-steps .ct-primary')
  await page.selectOption('#playernumber', '8')
  await page.click('.ct-steps .ct-primary')
  await page.click('#start-game-btn')
  await page.waitForSelector('#nextbutton')
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.waitForTimeout(2400)
  await shot('new-york')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.evaluate(() => {
    GameConfig.autoRollMs = 0
    __cancelAutoRoll()
    for (const i of [1, 3]) square[i].owner = 1
    for (let j = 0; j < 4; j++) for (const i of [1, 3]) buyHouse(i)
    buyHouse(1)
  })
  assert.equal(await page.evaluate(() => square[1].hotel), 1)
  await page.click('#trade-menu-item')
  await page.waitForSelector('#trade')
  await shot('trade')
  await page.click('#canceltradebutton')
  await page.click('#ct-display')
  await page.locator('dialog select').nth(2).selectOption('3')
  await page.keyboard.press('Escape')
  await page.evaluate(() => {
    player[1].position = 36
    chanceCards.deck[0] = 4
    communityChestCards.deck[0] = 6
    land()
  })
  await page.click('#popupclose')
  await page.waitForFunction(() =>
    document.querySelector('#popuptext img')?.src.includes('community_chest'),
  )
  await page.waitForTimeout(1600)
  await shot('card')
  await page.click('#popupclose')
  assert.equal(await page.evaluate(() => player[1].position), 33)
  await page.waitForTimeout(900)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [width, height] of [
    [360, 800],
    [390, 844],
    [430, 932],
    [768, 1024],
    [844, 390],
    [1280, 720],
    [1366, 768],
    [1920, 1080],
    [2560, 1440],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(230)
    for (const selector of ['.ct-board canvas', '#nextbutton', '#ct-display']) {
      const r = await page.locator(selector).boundingBox()
      assert.ok(
        r &&
          r.width > 30 &&
          r.height > 30 &&
          r.x >= -1 &&
          r.y >= -1 &&
          r.x + r.width <= width + 1 &&
          r.y + r.height <= height + 1,
        selector + ' outside ' + width + 'x' + height + ' ' + JSON.stringify(r),
      )
    }
    await shot('table-' + width)
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1366, height: 768 })
  await shot('nyc')
  await page.click('#ct-display')
  await page.locator('dialog select').nth(2).selectOption('1')
  await page.keyboard.press('Escape')
  await page.evaluate(() => {
    player[1].position = 0
    game.getDie = (i) => i
    roll()
    document
      .querySelector('.ct-board canvas')
      .dispatchEvent(new Event('webglcontextlost', { cancelable: true }))
  })
  await page.waitForFunction(() => !City.active && !GameState.walking)
  assert.equal(await page.locator('.ct-modal, .ct-board, .ct-nav, #ct-filter').count(), 0)
  assert.equal(await page.evaluate(() => player[1].position), 3)
  await page.context().setOffline(false)
  await page.evaluate(() => {
    localStorage.setItem(
      'monopoly:city:v1',
      JSON.stringify({ version: 1, xp: 2500, prefs: { sky: 2, quality: 4 } }),
    )
  })
  await page.setViewportSize({ width: 980, height: 680 })
  await page.goto(url)
  await page.waitForTimeout(1000)
  await shot('night')
  assert.ok(await page.evaluate(() => City.active))
  await page.goto(url + '?light=1')
  assert.equal(await page.locator('.ct-board').count(), 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
