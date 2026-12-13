# Pokédex de Jacinta

Un regalo para Jacinta. Las 1.025 fichas, las ilustraciones, las fuentes y los gritos están en este repositorio. La aplicación funciona como un sitio estático y usa rutas relativas, incluso si se sirve desde una subcarpeta.

## Instalar en un iPad

1. Abrí [la Pokédex de Jacinta](https://pokedex-jacinta.vercel.app/) en Safari.
2. Tocá **Compartir** y elegí **Agregar a Inicio**. Si hace falta, tocá **Más** para ver esa opción.
3. Si aparece **Abrir como app web**, dejalo activado. Tocá **Agregar**.
4. Con Wi-Fi, abrí **Pokédex** desde su nuevo ícono. Dejala abierta hasta que diga **Lista para jugar sin conexión**. Ese mensaje también queda al pie de la página.

La primera descarga ocupa unos 45 MB. Incluye los cuatro juegos, las fichas, las imágenes normales y shiny, los gritos y el visor. Si se corta, **Reintentar** continúa con lo que falta. Si el iPad libera espacio y borra la copia, volvé a abrir la app con conexión.

Abrí el ícono para guardar la colección y los récords. En el iPad, Safari y la app instalada pueden tener datos separados. El progreso y las fotos se guardan en ese dispositivo, sin sincronización entre equipos.

## Probar en la compu

Desde la raíz del proyecto, levantá un servidor HTTP.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Abrí [la portada](http://127.0.0.1:8000/). Para cargar los módulos y los datos hace falta abrirla por HTTP o HTTPS. El sitio no requiere instalación de paquetes ni compilación.

En Vercel, `node build.mjs` prepara `public/` con los archivos del sitio y versiones separadas de la interfaz y del catálogo. Un cambio de diseño conserva la descarga de ilustraciones y sonidos. El servicio sin conexión requiere HTTPS o un servidor local en `localhost` o `127.0.0.1`.

## Explorar

- En **Inicio**, deslizá el dedo sobre el Pokémon o usá las flechas para cambiar de compañero. Tocá la imagen para que reaccione y el nombre para abrir su ficha.
- En **Pokédex**, buscá por nombre o número y combiná región y tipo con **Destacados**, **Favoritos** y **Los que tengo**. El corazón y la colección son independientes.
- Las 1.025 fichas usan las ilustraciones originales del proyecto. Tocá **Shiny** para cambiar los colores o **Llevar al inicio** para elegir a tu compañero de portada.
- **Relieve** permite inclinar la ilustración con el dedo. Tiene un ángulo limitado y necesita WebGL 2. La imagen original sigue disponible si el dispositivo no lo admite. **Carta** abre la carta holográfica. Tocala para leer el dorso. Volvé a tocar el botón activo para regresar a la ilustración.
- Con el foco en el relieve, usá las flechas izquierda y derecha para inclinarlo, Inicio para centrarlo y Enter o Espacio para animarlo. Fuera de él, las flechas pasan de ficha y Escape la cierra.
- El botón de sonido silencia los efectos automáticos. **Grito** permite escuchar una vez al Pokémon elegido. Se respeta la preferencia del dispositivo de reducir el movimiento.

## Juegos

| Juego | Cómo se juega | Récord |
| --- | --- | --- |
| ¿Quién es? | Reconocé la silueta. La pista muestra la inicial y descarta dos opciones. | Más aciertos en 10 rondas |
| Memotest | Formá 6, 8 o 10 parejas. Podés mirar todas las cartas una vez. | Menos intentos |
| ¡Atrapalo! | Buscá al compañero indicado entre 6, 9 o 12 Pokémon. En medio y difícil se cambian de lugar. | Más aciertos en 10 rondas |
| Duelo Pokémon | Elegí quién gana según la característica de la ronda. Al responder se ven los dos valores. | Más aciertos en 10 rondas |

Cada juego guarda un récord por nivel. Completar una partida suma de una a tres estrellas. En **Mi colección** también hay medallas por terminar una partida y por probar los cuatro juegos.

## Datos personales y compatibilidad

Las fotos y las marcas de la colección se conservan en IndexedDB, en `pokedex-jacinta`, almacén `items`. Los récords, los favoritos y las preferencias usan `localStorage` con el prefijo `pkj-`. Se mantienen las claves anteriores de los récords fáciles. Las fotos se procesan en el dispositivo y no se envían a un servidor.

Estos datos pertenecen al navegador y al origen web. Una vista previa en otra dirección empieza vacía. Para que aparezca la colección previa, usá el mismo navegador y el mismo dominio, protocolo y puerto. Borrar los datos del sitio también elimina la colección local.

## Cambios y pruebas

La dedicatoria se edita en `src/app.js`. `src/figures.js` localiza cada ilustración en las láminas de `hd/`. El visor de `src/viewer.js` se carga al activar el relieve. `src/games.js` gestiona las partidas y sus temporizadores.

Para ejecutar las pruebas de forma opcional con Python y Playwright, usá un entorno virtual.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/test_app.py
```

También se puede indicar un ejecutable Chromium existente con `CHROMIUM_PATH`. Las pruebas levantan un servidor local temporal y usan perfiles aislados.

## Créditos

Pokémon y sus nombres son marcas de Nintendo, Game Freak y The Pokémon Company. Proyecto personal de fans sin afiliación oficial. Datos, imágenes y gritos procedentes de los recursos de PokéAPI que ya estaban incluidos en el proyecto. El paisaje es una ilustración nueva.

Se incluye [Three.js r180](vendor/three-LICENSE.txt) bajo licencia MIT, junto con las fuentes [Fredoka](assets/fredoka-LICENSE.txt) y [Nunito](assets/nunito-LICENSE.txt) bajo SIL Open Font License.
