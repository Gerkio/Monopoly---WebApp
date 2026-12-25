const key = 'monopoly:city:v1'
export const options = {
  quality: [1, 1, 1, 1, 1],
  camera: [1, 1, 1],
  speed: [1, 1, 1, 1],
  bots: [1, 1],
  sky: [1, 4, 8],
  finish: [1, 3, 7],
  dice: [1, 2, 5, 9],
  coins: [1, 6],
  finale: [1, 10],
  music: [1, 1, 1, 1, 1],
  fx: [1, 1, 1, 1, 1],
  ambient: [1, 1, 1, 1, 1],
  ui: [1, 1, 1, 1, 1],
}
export const level = (xp) => Math.min(10, 1 + Math.floor(xp / 250))
export function parseProfile(data) {
  if (!data || data.version !== 1 || !Number.isSafeInteger(data.xp) || data.xp < 0)
    throw Error('version')
  const prefs = {},
    totals = {},
    badges = {}
  for (const [k, values] of Object.entries(options)) {
    const n = data.prefs?.[k]
    prefs[k] =
      Number.isInteger(n) && values[n] <= level(data.xp)
        ? n
        : ['music', 'fx'].includes(k)
          ? 4
          : ['speed', 'ambient', 'ui'].includes(k)
            ? 1
            : 0
  }
  for (const k of [
    'games',
    'win',
    'auction',
    'trade',
    'purchase',
    'hotel',
    'group',
    'classic',
    'nyc',
    'medellin',
  ]) {
    const n = data.totals?.[k]
    totals[k] = Number.isSafeInteger(n) && n >= 0 ? n : 0
  }
  for (let i = 0; i < 10; i++) {
    const d = data.badges?.[i]
    if (typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d)) badges[i] = d
  }
  return { version: 1, xp: data.xp, prefs, totals, badges }
}
export function load() {
  try {
    return parseProfile(JSON.parse(localStorage.getItem(key)))
  } catch {
    return parseProfile({ version: 1, xp: 0 })
  }
}
export function save(data) {
  try {
    localStorage.setItem(key, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
export function session(profile, roster, edition, hard) {
  const records = new Map(
    roster.map((p, i) => [
      p,
      {
        id: i + 1,
        p,
        bought: 0,
        houses: 0,
        auctions: 0,
        trades: 0,
        paid: 0,
        received: 0,
        jail: 0,
        history: [],
        debt: false,
        earned: 0,
        spent: 0,
        cash: p.money,
      },
    ]),
  )
  const start = Date.now(),
    limits = {},
    groups = new Set()
  let finished = false,
    round = 0,
    gained = 0
  function award(k, n) {
    if ((limits[k] || 0) >= 5) return
    limits[k] = (limits[k] || 0) + 1
    profile.xp += n
    gained += n
  }
  function badge(i) {
    profile.badges[i] ??= new Date().toISOString().slice(0, 10)
  }
  function balance() {
    for (const [p, r] of records) {
      if (p.money < 0) r.debt = true
      if (p.money >= 0 && p.human && r.debt) badge(9)
      const d = p.money - r.cash
      if (d > 0) r.earned += d
      else r.spent -= d
      r.cash = p.money
    }
  }
  function event(type, p, n, q) {
    if (finished || !records.has(p)) return
    const r = records.get(p),
      t = profile.totals
    balance()
    if (type === 'turn') {
      if (p.index === 1) {
        round++
        for (const [a, row] of records) row.history.push(a.bankrupt ? 0 : __computeNetWorth(a.index))
      }
      if (p.jail) r.jail++
    }
    if (type === 'purchase' || type === 'auction') {
      r.bought++
      if (type === 'auction') r.auctions++
      if (p.human) {
        t.purchase++
        badge(0)
        if (type === 'auction') {
          award('auction', 15)
          if (++t.auction >= 5) badge(3)
        }
      }
    }
    if (type === 'trade') {
      r.trades++
      records.get(q).trades++
      if (p.human || q.human) {
        award(type, 20)
        if (++t.trade >= 10) badge(4)
      }
    }
    if (['purchase', 'auction', 'trade'].includes(type)) {
      for (const a of [p, q])
        if (a?.human)
          for (const sq of square.slice(0, 40)) {
            const id = records.get(a).id + '-' + sq.groupNumber
            if (!groups.has(id) && __completesColorGroupNow(sq, a.index)) {
              groups.add(id)
              award('group', 30)
              badge(1)
              t.group++
            }
          }
    }
    if (type === 'build') {
      r.houses++
      if (p.human && square[n].hotel) {
        t.hotel++
        award('hotel', 40)
        badge(2)
      }
    }
    if (type === 'rent') {
      r.paid += n
      records.get(q).received += n
      if (q.human && n >= 500) badge(8)
    }
    if (type === 'win') {
      finished = true
      if (roster.some((x) => x.human)) {
        t.games++
        award('game', 100)
      }
      if (p.human) {
        t.win++
        t[edition]++
        award('win', 150)
        badge(5)
        if (t.classic && t.nyc) badge(6)
        if (hard) badge(7)
      }
    }
    save(profile)
  }
  return {
    event,
    balance,
    records,
    start,
    get round() {
      return round
    },
    get gained() {
      return gained
    },
  }
}
