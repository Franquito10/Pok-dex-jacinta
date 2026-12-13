# Pokédex de Jacinta

Un regalo para Jacinta. Las 1.025 fichas, las ilustraciones, las fuentes y los gritos están en este repositorio. La aplicación funciona como un sitio estático y usa rutas relativas, incluso si se sirve desde una subcarpeta.

## Probar en la compu

Desde la raíz del proyecto, levantá un servidor HTTP.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Abrí [la portada](http://127.0.0.1:8000/). Para cargar los módulos y los datos hace falta abrirla por HTTP o HTTPS. El sitio no requiere instalación de paquetes ni compilación.

## Explorar

- En **Inicio**, las flechas cambian de compañero. Tocá su nombre para ver su ficha. Arrastrá sobre la figura para girarla y tocala para que reaccione. El segundo toque hace una vuelta en el aire.
- En **Pokédex**, combiná región, tipo, nombre o número con **Figuras 3D**, **Favoritos** y **Los que tengo**. El corazón y la colección son independientes.
- En una ficha, **3D** ofrece giro completo para 18 figuras articuladas. Las otras 1.007 fichas ofrecen **Relieve**, una malla frontal con profundidad calculada a partir del contorno de cada ilustración. Se puede inclinar dentro de un ángulo limitado. Ambas vistas tienen variante shiny.
- Tocá el botón activo para volver a la ilustración 2D. Si WebGL 2 no está disponible, se muestra esta vista automáticamente. **Carta** abre la carta holográfica. Tocala para leer el dorso.
- Con el foco en la figura, usá las flechas para girarla, Inicio para centrarla y Enter o Espacio para animarla. Fuera de ella, las flechas pasan de ficha y Escape la cierra.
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

La dedicatoria se edita en `src/app.js`. Las figuras se definen en `src/figures.js`. El motor en `src/viewer.js` se carga al abrir una vista que lo necesita. `src/games.js` gestiona las partidas y sus temporizadores.

Para ejecutar las pruebas de forma opcional con Python y Playwright, usá un entorno virtual.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/test_app.py
```

También se puede indicar un ejecutable Chromium existente con `CHROMIUM_PATH`. Las pruebas levantan un servidor local temporal y usan perfiles aislados.

## Créditos

Pokémon y sus nombres son marcas de Nintendo, Game Freak y The Pokémon Company. Proyecto personal de fans sin afiliación oficial. Datos, imágenes y gritos procedentes de los recursos de PokéAPI que ya estaban incluidos en el proyecto. Las figuras son interpretaciones geométricas creadas a partir de esas imágenes. El paisaje es una ilustración nueva.

Se incluye [Three.js r180](vendor/three-LICENSE.txt) bajo licencia MIT, junto con las fuentes [Fredoka](assets/fredoka-LICENSE.txt) y [Nunito](assets/nunito-LICENSE.txt) bajo SIL Open Font License.
