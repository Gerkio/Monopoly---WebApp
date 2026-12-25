# Medellín · De loma en loma

Propuesta para el tercer tablero de Distrito Capital. El título de portada será **Medellín** y el lema será **De loma en loma**. La ruta es una vuelta imaginaria por la ciudad. Los precios son valores de juego y el orden de las casillas responde al equilibrio de la partida.

## La primera vuelta

«¿Quiubo, pues? Armá el parche y tirá los dados». La cámara baja desde los cerros hasta una cancha de barrio. Dos cabinas se cruzan en la ladera. En la salida espera un carrito de tintos. Cuando la ficha pasa por allí, suena una campanita, sube un hilo de vapor y aparece «¡Hágale, pues! Cobrá $200».

La cancha funciona como bandeja de dados, con líneas finas pintadas en el suelo, sin porterías que tapen las caras. Un río cruza el valle y un viaducto lo acompaña. Las casas de ladrillo suben en terrazas hacia el borde posterior. Guayacanes amarillos y balcones con flores rompen las filas de tejas. De noche se encienden grupos de ventanas en las lomas. El cable y las cabinas quedan detrás del centro de juego.

| Elemento | Decisión de arte |
| --- | --- |
| Relieve | Tres niveles de ladera en verde oscuro `#164D40`, ladrillo `#BC593C` y teja `#EE986A` |
| Señales | Fondo crema `#FFF4DB`, tinta `#183832` y acento de guayacán `#F2BD30`. Conservar banda y número de grupo |
| Construcción | Casa de ladrillo con terraza y matera. El hotel será un edificio con balcones, letrero y jardín en la azotea |
| Transporte | Tren blanco y verde, cabina, tranvía y bus. Cada casilla lleva su propio modelo |
| Sonido | Campanilla de tienda, puertas del tren y murmullo de cancha. Volumen independiente de la música |
| Movimiento reducido | Cámara fija, cabinas en reposo, sin partículas. Se conserva el mensaje de cada evento |

## Recorrido de 40 casillas

La primera versión mantiene los importes, grupos, alquileres y costes de construcción del clásico. Los nombres largos se reservan para la ficha de detalle. Los dos mazos se llaman **La vaca** y **Qué vuelta**.

| N.º | Nombre en el tablero | Función o valor |
| --- | --- | --- |
| 00 | ¡Arrancá, pues! | Salida · cobrá $200 |
| 01 | La Placita | G1 · $60 · Placita de Flórez |
| 02 | La vaca | Carta del barrio |
| 03 | El Hueco | G1 · $60 |
| 04 | El predial | Impuesto · $200 según reglas de la mesa |
| 05 | Metro de la A | Transporte · $200 |
| 06 | Manrique | G2 · $100 |
| 07 | Qué vuelta | Carta de imprevisto |
| 08 | Campo Valdés | G2 · $100 |
| 09 | Aranjuez | G2 · $120 |
| 10 | La cana | Cárcel o de visita |
| 11 | Ayacucho | G3 · $140 |
| 12 | La luz | Servicio · $150 |
| 13 | Buenos Aires | G3 · $140 |
| 14 | La Milagrosa | G3 · $160 |
| 15 | Tranvía | Transporte · $200 · Tranvía de Ayacucho |
| 16 | La América | G4 · $180 |
| 17 | La vaca | Carta del barrio |
| 18 | Santa Mónica | G4 · $180 |
| 19 | San Javier | G4 · $200 |
| 20 | El desparche | Parqueo libre · respetar el bote opcional |
| 21 | El Estadio | G5 · $220 |
| 22 | Qué vuelta | Carta de imprevisto |
| 23 | La 70 | G5 · $220 |
| 24 | La 33 | G5 · $240 |
| 25 | Metrocable | Transporte · $200 |
| 26 | Ciudad del Río | G6 · $260 |
| 27 | Manila | G6 · $260 |
| 28 | El agüita | Servicio · $150 |
| 29 | Barrio Colombia | G6 · $280 |
| 30 | ¡Pa’ la cana! | Ir al 10 sin cobrar salida |
| 31 | La Nutibara | G7 · $300 · Avenida Nutibara |
| 32 | Primer Parque | G7 · $300 · Primer Parque de Laureles |
| 33 | La vaca | Carta del barrio |
| 34 | Segundo Parque | G7 · $320 · Segundo Parque de Laureles |
| 35 | Metroplús | Transporte · $200 |
| 36 | Qué vuelta | Carta de imprevisto |
| 37 | Provenza | G8 · $350 |
| 38 | Se fue la mano | Impuesto de lujo · $100 |
| 39 | Milla de Oro | G8 · $400 |

## Voz del juego

Voseo consistente. Usar el parlache en remates cortos y en las historias. Conservar términos claros para hipotecar, construir, subastar y declararse en bancarrota. El saludo puede cambiar entre partidas. Los importes, destinatarios y destinos se generan desde el estado del motor. En inglés se conservan los nombres propios y se traducen las instrucciones.

