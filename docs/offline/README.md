# Modo offline

Copia de solo lectura de la tienda para abrirla **sin conexión**: binders, decks,
álbumes, Wanted e inversiones, más el duelo de 1 jugador y Magic, con sus imágenes.

Todo vive en `docs/offline/`. **No modifica ninguna vista del sitio**: las páginas de
aquí son copias propias que reutilizan los mismos `js/` y `css/` del proyecto.

No hay que instalar nada (ni APK ni extensión): es la misma web, en el mismo
navegador, y funciona cuando no hay red.

---

## 1. Cómo se usa

**La primera vez.** En el panel se toca el slot **Offline**. Ahí, si la app
todavía no está instalada, aparece la guía con el botón **Instalar ahora**
(pasos de Android, iPhone/iPad y PC si el navegador no muestra su aviso). Al
instalarla, **la descarga empieza sola**: solo se ve la barra con el título
**Descargando**, y la ventana se cierra al terminar.

Si en ese momento se elige «Continuar sin instalar», queda un botón verde
**Instalar app** abajo a la izquierda para hacerlo cuando se quiera. Ese botón
no aparece dentro de la app ya instalada.

La guía de instalación sale **una sola vez**: ya instalada la app, o después de
verla, no vuelve a aparecer al entrar ni al recargar.

**Después.** Se abre desde el **icono** de la app, sin escribir ninguna
dirección y sin internet.

**Actualizar.** El botón de la esquina dice **Actualizar**. Al tocarlo aparece
solo la barra de progreso (con el título **Actualizando**); al terminar se
cierra. No hay nada más en esa ventana: ni pasos, ni estado, ni botones.

Nada se descarga ni se actualiza solo: la copia cambia cuando pulsas
**Actualizar**.

### Instalarla

Se instala desde el navegador, sin tiendas ni archivos: menú «Instalar
aplicación» en Android/PC, o «Añadir a pantalla de inicio» en iPhone/iPad. La
guía del propio panel lo explica con los tres casos.

### Actualizar

Solo cuando tú quieras. Baja los cambios nuevos (cartas, decks, precios) y las
imágenes que falten; las que ya estaban no se vuelven a descargar. Si una
imagen no se pudo bajar, se reintenta en la siguiente actualización pasada una
hora.

Los archivos de la app (el caparazón) sí se refrescan solos cuando hay una
versión nueva, porque sin eso la app no podría arrancar sin internet.

La ventana de progreso se queda al menos 1,2 s en pantalla, para que se vea
aunque no haya nada nuevo que bajar.

### Por qué a veces «no descarga»

La descarga completa ocurre **la primera vez** (o si se borran los datos de la
app). Después, al abrir no baja nada: la copia ya está y el punto del botón sale
verde. Solo **Actualizar** trae lo nuevo, y baja únicamente lo que falte. El
número que se ve durante la descarga son imágenes **únicas**: una carta repetida
en varios decks cuenta una vez.

## 2. Qué incluye

| Vista | Qué se puede hacer |
|---|---|
| **Binders** | menú de binders, álbum con flip, modos binder / vikingSlide / lista, popup de carta |
| **Decks** | menú de decks, vista de deck, modo lista, **Probar Deck** → duelo |
| **Wanted** | todas las listas con sus cartas y el popup |
| **Inversiones** | menú de colecciones, álbum con flip, slide, lista, popup con precio |
| **Asistente** | el modelo 3D de la esquina (el elegido por la tienda): se puede girar con el dedo, cambiar de tamaño y abrir el detalle. En sus opciones están **Jugar** (`configDuel.html`, el tablero según el dispositivo), **Libre** (`configMagic.html`) y **Ajedrez** (`configAjedrez.html`, donde se elige modo, dificultad y set de piezas antes del tablero). El chat y el escaneo no se ofrecen porque necesitan la IA en línea. |
| **Ajedrez** | configurador propio (`configAjedrez.html`): 1 jugador o contra la IA, dificultad y set de piezas; después abre `ajedrez.html`. Los sets custom se descargan con sus imágenes y se pueden elegir sin conexión. |
| **Fondos y stickers** | los que la tienda tenga publicados en sus slots: se ven en el inicio igual que con internet. |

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
- **Asistente 3D:** se guarda solo el modelo elegido por la tienda (uno) y sus
  archivos: `.glb` normalmente, o `.gltf` + buffer + texturas si es de los
  antiguos. Queda en el almacén `models` y el visor ligero lo carga desde ahí;
  no se vuelve a pedir al CDN si la URL no cambió. El visor (Three.js) y el
  decodificador Draco están vendorizados en `offline/vendor/`, así que tampoco
  se piden a un CDN. Es el único coste extra: **0,7–2,4 MB** (hasta ~8,8 MB el
  único `.gltf` antiguo) la primera vez.
- **Fondos y stickers:** salen de `store_customizations` (ya se sincronizaba) y
  sus imágenes se bajan con el resto, en `w=450`, una sola vez. No se descarga
  el catálogo completo de fondos, solo los que la tienda tiene puestos.
- **Ajedrez:** se guarda la tabla `chess_piece_sets` completa y sus imágenes
  (`pieces` y `preview_url`). En la copia sin conexión los sets descargados se muestran
  desbloqueados, porque es la biblioteca privada del dueño; el motor y el
  worker de la IA van en el caparazón, así que también juega contra la IA.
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
- El asistente 3D y los fondos/stickers se bajan **una sola vez**: si la tienda
  no cambia el modelo ni la personalización, las siguientes actualizaciones no
  vuelven a pedirlos.

---

## 5. Mantenimiento

- `rebuild-html.py` vuelve a generar las páginas de `docs/offline/` a partir de
  las del sitio (por si cambia `public.html`, `duel.html`, etc.):

  ```bash
  cd docs && python3 offline/rebuild-html.py
  ```

- Después de tocar **cualquier** archivo de `offline/`, de `js/` o de `css/`,
  sube el número en `offline/js/offline-version.js` (ahora `v55`). La próxima carga con
  internet vuelve a llenar el caparazón encima del anterior; el viejo se
  conserva hasta que el nuevo esté completo, así abrir sin red no rompe el
  duelo ni el asistente.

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
  | `js/offline-ui.js` | botón, panel de descarga, aviso "Sin conexión" y accesos a duelo/Magic/Ajedrez |
  | `offline.css` | estilos del panel y del aviso |
  | `js/offline-version.js` | versión del caparazón |
