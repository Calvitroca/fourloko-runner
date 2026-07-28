# TROPICAL four Loko XL — EL REY RUNNER

Endless runner de 3 carriles estilo Subway Surfers. Corres como **El Rey** (el gorila
coronado) por un muelle tropical, y la **lata four Loko XL** es tu compañero: la cargas
con las latas que recoges y ella te suelta powerups.

Sin dependencias, sin build, sin assets externos — los gráficos y el audio se
dibujan/sintetizan por código, así que funciona offline y se puede subir tal cual a
cualquier hosting. Son tres archivos:

- `index.html` — el juego entero
- `music-v2.js` — la banda sonora actual
- `music-v1.js` — la banda sonora anterior, como respaldo

| Tecla | |
|---|---|
| `M` | silenciar |
| `P` | pausa |
| `T` | tabla de TOP LOKOS |
| `C` | cambiar tu nombre |
| `V` | alternar versión de música |

## Cómo jugarlo

Abre `index.html` con doble clic, o sirve la carpeta:

```bash
python3 -m http.server 8000 --directory /Users/sergioorozco/ShaggyCarrusel/fourloko-runner
```

| Acción | Teclado | Móvil |
|---|---|---|
| Cambiar carril | ← → / A D | desliza izq/der |
| Saltar | ↑ / W | desliza arriba |
| Agacharse | ↓ / S | desliza abajo |
| Soltar powerup | ESPACIO / ENTER | toca la pantalla |
| Pausa / mute | P / M | — |

## El compañero y los powerups

Cada lata recogida sube la **CARGA four Loko** (12 latas = barra llena). Cuando está
llena la lata brilla y grita "¡LISTO!": pulsas ESPACIO y suelta el siguiente powerup del
ciclo. También hay powerups flotantes en la pista (círculo con rayo) que se activan solos.

| Powerup | Dura | Qué hace |
|---|---|---|
| TURBO XL | 7 s | Más velocidad e invencible: destruye obstáculos y suma puntos |
| IMÁN LOKO | 9 s | Atrae las latas de todos los carriles |
| ESCUDO REY | 12 s | Absorbe un golpe |
| DOBLE PTS | 11 s | x2 en todos los puntos |

## Perfil y TOP LOKOS

Al entrar por primera vez el juego pide un nombre y con eso guarda tus intentos. Al
terminar una partida ves tu posición, y desde el menú (botón **TOP LOKOS** o tecla `T`)
se abre la tabla con los 10 mejores. Se guarda puntaje, latas, distancia, etapa alcanzada,
si completaste el juego (sale una coronita) y el **BPM máximo** que alcanzaste.

La tabla muestra **el mejor intento de cada jugador**, no todos los intentos, y resalta el
tuyo. Tu nombre se cambia con la tecla `C` o el botón del menú.

### Ahora mismo es local

Los registros viven en el `localStorage` del navegador: **cada dispositivo tiene su propia
tabla**. Sirve para jugar tú, para un stand o un evento en una sola máquina, pero todavía
no es un ranking compartido entre gente.

El código ya está listo para eso. Todo el acceso a datos pasa por un adaptador:

```js
const BACKEND_LOCAL = {
  name: 'local',
  async top(n)      { /* … */ },
  async add(entry)  { /* … */ }
};
let BACKEND = BACKEND_LOCAL;
```

Los métodos ya son asíncronos y el resto del juego sólo habla con `BOARD.submit()` y
`BOARD.refresh()`. Para volverlo global se escribe otro objeto con esos mismos dos métodos
(Firebase, Supabase, lo que sea) y se cambia esa última línea — sin tocar pantallas ni
lógica de juego.

## Música adaptativa

No hay ningún archivo de audio. La banda sonora es un **secuenciador propio sobre
WebAudio** (`MUS` + las voces `vKick` / `vSnare` / `vHat` / `vBass` / `vLead` / `vPad`),
así que el tempo es una variable y puede moverse en vivo — cosa que un MP3 no puede hacer
sin desafinarse.

