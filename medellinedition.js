// Loaded after classic to share its economic table and card actions by index.
;(function () {
  const names = [
    '¡Arrancá, pues!',
    'La Placita',
    'La vaca',
    'El Hueco',
    'El predial',
    'Metro de la A',
    'Manrique',
    'Qué vuelta',
    'Campo Valdés',
    'Aranjuez',
    'La cana',
    'Ayacucho',
    'La luz',
    'Buenos Aires',
    'La Milagrosa',
    'Tranvía',
    'La América',
    'La vaca',
    'Santa Mónica',
    'San Javier',
    'El desparche',
    'El Estadio',
    'Qué vuelta',
    'La 70',
    'La 33',
    'Metrocable',
    'Ciudad del Río',
    'Manila',
    'El agüita',
    'Barrio Colombia',
    '¡Pa’ la cana!',
    'La Nutibara',
    'Primer Parque',
    'La vaca',
    'Segundo Parque',
    'Metroplús',
    'Qué vuelta',
    'Provenza',
    'Se fue la mano',
    'Milla de Oro',
  ]
  const details = {
    1: 'Placita de Flórez',
    15: 'Tranvía de Ayacucho',
    31: 'Avenida Nutibara',
    32: 'Primer Parque de Laureles',
    34: 'Segundo Parque de Laureles',
  }
  const es = {
    ...{
      'cc.0': 'El parche te sacó del lío. Guardá o negociá esta salida gratis de la cárcel.',
      'chance.0': '¡Te salvó la campana! Guardá o negociá esta salida gratis de la cárcel.',
      'cc.1': 'Tu cometa quedó de segunda en el morro. Cobrá $10.',
      'chance.1': 'Se vino el aguacero. Arreglá las goteras. Pagá $25 por casa y $100 por hotel.',
      'cc.2': 'Se vendieron todas las empanadas. Cobrá $50.',
      'chance.2': 'Te cogió la fotomulta. Pagá $15.',
      'cc.3': 'La natillada dejó buena plata. Cobrá $100.',
      'chance.3': 'Dijiste «yo invito» y cayó todo el combo. Pagale $50 a cada jugador.',
      'cc.4': 'Te devolvieron lo que pusiste de más. Cobrá $20.',
      'chance.4': '¡Esa no era la cuadra, ome! Devolvete tres casillas.',
      'cc.5': 'Hoy te toca la plata de la cadena. Cobrá $100.',
      'chance.5':
        'Llegó la cuenta. Avanzá al próximo servicio. Si tiene otro dueño, tirá los dados y pagale diez veces el resultado.',
      'cc.6': 'Salió el camello de pintar la cancha. Cobrá $100.',
      'chance.6': 'Te pagaron el diseño del mural. Cobrá $50.',
      'cc.7': 'Le arreglaste el parlante al vecino. Cobrá $25.',
      'chance.7':
        '¡Pilas, que vas tarde! Avanzá al próximo transporte. Si tiene otro dueño, pagale doble arriendo.',
      'cc.8': 'Te torciste el tobillo en el picadito. Pagá $100.',
      'chance.8': 'Pusiste pa’ la gasolina. Pagá $15.',
      'cc.9': '¡Le pegaste a la rifa del barrio! Cobrá $200.',
      'chance.9':
        'Dejá el carro en la casa. Avanzá al Metro de la A (05). Si pasás por la salida, cobrá $200.',
      'cc.10': 'Tocó comprar los útiles. Pagá $50.',
      'chance.10':
        'Cerraste un negociazo. Avanzá a Milla de Oro (39). Si pasás por la salida, cobrá $200.',
      'cc.11': 'Se dañó la nevera de la tienda. Pagá $50.',
      'chance.11': 'Hay toque en La 33. Avanzá a la casilla 24. Si pasás por la salida, cobrá $200.',
      'cc.12': '¡Estás de cumple! Cobrá $10 a cada jugador.',
      'chance.12': 'Se llenó el hostal pa’ la Feria. Cobrá $150.',
      'cc.13': 'Volvé por un tintico. Avanzá a la salida y cobrá $200.',
      'chance.13':
        'Se varó la moto. Avanzá al próximo transporte. Si tiene otro dueño, pagale doble arriendo.',
      'cc.14': 'Hay que arreglar los andenes. Pagá $40 por casa y $115 por hotel.',
      'chance.14': 'Te esperan en Ayacucho. Avanzá a la casilla 11. Si pasás por la salida, cobrá $200.',
      'cc.15': 'Te metiste en tremendo lío. Andá a la cárcel sin cobrar la salida.',
      'chance.15': '¡Se dañó la vuelta! Andá a la cárcel sin cobrar la salida.',
    },
    'cc.title': 'La vaca',
    'chance.title': 'Qué vuelta',
    'source.cc': 'La vaca',
    'source.chance': 'Qué vuelta',
    'ui.rollDice': 'Tirá los dados',
    'ui.rollAgain': 'Volvé a tirar',
    'ui.rollAgainTitle': '¡Otra vez vos! Sacaste dobles.',
    'ui.victorySub': '¡Qué partidazo, {player}! Te llevaste la vuelta.',
    'popup.won': '¡Qué partidazo, {player}! Te llevaste la vuelta.',
    'popup.needForProperty': 'Te faltan ${amount} pa’ comprar {place}. Revisá tus propiedades.',
    'alert.isYourTurn': '¿Qué más, {player}? Te toca.',
    'alert.rolledDoubles': '¡Otra vez vos! {player} sacó dobles ({n}).',
    'alert.paidRent': '{player} le pagó ${amount} de arriendo a {owner}.',
    'alert.collectedSalary': '¡Hágale, pues! {player} cobró $200 al pasar por la salida.',
    'alert.doubleGo': '¡Hágale, pues! {player} cayó exacto en la salida y cobró $400.',
    'alert.paidCityTax': '{player} pagó $200 de predial.',
    'alert.sentToJail': '¡Pa’ la cana! {player} fue directamente a la cárcel.',
    'landed.youLandedOn': 'Caíste en {place}.',
    'landed.buyOrAuctionHint': '¿Te amañaste? Comprá o mandá la propiedad a subasta.',
    'landed.noAuctionHint': 'Sin subastas: si no comprás, sigue pal banco.',
    'landed.youLandedRent': 'Tocó pagar arriendo en {place}. {owner} cobró ${amount}.',
    'landed.cityTax': 'Llegó el predial. Pagá $200.',
    'landed.luxuryTax': 'Se fue la mano. Pagá ${amount} de impuesto de lujo.',
    'landed.inJail': 'Estás en la cana.',
    'med.start': 'Cobrá $200 al pasar',
    'med.card': 'Sacá una carta',
    'med.visit': 'Cárcel o de visita',
    'med.jail': 'Andá a la cárcel',
    'med.park': 'Parqueo libre',
  }
  const en = {
    ...{
      'cc.0': 'Your friends got you out of trouble. Keep or trade this free jail pass.',
      'chance.0': 'Keep or trade this free jail pass.',
      'cc.1': 'Your kite won second place. Collect $10.',
      'chance.1': 'Rain damaged your roofs. Pay $25 per house and $100 per hotel.',
      'cc.2': 'The empanadas sold out. Collect $50.',
      'chance.2': 'Speeding ticket. Pay $15.',
      'cc.3': 'The neighborhood dessert sale earned you $100.',
      'chance.3': 'Everyone came when you offered to treat. Pay each player $50.',
      'cc.4': 'You overpaid. Collect a $20 refund.',
      'chance.4': 'Wrong block! Go back three spaces.',
      'cc.5': 'Your savings club pays out. Collect $100.',
      'chance.5':
        'Advance to the next utility. If another player owns it, roll and pay them ten times the result.',
      'cc.6': 'You painted the court. Collect $100.',
      'chance.6': 'Mural design fee. Collect $50.',
      'cc.7': 'You fixed a neighbor’s speaker. Collect $25.',
      'chance.7':
        'Running late! Advance to the next transport. If another player owns it, pay double rent.',
      'cc.8': 'You sprained an ankle playing soccer. Pay $100.',
      'chance.8': 'Chip in $15 for gas.',
      'cc.9': 'You won the neighborhood raffle. Collect $200.',
      'chance.9': 'Advance to Metro de la A (05). Collect $200 if you pass the start.',
      'cc.10': 'Buy school supplies. Pay $50.',
      'chance.10': 'Advance to Milla de Oro (39). Collect $200 if you pass the start.',
      'cc.11': 'The shop fridge broke. Pay $50.',
      'chance.11': 'Catch a concert at La 33 (24). Collect $200 if you pass the start.',
      'cc.12': 'It’s your birthday! Collect $10 from each player.',
      'chance.12': 'Full house for the flower festival! Collect $150.',
      'cc.13': 'Return for a coffee. Advance to the start and collect $200.',
      'chance.13':
        'Motorbike broke down. Advance to the next transport. If another player owns it, pay double rent.',
      'cc.14': 'Repair the sidewalks. Pay $40 per house and $115 per hotel.',
      'chance.14': 'Meet your friends on Ayacucho (11). Collect $200 if you pass the start.',
      'cc.15': 'Go directly to jail without collecting $200.',
      'chance.15': 'Go directly to jail without collecting $200.',
    },
    'cc.title': 'La vaca',
    'chance.title': 'Qué vuelta',
    'source.cc': 'La vaca',
    'source.chance': 'Qué vuelta',
    'alert.paidCityTax': '{player} paid $200 in property tax.',
    'landed.cityTax': 'Property tax is due. Pay $200.',
    'landed.luxuryTax': 'Overspent! Pay ${amount} in luxury tax.',
    'med.start': 'Collect $200 when passing',
    'med.card': 'Draw a card',
    'med.visit': 'Jail or visiting',
    'med.jail': 'Go to jail',
    'med.park': 'Free parking',
  }
  window.GameConfig.strings = { es, en }
  const hints = {
    0: 'start',
    2: 'card',
    7: 'card',
    10: 'visit',
    17: 'card',
    20: 'park',
    22: 'card',
    30: 'jail',
    33: 'card',
    36: 'card',
  }
  square.forEach((s, i) => {
    s.name = names[i]
    s.fullName = details[i] || names[i]
    if (hints[i]) Object.defineProperty(s, 'pricetext', { get: () => t('med.' + hints[i]) })
    if (i === 4 || i === 38) s.pricetext = i === 4 ? '$200' : '$100'
  })
  for (const [deck, key] of [
    [communityChestCards, 'cc'],
    [chanceCards, 'chance'],
  ]) {
    deck.forEach((card, i) => Object.defineProperty(card, 'text', { get: () => t(key + '.' + i) }))
  }
  window.corrections = function () {
    const icons = [
      ['enlarge5token', 'images/train_icon.png', 65, 'bottom: 20px;'],
      ['enlarge15token', 'images/train_icon.png', 65, 'top: -20px;'],
      ['enlarge25token', 'images/train_icon.png', 65, 'top: -20px;'],
      ['enlarge35token', 'images/train_icon.png', 65, 'top: -20px;'],
      ['enlarge12token', 'images/electric_icon.png', 48, 'top: -20px;'],
      ['enlarge28token', 'images/water_icon.png', 78, 'top: -20px;'],
    ]
    for (const [id, src, width, pos] of icons) {
      const el = document.getElementById(id)
      if (el) el.innerHTML += '<img src="' + src + '" height="60" width="' + width + '" alt="" style="position: relative; ' + pos + '" />'
    }
  }
  window.transtext = function () {
    return [25, 50, 100, 200]
      .map(
        (rent, i) =>
          '<div>' +
          (i + 1) +
          (I18N.get() === 'es' ? ' transporte' : ' transport') +
          (i ? 's' : '') +
          '<span style="float:right">$' +
          rent +
          '</span></div>',
      )
      .join('')
  }
})()
