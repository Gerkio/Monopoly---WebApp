import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 4320 } })
const root = server.resolvedUrls.local[0]
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, locale: 'es-CO' })
  page.setDefaultTimeout(14000)
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e)
    console.log(e)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 250))
      errors.push(m.text())
    }
  })
  const shot = (name) =>
    page.screenshot({ path: 'tools/snapshots/medellin-' + name + '.jpg', quality: 91 })
  await page.goto(root + '?edition=classic')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await page.click('#ct-hero .ct-primary')
  await page.context().setOffline(true)
  await page.selectOption('#edition-select', 'medellin')
  await page.waitForURL('**/?edition=medellin')
  await page.waitForSelector('.ct-steps .ct-primary')
  assert.deepEqual(
    await page.evaluate(() => [
      City.active,
      GameConfig.edition,
      square[1].name,
      square[39].name,
      t('source.cc'),
    ]),
    [true, 'medellin', 'La Placita', 'Milla de Oro', 'La vaca'],
  )
  await page.click('.ct-steps .ct-primary')
  await page.selectOption('#playernumber', '8')
  await page.click('.ct-steps .ct-primary')
  await page.click('#start-game-btn')
  await page.waitForSelector('#nextbutton')
  await page.evaluate(() => {
    GameConfig.autoRollMs = 0
    __cancelAutoRoll()
  })
  await page.waitForTimeout(2500)
  await shot('board')
  await page.evaluate(() => {
    player[1].position = 36
    chanceCards.deck[0] = 4
    communityChestCards.deck[0] = 6
    land()
  })
  await page.waitForSelector('#popupclose')
  await page.waitForTimeout(900)
  assert.match(await page.innerText('#popuptext'), /Devolvete/)
  await shot('card')
  await page.click('#popupclose')
  await page.waitForFunction(() => document.querySelector('#popuptext')?.textContent.includes('camello'))
  await page.click('#popupclose')
  assert.deepEqual(await page.evaluate(() => [player[1].position, player[1].money]), [33, 1600])
  await page.evaluate(() => {
    advance(0)
  })
  await page.waitForFunction(() => !GameState.walking)
  assert.equal(await page.evaluate(() => player[1].money), 1800)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(500)
  await shot('phone')
  await page.evaluate(() => {
    for (const i of [1, 3]) square[i].owner = 1
    City.event('purchase', player[1], 3)
  })
  await page.waitForTimeout(660)
  await shot('flowers')
  const notification = await page.locator('.ct-group-toast').boundingBox()
  assert.ok(notification && notification.height < 65)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.context().setOffline(false)
  await page.evaluate(() => {
    localStorage.setItem('monopoly:lang', 'en')
    localStorage.setItem(
      'monopoly:city:v1',
      JSON.stringify({ version: 1, xp: 2500, prefs: { sky: 2, quality: 3 } }),
    )
  })
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(root)
  await page.waitForSelector('#ct-hero .ct-primary')
  await page.waitForTimeout(920)
  await shot('night')
  assert.match(await page.evaluate(() => t('chance.4')), /Wrong block/)
  await page.goto(root + '?edition=medellin&light=1')
  await page.waitForFunction(() => document.getElementById('cell39name')?.textContent === 'Milla de Oro')
  assert.equal(await page.locator('.ct-board').count(), 0)
  assert.deepEqual(errors, [])
  console.log('Medellín passed')
} finally {
  await browser.close()
  await server.close()
}