### Versiones y cómo volver atrás

La música vive **fuera de `index.html`**, en su propio archivo, para poder cambiarla sin
tocar el juego:

| Archivo | Qué es |
|---|---|
| `music-v2.js` | Un mismo tema en tres moods — **la actual** |
| `music-v1.js` | La primera versión, una banda sonora independiente por etapa (respaldo) |

- **Comparar al vuelo:** pulsa **`V`** dentro del juego. Alterna entre versiones, recarga
  y recuerda tu elección. El menú muestra abajo cuál está sonando.
- **Volver atrás en serio:** cambia `MUSIC_DEFAULT` a `'v1'` en el bloque `<!-- MÚSICA -->`
  al inicio de `index.html`. Una palabra.
- **Sin tocar nada:** abre el juego con `?music=v1`.
- Además cada versión es un commit aparte, así que `git revert` también sirve.

Al abrir el juego con doble clic (`file://`) el archivo de música se recarga sin caché,
para que al editarlo veas el cambio al recargar. Ya hospedado se cachea normal.

### v2 — un mismo tema, tres moods

El pedido era que cada etapa tuviera su vibe pero sin sentirse tres canciones sueltas. Se
resuelve con **tres anclas que nunca cambian** y una sola variable de color:

**Lo que se mantiene (continuidad):**
- La **misma tónica** (re) en las tres etapas.
- El **mismo motivo melódico** (`MOTIF`) — es "el tema" del juego, suena en las tres.
- La **misma progresión en grados** (`PROG` = I·V·IV·ii). Como los grados elegidos caen en
  las notas que los tres modos comparten, **el bajo toca exactamente las mismas raíces en
  todo el juego**: re · la · sol · mi. Es literalmente la misma canción por debajo.

**Lo que cambia (el mood):** el modo y la instrumentación.

| Etapa | Modo | Cómo suena |
|---|---|---|
| 1 · TRÓPICO | jónico (mayor) | Día abierto: marimba, acordes a contratiempo tipo skank, hats brillantes |
| 2 · NOCHE | **dórico** | Oscura y de neón: filtro cerrado, sub-bajo, shaker, caja apagada tipo rim, pluck cristalino |
| 3 · FIESTA | mixolidio | Clímax: metales, palmas, pandero, todo más brillante |

El dórico es la pieza clave del pedido: es menor —o sea oscuro— pero conserva la 6ª mayor,
que lo mantiene cálido y groovy. Lo que hace que algo suene *de terror* es el **trítono**
(y la 2ª menor del frigio), y aquí no aparece ninguno: los acordes se arman con `chordOf()`
a partir del modo, y `PROG` está elegido para no caer nunca en un grado disminuido en
ninguno de los tres modos. El resultado es que la etapa 2 sale menor donde la 1 es mayor,
sobre el mismo bajo.

La lógica de BPM es **idéntica** a la v1 (mismos números en las tres etapas y con cada
powerup); lo único que cambió es de dónde sale la base (`VIBES[n].bpmBase`).

Para ajustar la v2: `VIBES` (el mood de cada etapa), `MOTIF` y `PROG` (la continuidad),
`MUS.bar()` (los patrones) y `MUS.tempo()` (la curva de BPM).

**El BPM sigue a tu velocidad.** `MUS.tempo()` recalcula el objetivo cada frame y el BPM
real lo persigue con suavizado, así que acelera de forma continua en vez de dar saltos:

```
bpm = 88 + etapa*6 + (velocidad-13.5)*2.6   → ×1.16 en TURBO, ×1.05 en DOBLE PTS
```

En la práctica: ~90 BPM al arrancar la etapa 1, ~107 a tope de velocidad normal, y al
activar TURBO sube sola hasta **~142 BPM** (el turbo acelera al Rey, y el tempo lo sigue).
La etapa 3 arranca 12 BPM más arriba. El HUD muestra el BPM en vivo bajo el nombre de la
etapa, así que se ve subir.

