# Modo offline

Copia de solo lectura de la tienda para abrirla **sin conexión**: binders, decks,
álbumes, Wanted e inversiones, más el duelo de 1 jugador y Magic, con sus imágenes.

Todo vive en `docs/offline/`. **No modifica ninguna vista del sitio**: las páginas de
aquí son copias propias que reutilizan los mismos `js/` y `css/` del proyecto.

No hay que instalar nada (ni APK ni extensión): es la misma web, en el mismo
navegador, y funciona cuando no hay red.

---

## 1. Cómo se usa

Todo se hace desde el panel, en **dos pasos**. No hay mosaicos nuevos en el
inicio ni botones sueltos: al pulsar **Offline** el panel te dice qué toca.

**Paso 1 · Instalar la app.** El panel muestra un solo botón, **Instalar app**.
Si el navegador no ofrece su propio aviso, el enlace «Continuar sin instalar»
deja seguir igual (y no vuelve a preguntar).

**Paso 2 · Descargar los datos.** Una vez instalada (o si se siguió sin
instalar), el panel cambia a **Descargar**. Ahí baja decks, binders, álbumes,
Wanted, inversiones y sus imágenes. Nada se descarga solo: si no se pulsa, no
baja nada.

**Paso 3 · Lista.** Con la copia hecha el panel solo muestra el estado
(**Al día** y la fecha) y un botón discreto **Actualizar ahora** como respaldo.

Después se abre desde el **icono** de la app, sin escribir ninguna dirección ni
tener internet.

### Instalarla

El navegador ofrece el aviso al pulsar **Instalar app** en el panel. Si no
aparece, el mismo panel explica los pasos del menú («Instalar aplicación» o
«Añadir a pantalla de inicio»). Sin APK ni tiendas.

El nombre de tienda se recuerda: si se entra con `?store=toonShop`, la app
instalada (que abre sin parámetros) ya lo tiene puesto.

### Actualizar

**Solo cuando tú quieras.** El panel tiene el botón **Actualizar ahora**: baja
los cambios nuevos (cartas, decks, precios) y las imágenes que falten. Las que
ya estaban no se vuelven a descargar.

No se actualiza sola a propósito: así no gasta datos ni batería de fondo. Si no
pulsas, la copia sigue como estaba y se puede usar igual sin internet.

Los archivos de la app (el caparazón) sí se refrescan solos cuando hay una
versión nueva, porque sin eso la app no podría arrancar sin internet. Son unos
pocos MB y solo ocurre tras una actualización del sitio.

---

## 2. Qué incluye

| Vista | Qué se puede hacer |
|---|---|
| **Binders** | menú de binders, álbum con flip, modos binder / vikingSlide / lista, popup de carta |
| **Decks** | menú de decks, vista de deck, modo lista, **Probar Deck** → duelo |
| **Álbumes** | menú de álbumes, álbum con flip y popup de carta |
| **Wanted** | todas las listas con sus cartas y el popup |
| **Inversiones** | menú de colecciones, álbum con flip, slide, lista, popup con precio |
| **Jugar** | `configDuel.html` con todos los decks y el tablero (`duel.html` o `duelmobile.html` según el dispositivo) |
| **Libre** | `configMagic.html` y `magic.html` con todos los decks |

No incluye: carrito y pagos, subastas, preventas, productos sellados, claims,
eventos, panel de administración ni multijugador. En el duelo, compartir sala y
el chat no hacen nada (no hay servidor).

---

## 3. Cómo funciona

- **Datos:** `js/offline-sync.js` lee las tablas por la API REST (clave pública) y
  guarda una copia en **IndexedDB** (`offline-db.js`). `js/offline-supabase.js`
  sustituye al cliente de Supabase y responde a las mismas consultas
  (`select`, `eq`, `in`, `order`, `limit`, `maybeSingle`…) desde esa copia.
  Por eso las vistas funcionan sin cambios: creen que hablan con la base.
