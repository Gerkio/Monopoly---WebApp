# Distrito Capital · Web 3D

El mismo motor de juego admite dos vistas. La ciudad 3D usa Three.js, GSAP y una interfaz HTML. El tablero ligero sigue disponible por doble clic en el archivo original.

## Medellín · De loma en loma

En **Nueva partida** elige **Medellín** en Escenario. La misma dirección recuerda tu elección en el navegador. Para abrir esta edición directamente usa `?edition=medellin`. El modo ligero se abre con `?edition=medellin&light=1`. El menú de idioma permite alternar entre los mensajes paisas y las instrucciones en inglés.

El Metro y las dos cabinas recorren el valle. Pasar por la salida activa el carrito de tintos y completar el primer grupo de un jugador humano lanza pétalos de guayacán. Los sonidos del Metro usan el volumen de ambiente y la campanilla usa efectos. La preferencia de movimiento reducido desactiva las animaciones. El tablero comparte precios, alquileres y acciones de cartas con el clásico. Las victorias de Medellín se registran por separado.

## Iniciar la ciudad 3D

Usa Node.js 22.12 o posterior y ejecuta desde la raíz del repositorio

```sh
npm ci
npm run dev
```

Abre la dirección local que imprime Vite. El comando compila y sirve la distribución. Reinícialo después de editar el código. Para desplegar, ejecuta `npm run build` y publica el contenido de `dist/` en un servidor estático. El service worker necesita HTTPS o localhost. Espera a que termine de almacenar los recursos antes de desconectarte. Una actualización se activa después de cerrar las pestañas de la versión anterior.

- Selecciona la edición, configura los participantes y toca un avatar para girar su modelo. En la partida puedes arrastrar los dados o usar el botón de tirada.
- Toca una casilla para ver su ficha. El menú **Tablero** ofrece las 40 casillas en una lista navegable, el historial y el resumen económico.
- Abre **Fichas 3D** en el inicio para recorrer los 15 modelos. Arrastra para girar o usa los botones de giro. Puedes alternar entre reposo y movimiento. La velocidad instantánea y la preferencia de movimiento reducido del sistema desactivan las animaciones.
- En **Gráficos** puedes cambiar la cámara, calidad, velocidad y mezcla de sonido. Usa **Vista ligera** para continuar la partida sin 3D. La URL `?light=1` inicia directamente esa vista. Una recarga termina la partida.
- La colección compartida de la versión 3D se guarda por navegador y origen en `monopoly:city:v1`. Se puede exportar a JSON e importar en el menú inicial. La importación sustituye la colección local. Los puntos se conceden por acciones humanas y cada 250 XP se desbloquea un nivel hasta el décimo.

### Mantenimiento

Los scripts originales determinan las reglas. `src/main.js` conecta sus acciones con la presentación y coordina la resolución de tiradas y movimientos. `src/board.js` utiliza la identidad de los objetos de jugador para mantener las fichas cuando cambian los índices. `src/models.js` genera la geometría, `src/lighting.js` controla reflejos e iluminación y `src/progress.mjs` gestiona recompensas. `tools/build.mjs` empaqueta el código, las fuentes y los recursos, y genera un inventario de caché con hash.

### Verificación

```sh
npm test
npm run test:browser
npm run test:simulate
```

La prueba de navegador usa Chrome instalado y Playwright con WebGL por software. Genera capturas en `tools/snapshots/` y provoca una pérdida de contexto intencional. El simulador ejecuta 50 semillas por edición, con dos bots, caja inicial de $1000 y subastas desactivadas. Sustituye las esperas y las confirmaciones por una cola determinista. Informa por separado de partidas terminadas, partidas que llegan a 1000 turnos y bloqueos. La simulación evalúa las reglas y las decisiones de IA, no el rendimiento gráfico.