**Cada powerup reescribe el groove** (mismo tempo, distinto arreglo):

| Powerup | Qué le hace a la música |
|---|---|
| TURBO XL | Hats en semicorcheas, bombo extra, bajo en octavas, arpegio una octava arriba, +16% BPM |
| IMÁN LOKO | El arpegio cambia a campanitas de triángulo, más suave y brillante |
| ESCUDO REY | Acorde sostenido con quinta y octava — aire de fanfarria |
| DOBLE PTS | Arpegio en semicorcheas + pandero brillante en contratiempo, +5% BPM |

Además cada etapa tiene su propia armonía en `MUSIC`: raíz, progresión de 4 acordes y
escala (trópico en mayor, noche en menor, fiesta en frigio). Al soltar un powerup suena un
barrido ascendente (`MUS.riser()`). En el menú y entre etapas la música baja sola a ~76 BPM.

Para ajustarla: `MUS.tempo()` para la curva de BPM, `MUS.bar()` para los patrones de cada
instrumento, `MUSIC` para la armonía, y `this.master.gain` para el volumen general.
`M` silencia todo.

## Estructura del juego

3 etapas con tema y paleta propios, cada una termina en un arco de **META**:

1. **TRÓPICO LOKO** (700 m) — atardecer naranja, mar turquesa
2. **NOCHE LOKA** (900 m) — neón morado/magenta
3. **FIESTA XL** (1150 m) — dorado y rojo

Pasas las 3 → pantalla de victoria **LARGA VIDA AL REY**. 3 coronas = vidas; cada etapa
superada devuelve una. El récord se guarda en `localStorage`.

## Dónde tocar para ajustar

Todo está agrupado arriba del `<script>`:

| Qué | Dónde |
|---|---|
| Colores por etapa | `THEMES` |
| Camo de la marca | `CAMO` |
| Largo de etapas | `STAGE_LEN` |
| Latas para cargar | `CHARGE_MAX` |
| Duraciones/nombres de powerups | `POWERS`, orden en `POWER_ORDER` |
| Velocidad y curva de dificultad | `baseSpeed()` |
| Salto | `GRAV`, `JUMP_V` |
| Tamaños del mundo | `LANE_HW`, `ROAD_HW`, `REY_H/W`, `OB`, `CAN_H` |
| Cámara | `CAM_DEPTH`, `CAM_Y`, `CAM_BACK`, `HORIZON` |
| Versión de música por defecto | `MUSIC_DEFAULT` en `index.html` |
| Mood de cada etapa | `VIBES` en `music-v2.js` |
| Continuidad (tema y progresión) | `MOTIF`, `PROG`, `TONIC` |
| Curva de BPM | `MUS.tempo()` |
| Patrones de instrumentos | `MUS.bar()` |
| Diseño de niveles | `PATTERNS` (cada entrada devuelve obstáculos + latas a partir de un `z`) |
| Ritmo entre patrones | `generate()` — el `genZ += rnd(21,30)` |

### Agregar un patrón nuevo

Cada patrón es una función que recibe la `z` de arranque y devuelve entidades. Helpers:
`obst(z, carril, tipo)` con tipo `'block' | 'jump' | 'slide'`, `can(z, carril, altura)`,
`pw(z, carril)`. Carriles: `-1`, `0`, `1`.

```js
z0 => {                                   // túnel: agáchate y recoge
  const l = pick([-1,0,1]);
  const o = [obst(z0, l, 'slide')];
  for (let i = 0; i < 8; i++) o.push(can(z0 - 3 + i*1.2, l, .85));
  return o;
}
```

## Notas

- El menú corre en **modo atracción**: el Rey juega solo de fondo.
- La proyección es pseudo-3D isotrópica (`proj()` + `U()`), misma escala en X y en Y —
  si la cambias, el mundo se deforma.
- Pieza de ficción de marca. Lleva aviso +18 / consumo responsable en el menú.
