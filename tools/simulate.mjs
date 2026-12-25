// Headless rules simulation. Drive the real AI and engine, replacing visual
// delays, popup acknowledgements and the scheduler with a deterministic queue.
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage()
  let baseline
  for (const edition of ['classic', 'nyc', 'medellin']) {
    await page.goto(pathToFileURL('index.html').href + '?edition=' + edition)
    assert.equal(await page.evaluate(() => GameConfig.edition), edition)
    const results = await page.evaluate(() => {
      const noop = () => {}
      const results = { completed: 0, turns: 0, limit: [], stalled: [] }
      for (const key of [
        'updateMoney',
        'updateOwned',
        'updatePosition',
        'updateDice',
        'addAlert',
        '__playGameIntro',
        '__startTour',
        '__showVictory',
        '__animateEliminate',
        '__armAutoRoll',
        '__cellEventFx',
        '__pulsePurchasedCell',
        '__floatMoneyDelta',
        '__zoomPulse',
        '__shake',
        '__showTurnBanner',
        '__flashBoardTurn',
        '__animateRentFlight',
        '__flashDeck',
        '__burstConfetti',
        '__applyPopupCardOnce',
        '__updateBuildings',
        '__updateMortgagedVisual',
        '__haptic',
        '__setRollPulse',
        '__snapTokenToPosition',
      ])
        window[key] = noop
      UI.toast = UI.$show = UI.$hide = noop
      Sound.setMuted(true)
      const tasks = []
      window.setTimeout = (cb, ms) => {
        if (!ms) tasks.push(cb)
      }
      window.popup = (html, fn) => {
        if (typeof fn === 'function') tasks.push(fn)
      }
      window.__walkPlayerSteps = (slot, start, n, done) => tasks.push(done)
      const onTurn = window.play
      window.play = () => {
        results.turns++
        onTurn()
      }
      document.getElementById('rule-no-auctions').checked = true
      document.getElementById('playernumber').value = '2'
      GameConfig.startingCash = 1000
      for (let run = 1; run <= 50; run++) {
        let seed = run
        Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
        tasks.length = 0
        player = Array.from({ length: 9 }, (_, i) => Object.assign(new Player('', ''), { index: i }))
        for (let i = 1; i <= 2; i++)
          document.getElementById('player' + i + 'ai').value = String(1 + ((run + i) % 3))
        GameState.walking = GameState.turnLocked = GameState.pendingBuyDecision = false
        game = new Game()
        const next = game.next
        game.next = () => tasks.push(next)
        const start = results.turns
        setup()
        let budget = 12000
        while (pcount > 1 && tasks.length && results.turns - start < 1000 && budget-- > 0) {
          tasks.shift()()
          for (const p of player.slice(1, pcount + 1)) {
            if (!Number.isFinite(p.money) || p.position < 0 || p.position >= 40)
              throw Error('Invalid player in run ' + run)
          }
        }
        if (pcount === 1) results.completed++
        else if (results.turns - start >= 1000) results.limit.push(run)
        else results.stalled.push(run)
      }
      return results
    })
    if (edition === 'classic') baseline = results
    if (edition === 'medellin') assert.deepEqual(results, baseline)
    console.log(edition, results)
    assert.deepEqual(results.stalled, [])
    assert.ok(results.turns >= 1000)
  }
} finally {
  await browser.close()
}
