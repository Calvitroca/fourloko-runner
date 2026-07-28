# Activar el ranking global con Google

Esto es lo único que **yo no puedo hacer por ti**: requiere entrar con tu cuenta de Google
y hacer clics en la consola de Firebase. Son ~10 minutos. El código ya está escrito y
esperando; mientras no hagas esto, el juego sigue funcionando con la tabla local.

> Todo lo de abajo cabe en el plan gratuito (Spark).

---

## 1 · Crear el proyecto

1. Entra a <https://console.firebase.google.com> y dale **Agregar proyecto**.
2. Nómbralo por ejemplo `fourloko-runner`. Google Analytics puedes desactivarlo.

## 2 · Registrar la app web y copiar la config

1. Ya dentro del proyecto, clic en el ícono **`</>`** (Web).
2. Apodo: `el-rey-runner`. **No** marques Firebase Hosting.
3. Te va a mostrar un bloque `firebaseConfig = { … }`. Copia esos valores y pégalos en
   **`firebase-config.js`**, reemplazando los de ejemplo.

Esos datos son públicos por diseño, no son un secreto: lo que protege la tabla son las
reglas del paso 4, no esconder las llaves. Se pueden subir a GitHub sin problema.

## 3 · Prender el login con Google

1. Menú lateral → **Authentication** → **Comenzar**.
2. Pestaña **Sign-in method** → **Google** → activar → elige un correo de soporte → Guardar.
3. Pestaña **Settings** → **Authorized domains** → **Add domain** y agrega:
   - `calvitroca.github.io`

   (`localhost` ya viene incluido, para probar en tu compu.)

## 4 · Crear la base y poner las reglas

1. Menú lateral → **Firestore Database** → **Crear base de datos**.
2. Elige **modo producción** y la región `nam5` o `us-central`.
3. Ya creada, pestaña **Reglas**: borra lo que haya y pega **todo** el contenido del
   archivo `firestore.rules` de este repo. Dale **Publicar**.

Este paso es el importante: sin él, o la tabla queda cerrada, o queda abierta para que
cualquiera escriba lo que quiera.

## 5 · Publicar el juego

El login de Google y el backend **no funcionan con doble clic** (`file://`) — necesitan
http/https. Para publicarlo en GitHub Pages:

```bash
gh api -X POST repos/Calvitroca/fourloko-runner/pages -f "source[branch]=main" -f "source[path]=/"
```

Queda en `https://calvitroca.github.io/fourloko-runner/`.

## 6 · Probar

Abre esa URL. Al primer juego debe salir **Entrar con Google** en el recuadro del nombre.
Entra, juega una partida, y revisa en la consola de Firebase → Firestore que aparezca un
documento en la colección `scores` con tu uid.

Si algo falla, abre la consola del navegador: los errores de Firebase salen con el prefijo
`[four Loko]`.

---

## Sobre el concurso con premio

Las reglas de `firestore.rules` validan **en el servidor** que los números sean coherentes:
que el puntaje no exceda lo que dan esa distancia y esas latas, que no haya más latas de
las que alcanzan a aparecer, que sólo puedas mejorar tu propia marca y que ganar exija
haber llegado a la etapa 3.

Eso frena al que abre la consola y escribe `score: 99999999`. **No frena** a quien envíe
números falsos pero plausibles, porque el puntaje se calcula en la máquina del jugador y
eso no tiene arreglo desde el navegador.

Si el premio es real, las dos salidas honestas son:

1. **Final supervisada** (recomendado, y lo que hacen las activaciones de marca): la tabla
   online es pública e indicativa, y el premio se decide con los top 10 jugando en una
   tablet controlada. Cero trabajo extra de ingeniería.
2. **Validación por re-simulación**: el juego se vuelve determinista (semilla fija y paso
   de tiempo fijo), el cliente manda la secuencia de teclas, y una Cloud Function re-corre
   la partida y calcula el puntaje real. Es la única defensa técnica de verdad, cuesta un
   refactor del juego más la función de servidor, y aun así no impide que alguien programe
   un bot que juegue bien.

Dime cuál quieres y lo armamos.
