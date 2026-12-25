import '@fontsource-variable/inter/index.css'
import '@fontsource-variable/sora/index.css'
import './city.css'
import { createBoard } from './board.js'
import { cityAudio } from './audio.js'
import { options, level, parseProfile, load, save, session } from './progress.mjs'
const $ = (id) => document.getElementById(id)
const tr = (es, en) => (I18N.get() === 'es' ? es : en)
const make = (tag, parent, cls, text) => {
  const el = document.createElement(tag)
  el.className = cls
  if (text != null) el.textContent = text
  parent.append(el)
  return el
}
function button(parent, text, click, cls = 'ct-btn') {
  const el = make('button', parent, cls, text)
  el.type = 'button'
  el.onclick = click
  return el
}
const profile = load(),
  prefs = profile.prefs
const body = document.body
let board,
  host,
  nav,
  dialog,
  match,
  action,
  menu,
  audio,
  step = 0,
  dispatchId = 0
const api = {
  active: false,
  start() {
    if (!api.active) return
    try {
      const people = player.slice(1, pcount + 1)
      match = session(
        profile,
        people,
        GameConfig.edition,
        people.some((p) => !p.human && $('player' + p.index + 'ai').value === '3'),
      )
      board.start()
      labels()
    } catch (e) {
      fallback(e)
    }
  },
  balance() {
    match?.balance()
    board?.invalidate()
  },
  assets() {
    if (!api.active) return
    const filter = $('ct-filter')
    const rows = [...$('owned').querySelectorAll('[data-property-index]')]
    filter.hidden = !rows.length
    if (!rows.length) return
    rows.sort(
      (a, b) =>
        square[a.dataset.propertyIndex].groupNumber - square[b.dataset.propertyIndex].groupNumber,
    )
    const parent = rows[0].parentNode
    for (const row of rows) {
      const s = square[row.dataset.propertyIndex]
      const visible =
        filter.value === 'all' || (filter.value === 'mortgage' ? s.mortgage : s.house > 0)
      row.hidden = !visible
      const input = row.querySelector('input')
      input.ariaLabel = s.name
      if (!visible) input.checked = false
      parent.append(row)
    }
  },
  preview(n) {
    board?.preview(n)
  },
  event(type, p, n, q) {
    if (!match || !p) return
    try {
      const previous = profile.xp,
        firstGroup = GameConfig.edition === 'medellin' && !match.flowered,
        groups = profile.totals.group
      match.event(type, p, n, q)
      if (!api.active) return
      if (profile.xp > previous && type !== 'win') {
        const reward = make(
          'div',
          body,
          'ct-reward',
          '+' +
            (profile.xp - previous) +
            ' XP' +
            (level(previous) < level(profile.xp) ? '  ·  ' + rank() : ''),
        )
        reward.setAttribute('role', 'status')
        setTimeout(() => reward.remove(), 2400)
      }
      board.event(type, p, n)
      if (firstGroup && profile.totals.group > groups) {
        match.flowered = true
        board.event('flowers', p, n)
        const toast = make('div', body, 'ct-reward', tr('¡Qué nota! Grupo completo', 'Full group!'))
        toast.classList.add('ct-group-toast')
        toast.setAttribute('role', 'status')
        setTimeout(() => toast.remove(), 2000)
      }
      audio.event(type)

      if (type === 'bid' && $('ct-bids'))
        make('span', $('ct-bids'), '', p.name + '  $' + n).scrollIntoView({
          block: 'nearest',
          inline: 'nearest',
        })
      if (type === 'turn') {
        $('ct-roll').textContent = ''
        $('ct-filter').value = 'all'
        labels()
        $('sidepanel').scrollTop = 0
        requestAnimationFrame(() =>
          $('moneybarrow' + p.index)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }),
        )
      }
      if (type === 'win')
        setTimeout(() => {
          if (!api.active) return
          __cancelAutoRoll()
          const overlay = $('victory-overlay')
          if (!overlay) return
          button(overlay, '+' + match.gained + ' XP  ·  ' + tr('Resumen', 'Summary'), summary)
          button(overlay, tr('Colección', 'Collection'), collection)
          if (prefs.finale) __launchConfetti()
        })
      window.dispatchEvent(
        new CustomEvent('city-action', {
          detail: {
            type,
            id: ++dispatchId,
            round: match.round,
            playerId: match.records.get(p)?.id,
          },
        }),
      )
    } catch (e) {
      console.error(e)
    }
  },
  bidControls(field) {
    if (!api.active || !field) return
    const area = field.closest('.auction-modal')
    area.querySelector('.ct-increments')?.remove()
    const row = make('div', field.parentElement, 'ct-increments')
    for (const add of [1, 10, 50, 100])
      button(row, '+$' + add, () => {
        field.value = Math.max(Number(field.value) || 0, Number($('highestbid').textContent)) + add
        field.dispatchEvent(new Event('input'))
        field.focus()
      })
    if (!area.querySelector('.ct-bids')) make('div', area, 'ct-bids').id = 'ct-bids'
  },
  throwDice(a, b, done) {
    __cancelAutoRoll()
    if (prefs.speed !== 3) Sound.diceSample()
    animate(
      () => board.roll(a, b),
      () => {
        if (api.active) $('ct-roll').textContent = a + '  +  ' + b + '  =  ' + (a + b)
        if (prefs.speed !== 3) Sound.diceLand()
        done()
      },
    )
  },
  walk(p, start, steps, done) {
    animate(
      () => board.walk(p, start, steps),
      () => {
        updatePosition()
        done()
        if (api.active) $('sidepanel').scrollTop = 0
      },
    )
  },
}
function settle() {
  if (!action) return
  const { timeline, done, timer } = action
  action = null
  clearTimeout(timer)
  timeline?.kill()
  GameState.walking = false
  body.classList.remove('ct-busy')
  board?.finish()
  done()
}
function animate(build, done) {
  if (action) return
  GameState.walking = true
  body.classList.add('ct-busy')
  const task = (action = { done })
  try {
    const rate = matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0
      : [1.25, 1, 0.5, 0][prefs.speed] *
        (GameConfig.houseRules.speedMode ? 0.5 : 1) *
        (!player[turn].human && prefs.bots ? 0.42 : 1)
    const timeline = (task.timeline = build())
    const complete = () => {
      if (action === task) settle()
    }
    task.timer = setTimeout(
      () => {
        if (action === task) {
          timeline.progress(1)
          complete()
        }
      },
      rate * timeline.duration() * 1000 + 600,
    )
    timeline.eventCallback('onComplete', complete)
    if (!rate || document.hidden)
      queueMicrotask(() => {
        if (action === task) timeline.progress(1)
      })
    else timeline.timeScale(1 / rate).play()
  } catch (e) {
    fallback(e)
  }
}
const cityEvents = new AbortController()
function fallback(err) {
  if (cityEvents.signal.aborted) return
  cityEvents.abort()
  if (err) console.warn('City view unavailable', err)
  api.active = false
  body.classList.remove('city', 'ct-busy')
  delete body.dataset.edition
  delete body.dataset.sky
  delete body.dataset.step
  dialog?.close()
  dialog?.remove()
  nav?.remove()
  menu?.remove()
  host?.remove()
  $('ct-filter')?.remove()
  for (const row of document.querySelectorAll('#owned tr[hidden]')) row.hidden = false
  for (const resource of [audio, board]) {
    try {
      resource?.dispose()
    } catch (error) {
      console.warn('City cleanup failed', error)
    }
  }
  audio = null
  board = null
  fitStage()
  if (match) updatePosition()
  settle()
}
function popup(title) {
  dialog.replaceChildren()
  const header = make('header', dialog, 'ct-head')
  make('h2', header, '', title)
  const close = button(header, '×', () => dialog.close())
  close.ariaLabel = tr('Cerrar', 'Close')
  dialog.setAttribute('aria-label', title)
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function rank() {
  return tr('Nivel ', 'Level ') + level(profile.xp) + '  ·  ' + profile.xp + ' XP'
}
function labels() {
  if (!api.active) return
  const ny = GameConfig.edition === 'nyc',
    med = GameConfig.edition === 'medellin'
  body.dataset.edition = GameConfig.edition
  const edition = med
    ? 'Medellín'
    : ny
      ? tr('Nueva York', 'New York')
      : tr('Cl\u00e1sico', 'Classic')
  $('ct-name').dataset.board = edition.toUpperCase()
  $('ct-name').textContent = match
    ? tr('Ronda ', 'Round ') + match.round
    : edition.toUpperCase() + '  /  3D'
  $('ct-collection').textContent = match ? tr('Tablero', 'Board') : tr('Colección', 'Collection')
  $('ct-display').textContent = tr('Gráficos', 'Display')
  $('ct-guide').textContent = match ? tr('Resumen', 'Summary') : tr('Cómo jugar', 'How to play')
  const filter = $('ct-filter')
  filter.ariaLabel = tr('Filtrar propiedades', 'Filter properties')
  ;[
    tr('Todas las propiedades', 'All properties'),
    tr('Edificadas', 'Developed'),
    tr('Hipotecadas', 'Mortgaged'),
  ].forEach((s, i) => (filter.options[i].text = s))
  if (match) return
  $('ct-hero').replaceChildren()
  const hero = $('ct-hero')
  make(
    'span',
    hero,
    'ct-kicker',
    med
      ? tr('MEDELLÍN   /   DE LOMA EN LOMA', 'MEDELLÍN   /   HILL TO HILL')
      : tr('ESTRATEGIA   /   2–8 JUGADORES', 'STRATEGY   /   2–8 PLAYERS'),
  )
  const title = make('h1', hero, '', tr('Distrito', 'Capital'))
  make('span', title, '', tr('Capital', 'District'))
  make(
    'p',
    hero,
    '',
    med
      ? tr(
          '¿Quiubo, pues? Armá el parche, tirá los dados y hacé negocios de la Placita a la Milla de Oro.',
          'Gather your friends and roll through the valley from La Placita to Milla de Oro.',
        )
      : ny
        ? tr(
            'Entre taxis y rascacielos, conquista Nueva York manzana a manzana.',
            'From yellow cabs to skyscrapers, take New York one block at a time.',
          )
        : tr(
            'Compra terrenos, negocia y transforma la ciudad con cada tirada.',
            'Buy land, make deals and shape the city with every roll.',
          ),
  )
  button(hero, tr('Nueva partida   →', 'New game   →'), () => wizard(1), 'ct-primary')
  const extras = make('div', hero, 'ct-extras')
  button(extras, rank(), collection, 'ct-rank')
  button(extras, tr('Fichas 3D', '3D tokens'), gallery, 'ct-rank ct-gallery')
  wizard(step)
}
function wizard(n) {
  body.dataset.step = step = n
  menu.replaceChildren()
  if (!n) return
  button(menu, '←  ' + tr('Atrás', 'Back'), () => wizard(n - 1))
  make('span', menu, 'ct-kicker', '0' + n + ' / 03')
  make(
    'h2',
    menu,
    '',
    [
      null,
      tr('Escenario', 'Board'),
      tr('Jugadores', 'Players'),
      tr('Reglas de la casa', 'House rules'),
    ][n],
  )
  if (n < 3) button(menu, tr('Continuar  →', 'Continue  →'), () => wizard(n + 1), 'ct-primary')
  if (n === 3) $('house-rules-block').open = true
  menu.querySelector('button')?.focus({ preventScroll: true })
  $('setup').scrollTop = 0
}
function inspect(i) {
  if (!match || GameState.walking) return
  const sq = square[i]
  popup(sq.fullName || sq.name)
  const band = make('div', dialog, 'ct-band')
  const ed = GameConfig.edition
  const fallbackColor =
    ed === 'medellin'
      ? sq.groupNumber === 1
        ? '#75be76'
        : '#f3ba2c'
      : ed === 'nyc'
        ? sq.groupNumber === 1
          ? '#ffbe23'
          : sq.groupNumber === 2
            ? '#8ad7e7'
            : '#ffda66'
        : sq.groupNumber === 1
          ? '#a5bbce'
          : sq.groupNumber === 2
            ? '#49cbdc'
            : '#f8d172'
  band.style.backgroundColor = sq.groupNumber >= 3 ? sq.color : fallbackColor
  make(
    'p',
    dialog,
    '',
    tr('Casilla ', 'Space ') +
      i +
      '  ·  ' +
      (sq.owner ? player[sq.owner].name : sq.price ? tr('Disponible', 'Available') : sq.pricetext),
  )
  if (sq.price) {
    const rows = [
      [tr('Precio', 'Price'), sq.price],
      [tr('Hipoteca', 'Mortgage'), sq.price / 2],
    ]
    if (sq.groupNumber >= 3) {
      rows.push(
        [tr('Construcción', 'Construction'), sq.houseprice],
        [tr('Alquiler', 'Rent'), sq.baserent],
      )
      for (let j = 1; j <= 5; j++) rows.push([j === 5 ? 'Hotel' : '⌂ × ' + j, sq['rent' + j]])
    } else
      make(
        'p',
        dialog,
        '',
        sq.groupNumber === 1
          ? GameConfig.edition === 'medellin'
            ? tr('Alquiler según transportes', 'Rent by transports') + ' · $25 / $50 / $100 / $200'
            : tr('Alquiler según estaciones', 'Rent by stations') + ' · $25 / $50 / $100 / $200'
          : tr('Alquiler según tirada', 'Rent by roll') + ' · ×4 / ×10',
      )
    rows.forEach(([a, b]) => line(a, '$' + b))
    if (sq.mortgage) make('strong', dialog, '', tr('Hipotecada', 'Mortgaged'))
  }
  button(dialog, tr('Ver tablero', 'All spaces'), index)
}
function index() {
  popup(tr('Tablero', 'Board'))
  button(dialog, tr('Historial', 'History'), () => {
    popup(tr('Historial', 'History'))
    for (const log of [...document.querySelectorAll('.action-history-body > *')].reverse())
      make('p', dialog, '', log.textContent)
  })
  button(dialog, tr('Resumen', 'Summary'), summary)
  if (GameConfig.houseRules.freeParkingJackpot)
    line(tr('Bote', 'Jackpot'), '$' + GameState.freeParkingPot)
  square.slice(0, 40).forEach((s, i) => {
    const owners = player
      .slice(1, pcount + 1)
      .filter((p) => (p.jail ? 10 : p.position) === i)
      .map((p) => p.name)
      .join(', ')
    const name = [
      i + '  ·  ' + s.name,
      s.owner ? player[s.owner].name : s.price ? '$' + s.price : '',
      s.mortgage ? tr('Hipoteca', 'Mortgage') : '',
      s.hotel ? 'Hotel' : s.house ? '⌂ ' + s.house : '',
      owners,
    ]
      .filter(Boolean)
      .join('  /  ')
    const row = button(dialog, name, () => inspect(i), 'ct-row')
    row.style.borderLeft = '6px solid ' + s.color
  })
}
function line(a, b) {
  const row = make('div', dialog, 'ct-row', a)
  make('strong', row, '', b)
  return row
}
function settings(keys) {
  const entries = {
    quality: tr('Calidad|Auto|Baja|Media|Alta|Ultra', 'Quality|Auto|Low|Medium|High|Ultra'),
    speed: tr('Velocidad|Cine|Normal|Rápida|Instantánea', 'Speed|Cinema|Normal|Fast|Instant'),
    bots: tr('Turnos IA|Normal|Rápido', 'AI turns|Normal|Fast'),
    camera: tr('Cámara|Cine|Estable|Fija', 'Camera|Cinema|Stable|Fixed'),
    music: tr('Música', 'Music') + '|0%|25%|50%|75%|100%',
    fx: tr('Efectos', 'Effects') + '|0%|25%|50%|75%|100%',
    ambient: tr('Ciudad', 'City') + '|0%|25%|50%|75%|100%',
    ui: tr('Interfaz', 'Interface') + '|0%|25%|50%|75%|100%',
    sky: tr('Ambiente|Tarde|Mañana|Noche', 'Sky|Afternoon|Morning|Night'),
    finish: tr('Fichas|Plata|Bronce|Oro', 'Tokens|Silver|Bronze|Gold'),
    dice: tr('Dados|Blanco|Marfil|Esmeralda|Obsidiana', 'Dice|White|Ivory|Emerald|Obsidian'),
    coins: tr('Monedas|Normal|Lluvia', 'Coins|Normal|Shower'),
    finale: tr('Victoria|Normal|Fiesta', 'Victory|Normal|Party'),
  }
  for (const k of keys) {
    const [label, ...names] = entries[k].split('|')
    const row = make('label', dialog, 'ct-row', label),
      select = make('select', row, '')
    names.forEach((name, j) => {
      const locked = level(profile.xp) < options[k][j]
      const option = new Option(
        name + (locked ? ' · LV ' + options[k][j] : ''),
        j,
        false,
        prefs[k] === j,
      )
      option.disabled = locked
      select.add(option)
    })
    select.onchange = () => {
      prefs[k] = +select.value
      save(profile)
      board.refresh()
      board.reset()
      Sound.setMix(prefs.music / 4, prefs.fx / 4)
      audio.mix()
      if (k === 'speed' && prefs.speed === 3) action?.timeline?.progress(1)
    }
  }
}
function display() {
  popup(tr('Ajustes de mesa', 'Table settings'))
  settings(['quality', 'camera', 'speed', 'bots', 'music', 'fx', 'ambient', 'ui'])
  button(dialog, tr('Colección', 'Collection'), collection)
  button(dialog, tr('Centrar cámara', 'Reset camera'), () => {
    board.reset()
    dialog.close()
  })
  button(dialog, tr('Vista ligera', 'Light view'), () => fallback())
}
function gallery() {
  popup(tr('Fichas 3D', '3D tokens'))
  const avatars = GameConfig.avatarOptions
  const names = [
    'Top hat',
    'Car',
    'Dog',
    'Cat',
    'Sailboat',
    'Shoe',
    'Thimble',
    'Iron',
    'Train',
    'Wheelbarrow',
    'Motorcycle',
    'Eagle',
    'Bear',
    'Phoenix',
    'T-Rex',
  ]
  const stage = make('div', dialog, 'ct-showroom')
  const viewport = make('div', stage, 'ct-display')
  const row = make('div', stage, 'ct-switch')
  let index = avatars.findIndex((a) => a.id === 'fenix'),
    moving = true
  button(row, '←', () => show(-1)).ariaLabel = tr('Anterior', 'Previous')
  const select = make('select', row, '')
  select.ariaLabel = tr('Ficha', 'Token')
  avatars.forEach((a, i) =>
    select.add(new Option(tr(a.label.slice(a.label.indexOf(' ') + 1), names[i]), a.id)),
  )
  button(row, '→', () => show(1)).ariaLabel = tr('Siguiente', 'Next')
  select.onchange = () => {
    index = select.selectedIndex
    show(0)
  }
  const controls = make('div', stage, 'ct-switch')
  button(controls, '↶', () => board.rotate(-1)).ariaLabel = tr(
    'Girar a la izquierda',
    'Rotate left',
  )
  const toggle = button(controls, '', () => {
    moving = !moving
    update()
  })
  button(controls, '↷', () => board.rotate(1)).ariaLabel = tr('Girar a la derecha', 'Rotate right')
  function update() {
    toggle.textContent = moving ? tr('En reposo', 'Idle pose') : tr('En movimiento', 'Show motion')
    toggle.disabled = matchMedia('(prefers-reduced-motion: reduce)').matches || prefs.speed === 3
    if (toggle.disabled) toggle.textContent = tr('Movimiento reducido', 'Reduced motion')
    board.demo(moving && !toggle.disabled)
  }
  function show(delta) {
    index = (index + delta + avatars.length) % avatars.length
    select.selectedIndex = index
    board.preview(1, viewport, avatars[index].id)
    update()
  }
  dialog.addEventListener('close', () => board?.preview(null), { once: true })
  show(0)
}
function collection() {
  popup(tr('Colección', 'Collection'))
  make('h3', dialog, '', rank())
  const bar = make('progress', dialog, '')
  bar.max = 250
  bar.value = level(profile.xp) === 10 ? 250 : profile.xp % 250
  settings(['sky', 'finish', 'dice', 'coins', 'finale'])
  const wins = profile.totals
  line(
    tr('Victorias por tablero', 'Wins by board'),
    tr('Clásico', 'Classic') +
      ' ' +
      wins.classic +
      ' · ' +
      tr('Nueva York', 'New York') +
      ' ' +
      wins.nyc +
      ' · Medellín ' +
      wins.medellin,
  )
  make('h3', dialog, '', tr('Logros', 'Achievements'))
  const badges = tr(
    'Primera compra|Grupo completo|Primer hotel|5 subastas ganadas|10 intercambios|Victoria|Victoria en Clásico y Nueva York|Vencer a la IA difícil|Cobrar $500 de alquiler|Salir de números rojos',
    'First purchase|Complete a group|First hotel|Win 5 auctions|Make 10 trades|Victory|Win Classic and New York|Beat hard AI|Collect $500 rent|Recover from debt',
  )
  badges.split('|').forEach((name, i) => line(name, profile.badges[i] || '—'))
  button(dialog, tr('Exportar', 'Export'), () => {
    const link = document.createElement('a')
    link.download = 'district.json'
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(profile)], { type: 'application/json' }),
    )
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  })
  if (!match)
    button(dialog, tr('Importar', 'Import'), () => {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.json'
      input.onchange = async () => {
        try {
          const next = parseProfile(JSON.parse(await input.files[0].text()))
          if (!confirm(tr('¿Reemplazar la colección local?', 'Replace local collection?'))) return
          if (!save(next)) throw Error()
          location.reload()
        } catch {
          make('p', dialog, '', tr('No se pudo importar', 'Import failed'))
        }
      }
      input.click()
    })
}
function summary() {
  popup(tr('Resumen de partida', 'Game summary'))
  make(
    'p',
    dialog,
    '',
    Math.floor((Date.now() - match.start) / 60000) + ' min  ·  +' + match.gained + ' XP',
  )
  make('h3', dialog, '', tr('Patrimonio por ronda', 'Net worth by round'))
  const rows = [...match.records.values()].sort(
    (a, b) => Number(a.p.bankrupt) - Number(b.p.bankrupt) || b.cash - a.cash,
  )
  const chart = make('canvas', dialog, 'ct-graph')
  chart.width = 720
  chart.height = 180
  const c = chart.getContext('2d'),
    peak = Math.max(1, ...rows.flatMap((r) => r.history))
  for (const r of rows) {
    c.strokeStyle = r.p.color
    c.lineWidth = 5
    c.beginPath()
    r.history.forEach((v, i) =>
      c.lineTo(8 + (i * 700) / Math.max(1, r.history.length - 1), 166 - (v * 150) / peak),
    )
    c.stroke()
    const heading = make('h3', dialog, '', r.p.name + '   ·   $' + r.cash)
    heading.style.borderLeft = '6px solid ' + r.p.color
    const names = tr(
      'Entradas / salidas|Alquiler recibido / pagado|Compras / obras|Subastas / tratos|Turnos en cárcel',
      'Income / spending|Rent received / paid|Purchases / builds|Auctions / trades|Jail turns',
    )
    ;[
      [r.earned, r.spent],
      [r.received, r.paid],
      [r.bought, r.houses],
      [r.auctions, r.trades],
      [r.jail],
    ].forEach((v, i) => line(names.split('|')[i], v.join(' / ')))
    if (!r.p.bankrupt)
      for (const s of square.slice(0, 40))
        if (s.owner === r.p.index) {
          const row = line(
            s.name,
            s.mortgage
              ? tr('Hipoteca', 'Mortgage')
              : s.hotel
                ? 'Hotel'
                : s.house
                  ? '⌂ × ' + s.house
                  : '$' + s.price,
          )
          row.style.borderLeft = '5px solid ' + s.color
        }
  }
}
function init() {
  const { signal } = cityEvents
  if (location.protocol === 'file:' || new URLSearchParams(location.search).has('light')) return
  try {
    window.City = api
    host = make('div', body, 'ct-board')
    board = createBoard(host, prefs, inspect, fallback, (type) => audio?.event(type))
    audio = cityAudio(prefs)
    Sound.setMix(prefs.music / 4, prefs.fx / 4)
    nav = make('nav', body, 'ct-nav')
    make('b', nav, 'ct-brand').id = 'ct-name'
    make('span', nav, 'ct-result').id = 'ct-roll'
    $('ct-roll').setAttribute('aria-live', 'polite')
    button(nav, '', () => (match ? summary() : $('help-btn').click())).id = 'ct-guide'
    button(nav, '', () => (match ? index() : collection())).id = 'ct-collection'
    button(nav, '', display).id = 'ct-display'
    dialog = make('dialog', body, 'ct-modal')
    dialog.addEventListener('keydown', (e) => e.stopPropagation())
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close()
    })
    menu = make('div', $('setup'), 'ct-steps')
    $('setup').prepend(menu)
    const filter = make('select', $('manage'), '')
    filter.id = 'ct-filter'
    for (const v of ['all', 'built', 'mortgage']) filter.add(new Option('', v))
    $('manage').prepend(filter)
    filter.onchange = () => {
      api.assets()
      updateOption()
    }
    $('owned').addEventListener(
      'click',
      (e) => {
        if (!api.active) return
        const row = e.target.closest('[data-property-index]')
        if (row) board.select(+row.dataset.propertyIndex)
      },
      { signal },
    )
    make('div', host, 'ct-copy').id = 'ct-hero'
    body.classList.add('city')
    api.active = true
    fitStage()
    labels()
    $('edition-select').addEventListener(
      'change',
      () => {
        if (!api.active) return
        const url = new URL(location.href)
        url.searchParams.set('edition', $('edition-select').value)
        url.hash = 'board-setup'
        try {
          localStorage.setItem('monopoly:edition', $('edition-select').value)
          sessionStorage.setItem('district-preset', $('preset-select').value)
        } catch {}
        location.replace(url)
      },
      { signal },
    )
    if (location.hash === '#board-setup') {
      history.replaceState(null, '', location.pathname + location.search)
      try {
        const preset = sessionStorage.getItem('district-preset')
        if (preset) {
          $('preset-select').value = preset
          __applyPreset(preset)
        }
        sessionStorage.removeItem('district-preset')
      } catch {}
      wizard(1)
    }
    $('landed').addEventListener(
      'click',
      (e) => {
        if (!api.active || !e.target.closest('.statscellcolor')) return
        e.preventDefault()
        hidedeed()
        inspect(player[turn].position)
      },
      { signal },
    )
    document.addEventListener(
      'click',
      (e) => {
        if (api.active && action && e.target.closest('#sidepanel')) {
          e.stopImmediatePropagation()
          e.preventDefault()
        }
      },
      { capture: true, signal },
    )
    const languageObserver = new MutationObserver(() => {
      board?.invalidate()
      labels()
    })
    languageObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['lang'],
    })
    signal.addEventListener('abort', () => languageObserver.disconnect(), { once: true })
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) action?.timeline?.progress(1)
      },
      { signal },
    )
    document.querySelector('.skip-link').addEventListener(
      'click',
      (e) => {
        if (api.active && match) {
          e.preventDefault()
          index()
        }
      },
      { signal },
    )
  } catch (e) {
    fallback(e)
  }
}
window.addEventListener('load', init)