- **Imágenes:** se descargan una vez y se guardan como blobs en **IndexedDB**
  (misma base, almacén `images`). El Service Worker (`offline-sw.js`) las sirve
  desde ahí cuando no hay red.
  Se usa IndexedDB y no Cache Storage a propósito: el Service Worker del sitio
  (`docs/sw.js`) borra en su `activate` las cachés que no son suyas, así que una
  copia guardada en Cache Storage desaparecería al abrir la web normal.
  (`sw.js` además excluye a propósito las cachés `viking-offline-*`.)
- **Archivos de la app** (HTML, CSS, JS, fuentes, librerías): caché
  `viking-offline-shell-v1`, que se rellena al sincronizar.
- **Optimización:** las imágenes se piden a un proxy con `w=400` + `webp` + `q=72`,
  así una carta pesa ~25-40 KB en vez de 200-400 KB. Con ~2000 imágenes el
  paquete ronda **60-90 MB**.
- **Campos con varias URLs:** `custom_mask_url` (máscaras por zona) y algunos
  `extra_images` antiguos guardan varias direcciones separadas por `;`. Se
  separan antes de descargar: si se piden pegadas, la petición no existe y la
  imagen se quedaba fuera de la copia.
- **Imágenes que fallan:** primero se reintenta por el proxy de imágenes (el CDN
  de TCGdex a veces contesta `503` a la petición directa) y después se busca la
  **misma carta por nombre** en las bases externas (Yu-Gi-Oh!: YGOPRODeck por
  id/nombre; Pokémon: pokemontcg.io) y se guarda con la URL original, así la app
  sigue pidiendo su dirección y recibe la carta de verdad. Solo si no aparece en
  ninguna base se muestra el dorso genérico y la URL se reintenta a los 7 días.
  El panel informa cuántas se recuperaron así.
- **Mangas y tapas:** las URLs de mangas (`decks.sleeves`) se descargan con el
  resto, y las tapas de Yu-Gi-Oh! / Pokémon (`img/bocabajo.jpg`,
  `img/pokeBocaAbajo.jpg`) van en el caparazón. Un deck sin mangas usa la tapa.
- **PWA:** `manifest.webmanifest` + Service Worker con alcance `/offline/`.
  Si se quiere abrir como app, el navegador permite añadirla a la pantalla de
  inicio; no hay nada que instalar aparte.

---

## 4. Límites a tener en cuenta

- Hace falta **una primera sincronización con internet**; sin ella no hay copia.
- El navegador limita el espacio por sitio (Chrome ~60 % del disco libre). Si se
  llena, la descarga avisa y hay que borrar la copia o liberar espacio.
- Algunas imágenes externas (TCGdex / YGOPRODeck / Cloudinary) pueden faltar en su
  origen; el panel lo indica al final y el resto de la copia queda completo.
- Es de **solo lectura**: los cambios se hacen en la app normal con internet y se
  bajan al volver a sincronizar.

---

## 5. Mantenimiento

- `rebuild-html.py` vuelve a generar las páginas de `docs/offline/` a partir de
  las del sitio (por si cambia `public.html`, `duel.html`, etc.):

  ```bash
  cd docs && python3 offline/rebuild-html.py
  ```

- Después de tocar **cualquier** archivo de `offline/`, de `js/` o de `css/`,
  sube el número en `offline/js/offline-version.js`. El Service Worker borra el
  caparazón viejo y la próxima carga con internet trae los archivos nuevos.

- `offline/img/` y `offline/images/` son copias de los assets que el duelo
  referencia con ruta **relativa** (`img/bocabajo.jpg`, máscaras, tokens). Si
  cambian en el proyecto, cópialos otra vez aquí.

- Archivos principales:

  | Archivo | Función |
  |---|---|
  | `offline-sw.js` | Service Worker: caparazón, imágenes y respaldo sin red |
  | `js/offline-sync.js` | descarga de datos + imágenes y estado de la copia |
  | `js/offline-db.js` | almacén local en IndexedDB (tablas, metadatos e imágenes) |
  | `js/offline-supabase.js` | cliente de datos compatible con las vistas |
  | `js/offline-ui.js` | botón, panel de descarga, aviso "Sin conexión" y accesos a duelo/Magic |
  | `offline.css` | estilos del panel y del aviso |
  | `js/offline-version.js` | versión del caparazón |