La distribución incorpora [Three.js](https://threejs.org/), [GSAP](https://gsap.com/standard-license/) y las fuentes Inter y Sora de Fontsource. Se incluyen los avisos de licencia de Three.js y las fuentes en la compilación.

---

## Características

### 🎲 Jugabilidad

- **2 a 8 jugadores**, mezclando humanos y bots (3 niveles de IA: Fácil, Normal, Difícil)
- **Nombres humorísticos aleatorios para la IA**, localizados (20 ES + 20 EN, sin colisiones — ej. *Armando Bronca Segura*, *Justin Case*)
- **Dos ediciones** de tablero, intercambiables al vuelo:
  - **Classic** — Mediterranean, Boardwalk, Pennsylvania Railroad, Water Works…
  - **New York City** — Madison Square Garden, Empire State Building, Macy's, Lincoln Tunnel…
- **Reglas de la casa** opcionales en la pantalla de setup:
  - 🅿️ Bote de Free Parking (impuestos + multas se acumulan)
  - 🎲 Bonus de "snake eyes" ($500 por sacar doble 1)
  - 💰 Double GO ($400 si caes exacto en SALIDA)
  - 🔇 Sin subastas
  - ⚡ Modo rápido (animaciones 2× más rápidas)
- **Avatares** con 15 fichas seleccionables
- **Subastas** completas cuando un jugador no compra una propiedad
- **Flujo de dobles correcto**: al caer en propiedad libre, el segundo tiro queda bloqueado hasta resolver compra o subasta (regla de mesa)
- **Tradeo** entre jugadores: dinero + propiedades + cartas de "Salir de la cárcel"
  - **Negociaciones IA↔IA totalmente automáticas** — el humano nunca ve el panel de trade cuando ambas partes son bots
- **Hipoteca / deshipoteca** con interés del 10%
- **Bancarrota inteligente**: cuando una IA hereda propiedades hipotecadas, decide sola si las deshipoteca (heurística: ≥2 del grupo + reserva de $200)
- **Construcción regla pareja**: no puedes poner una casa sin tener al menos una en cada propiedad del grupo

### 🎨 Interfaz

- **Modo claro / oscuro / auto** (sigue al sistema o se fuerza) — botón en el topbar
- **Cartas Chance / Caja de Comunidad gigantes** estilo papel cream, legibles desde cualquier asiento
- **Anillo SVG contador** en cada notificación: se auto-acepta a los 10 s si nadie pulsa
- **Auto-tirada de dados** a los 20 s de inactividad (badge contador encima del botón; cualquier interacción cancela)
- **Tipografía grande** (18 px / 22 px en titulares) para sesiones de mesa con varios espectadores
- **Tablero 3D con feltro verde**, propiedades coloreadas, esquinas decoradas, cartas Chance/CC apiladas en el centro
- **Tarjetas de propiedad al hover** sin parpadeo (`pointer-events: none` en el tooltip)
- **Animaciones compositor-friendly** (transform + opacity), sin jank en rolls / movimientos / popups
- **Dos idiomas**: español 🇪🇸 + inglés 🇬🇧 con pluralización

### 🔊 Audio

- Música de fondo distinta para Classic y NYC (loop suave con fade in/out)
- Sonido de dados real al tirar
- Sirena de policía cuando un jugador va a la cárcel
- SFX sintetizados como fallback (Web Audio API)
- Botón mute persiste preferencia en `localStorage`

### ♿ Accesibilidad

- Roles ARIA + `aria-label` traducidos en todos los controles
- Atajos de teclado para todas las acciones principales
- Restauración de foco tras cerrar popups
- Focus-trap en el overlay de victoria
- Modo `prefers-reduced-motion` desactiva animaciones decorativas

### 🛡️ Seguridad

- Content Security Policy (`<meta>` CSP)
- HTML escape automático en interpolaciones de strings traducidos (previene XSS por nombre de jugador)
- Validación defensiva de `localStorage` (resistente a JSON corrupto)

---

## Cómo jugar en la vista ligera

```text
1. Clona o descarga el repo.
2. Abre index.html en cualquier navegador moderno.
3. Configura jugadores, elige edición y reglas, pulsa "Empezar partida".
```

No hay servidor, npm install, ni paso de build. Si lo abres directo con `file://` funciona; si prefieres servirlo, cualquier servidor estático sirve:

```bash
# Python 3
python -m http.server 8000

# Node (sin dependencias)
npx http-server -p 8000

# Solo abrir el archivo
start index.html        # Windows
open  index.html        # macOS
xdg-open index.html     # Linux
```

### Atajos de teclado

| Tecla               | Acción                                           |
| ------------------- | ------------------------------------------------ |
| `Espacio` / `Enter` | Tirar dados / Empezar partida / Acción primaria  |
| `B`                 | Pestaña Comprar                                  |
| `M`                 | Pestaña Gestionar                                |
| `T`                 | Pestaña Intercambiar                             |
| `S`                 | Abrir stats                                      |
| `?`                 | Abrir ayuda                                      |
| `Esc`               | Cerrar modal abierto                             |

### Selección de edición

- Desde el setup: usa el selector "Edición del tablero"
- Por URL: `index.html?edition=nyc` o `?edition=classic`
- La elección se persiste en `localStorage('monopoly:edition')`

### Ajustes en tiempo de ejecución (DevTools console)

```js
// Desactivar auto-roll (default: 20000 ms)
window.__AUTO_ROLL_MS = 0;

// Auto-roll en 10 segundos
window.__AUTO_ROLL_MS = 10000;
```

---

## Estructura del proyecto

```text
.
├── index.html                  ← entry point único
├── styles.css                  ← todos los estilos + tokens de tema + dark mode (~5600 líneas)
├── manifest.webmanifest        ← PWA manifest (instalable)
├── sw.js                       ← service worker (cache-first, offline-ready)
│
│  ── Motor de juego (split en Sprint 5) ──
├── engine.js                   ← Game ctor + estado + dados + flujo de turno (~1400 líneas)
├── players.js                  ← clase Player + tokens (~100 líneas)
├── animations.js               ← walk, dice 3D, shake, zoom, confetti, splash (~1850 líneas)
├── render.js                   ← board paint + money bar + property cards (~1000 líneas)
├── monopoly.js                 ← shell delgado + boot sequence + UI handlers (~2600 líneas)
│
│  ── IA y assets ──
├── ai.js                       ← bots AIEasy / AINormal / AIHard / AIAdaptive (IIFE)
├── ai-worker.js                ← Web Worker para evaluación de trades (off-main-thread)
├── ui.js                       ← Sound, toasts, modal/keyboard helpers (vanilla DOM)
├── i18n.js                     ← diccionario EN/ES + t() + tn() + escape()
├── edition-common.js           ← Square / Card / utiltext compartidos
├── classicedition.js           ← datos del tablero clásico
├── newyorkcityedition.js       ← datos del tablero NYC
│
├── tools/                      ← harness de smoke tests headless (CDP)
│   ├── cdp.js
│   ├── harness.js
│   ├── run-tests.{sh,bat}
│   └── tests/                  ← 5 tests independientes
├── audio/                     ← .opus servido por defecto, .mp3 como fallback
│   ├── music-classic.opus      ← música de fondo Classic
│   ├── music-classic.mp3       ← fallback Safari < 14.5 / Android viejos
│   ├── music-nyc.opus          ← música de fondo NYC
│   ├── music-nyc.mp3           ← fallback
│   ├── sfx-dice.opus           ← sonido de dados (74% más liviano que mp3)
│   ├── sfx-dice.mp3            ← fallback
│   ├── sfx-siren.opus          ← sirena de policía (63% más liviana)
│   ├── sfx-siren.mp3           ← fallback
│   └── originals/              ← fuentes WAV/MP3 sin comprimir (para re-encodes)
└── images/                     ← iconos de board, avatares, dice faces, etc.
```

---

## Motor compartido y vista ligera

- **HTML5** semántico + `<!DOCTYPE html>` + meta CSP + Web App Manifest (PWA instalable)
- **CSS** vanilla con custom properties (`:root`) — un solo archivo de ~5600 líneas
  - Sistema de temas con tokens (`--surface`, `--ink`, `--accent`, `--ledger-bg-start`…)
  - `@media (prefers-color-scheme: dark)` + clases `.theme-light` / `.theme-dark` para forzar
- **JavaScript** con DOM nativo y sin jQuery
  - **5 módulos de motor**: `engine.js` + `players.js` + `animations.js` + `render.js` + `monopoly.js`
  - **Web Worker** (`ai-worker.js`) para no bloquear el hilo principal en evaluación de trades de IA
  - **Service Worker** (`sw.js`) cache-first para funcionar offline tras la primera carga
- **Web Audio API** + HTMLAudioElement para SFX y música
- **Cache busting** vía `?v=YYYYMMDDx` en los `<script>`/`<link>` para invalidar tras releases

La vista ligera puede abrirse sin instalar herramientas de desarrollo.
Funciona offline una vez cargado (PWA).

---

## Testing

Smoke tests headless contra el `index.html` real, vía Chrome DevTools Protocol —
también **sin npm**. Requiere Edge o Chrome instalado y Node ≥ 22.

```bash
# Windows
tools\run-tests.bat

# Linux / macOS / WSL
bash tools/run-tests.sh
```

Cubre: arranque del juego, ciclo de roll determinista, compra/subasta, bancarrota,
y verificación del contrato de las 4 IAs (Easy/Normal/Hard/Adaptive).
Cada test es independiente: `node tools/tests/01-setup-to-game.js` etc.

---

## Compatibilidad

La vista 3D necesita WebGL 2. El navegador puede exigir un gesto del usuario antes de reproducir audio. La vista ligera usa `fitStage()` y la ciudad 3D mantiene controles adaptables en orientación vertical y horizontal.

---

## Sprint roadmap completion

Los 7 sprints del roadmap de mejora profunda están **completos y mergeados a main**:

| # | Sprint                                              | Estado | Highlight                                              |
|---|-----------------------------------------------------|--------|--------------------------------------------------------|
| 1 | Money rolling + turn glow + dice pulse + haptics    | OK     | Microinteracciones que dan vida al tablero             |
| 2 | Token bounce + screen shake + camera zoom + flip 3D | OK     | Feedback físico en cada movimiento y carta             |
| 3 | Splash screen + Monopoly confetti                   | OK     | Cinemática de arranque y celebración de victoria       |
| 4 | PWA (manifest + service worker)                     | OK     | Instalable, funciona offline tras primera carga        |
| 5 | Split de `monopoly.js` en 5 módulos                 | OK     | `engine` + `players` + `animations` + `render` + shell |
| 6 | Drop jQuery 1.11 → vanilla DOM                      | OK     | -30 KB de dependencias, cero librerías externas        |
| 7 | AI Worker (off-main-thread)                         | OK     | Evaluación de trades de IA en `ai-worker.js`           |

Los **5 smoke tests** (`tools/run-tests.sh`) pasan en verde tras cada sprint.

---

## Roadmap (ideas futuras)

- Multiplayer online (WebRTC peer-to-peer, sin servidor)
- Más ediciones de tablero (Madrid, Barcelona, etc.)
- Persistencia de partida en `localStorage` para reanudar

---

## Créditos

Fork de [intrepidcoder/monopoly](https://github.com/intrepidcoder/monopoly) — el motor base del juego es suyo.
Las extensiones (NYC edition, i18n, dark mode, audio real, anillos contadores,
auto-roll, IA Hard, refactor estructural, tests automatizados) son de este fork.

## Licencia

Mismo licenciamiento que el upstream — ver `LICENSE`.