| Momento | Texto propuesto |
| --- | --- |
| Turno | ¿Qué más, {nombre}? Te toca. |
| Compra | ¿Te amañaste en {lugar}? Comprá por {precio} o mandalo a subasta. |
| Alquiler | Tocó pagar arriendo. Pagale {monto} a {dueño}. |
| Dobles | ¡Otra vez vos! Volvé a tirar. |
| Grupo completo | ¡Qué nota! Ya tenés el grupo completo. |
| Saldo insuficiente | Te faltan {monto}. Revisá tus propiedades. |
| Victoria | ¡Qué partidazo, {nombre}! Te llevaste la vuelta. |

## Las 32 cartas

Los índices corresponden a los efectos del motor actual. Cada historia puede editarse sin cambiar el cálculo. Al avanzar y cruzar la salida se cobran $200 una sola vez. Para una propiedad libre rigen las opciones de compra y subasta.

| ID | La vaca | Qué vuelta |
| --- | --- | --- |
| 0 | El parche te sacó del lío. Guardá o negociá esta salida gratis de la cárcel. | ¡Te salvó la campana! Guardá o negociá esta salida gratis de la cárcel. |
| 1 | Tu cometa quedó de segunda en el morro. Cobrá $10. | Se vino el aguacero. Arreglá las goteras. Pagá $25 por casa y $100 por hotel. |
| 2 | Se vendieron todas las empanadas. Cobrá $50. | Te cogió la fotomulta. Pagá $15. |
| 3 | La natillada dejó buena plata. Cobrá $100. | Dijiste «yo invito» y cayó todo el combo. Pagale $50 a cada jugador. |
| 4 | Te devolvieron lo que pusiste de más. Cobrá $20. | ¡Esa no era la cuadra, ome! Devolvete tres casillas. |
| 5 | Hoy te toca la plata de la cadena. Cobrá $100. | Llegó la cuenta. Avanzá al próximo servicio. Si tiene otro dueño, tirá los dados y pagale diez veces el resultado. |
| 6 | Salió el camello de pintar la cancha. Cobrá $100. | Te pagaron el diseño del mural. Cobrá $50. |
| 7 | Le arreglaste el parlante al vecino. Cobrá $25. | ¡Pilas, que vas tarde! Avanzá al próximo transporte. Si tiene otro dueño, pagale doble arriendo. |
| 8 | Te torciste el tobillo en el picadito. Pagá $100. | Pusiste pa’ la gasolina. Pagá $15. |
| 9 | ¡Le pegaste a la rifa del barrio! Cobrá $200. | Dejá el carro en la casa. Avanzá al Metro de la A (05). |
| 10 | Tocó comprar los útiles. Pagá $50. | Cerraste un negociazo. Avanzá a Milla de Oro (39). |
| 11 | Se dañó la nevera de la tienda. Pagá $50. | Hay toque en La 33. Avanzá a la casilla 24. |
| 12 | ¡Estás de cumple! Cobrá $10 a cada jugador. | Se llenó el hostal pa’ la Feria. Cobrá $150. |
| 13 | Volvé por un tintico. Avanzá a la salida y cobrá $200. | Se varó la moto. Avanzá al próximo transporte. Si tiene otro dueño, pagale doble arriendo. |
| 14 | Hay que arreglar los andenes. Pagá $40 por casa y $115 por hotel. | Te esperan en Ayacucho. Avanzá a la casilla 11. |
| 15 | Te metiste en tremendo lío. Andá a la cárcel sin cobrar la salida. | ¡Se dañó la vuelta! Andá a la cárcel sin cobrar la salida. |

## Orden de implementación y aceptación

1. **Datos.** Registrar `medellin` en el selector y el cargador de `index.html`. Crear `medellinedition.js` con las 40 posiciones y los 32 efectos. Verificar cada destino por índice, incluidos los encadenamientos al retroceder desde 36. Mantener la URL base y permitir `?edition=medellin`.
2. **Texto y progreso.** Añadir claves por edición en `i18n.js`, revisar los dos modos de vista y separar el conteo de victorias en `src/progress.mjs`. Mantener el logro de clásico y Nueva York para perfiles existentes. Probar nombres largos y acentos en móvil.
3. **Maqueta.** Sustituir la selección binaria de escenario por una selección por ID en `src/board.js` y `src/models.js`. Revisar primero una vista estática. Se debe reconocer el valle sin leer el título y distinguir el precio y el dueño de cada casilla con ocho fichas en juego.
4. **Movimiento y audio.** Animar las cabinas con trayectorias opuestas y el tren por el viaducto. Reservar la celebración de flores para el primer grupo completo. No interceptar el gesto de los dados ni bloquear decisiones. Incluir los recursos en la compilación y verificar la carga sin conexión.
5. **Pruebas.** Extender las pruebas de geometría, navegador y simulación a la nueva edición. Comparar partidas con las mismas tiradas en clásico y Medellín. Verificar importes, traspasos, cárcel y quiebras. Probar español e inglés, reducción de movimiento, modo ligero y entrada táctil. Revisar el parlache con jugadores de Medellín antes de cerrar los textos.
