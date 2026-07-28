# TROPICAL four Loko XL — EL REY RUNNER

Endless runner de 3 carriles estilo Subway Surfers. Corres como **El Rey** (el gorila
coronado) por un muelle tropical, y la **lata four Loko XL** es tu compañero: la cargas
con las latas que recoges y ella te suelta powerups.

Todo vive en un solo archivo: **`index.html`**. Sin dependencias, sin build, sin assets
externos — los gráficos y el audio se dibujan/sintetizan por código, así que funciona
offline y se puede subir tal cual a cualquier hosting.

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

## Música adaptativa

No hay ningún archivo de audio. La banda sonora es un **secuenciador propio sobre
WebAudio** (`MUS` + las voces `vKick` / `vSnare` / `vHat` / `vBass` / `vLead` / `vPad`),
así que el tempo es una variable y puede moverse en vivo — cosa que un MP3 no puede hacer
sin desafinarse.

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
| Curva de BPM | `MUS.tempo()` |
| Patrones de instrumentos | `MUS.bar()` |
| Armonía por etapa | `MUSIC` |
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
