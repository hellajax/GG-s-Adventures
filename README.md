# GG's Adventures

Juego de mecanografía en el navegador. Las palabras aparecen desde los bordes de la pantalla y avanzan hacia tu personaje: escribilas antes de que lo toquen. Cuantos más puntos sumás, más rápido se vuelve. Se puede jugar en la computadora y en el celular.

### [▶ Jugar ahora](https://hellajax.github.io/GG-s-Adventures/)

![Partida en curso](docs/partida.png)

## Cómo se juega

1. Tocá **Iniciar Juego** y elegí un personaje.
2. Escribí la primera letra de una palabra: queda marcada como **objetivo** y solo esa avanza hasta que la completes. Si varias empiezan igual, se elige la más cercana al personaje.
3. Tenés **3 vidas**. Cada palabra que toca al personaje te quita una.
4. **Esc** (o el botón **II**) pausa la partida.

Cada palabra da **10 puntos + 1 por letra**. Cada 50 puntos el juego sube de nivel: las palabras se mueven más rápido, aparecen más seguido y se vuelven más largas.

## Personajes

![Selección de personaje](docs/personajes.png)

Cada personaje suma su propio vocabulario a la partida:

| Personaje | Palabras extra |
|---|---|
| **GG** | Técnicas: docker, ansible, php, servidor… |
| **Pajares** | De gestión de proyectos: gantt, backlog, pert, cpm… |

Los personajes son pixel art propio.

## Estadísticas y récord

![Pantalla de game over](docs/game-over.png)

Al terminar, el juego muestra las **palabras por minuto** (PPM), la **precisión** y las **palabras completadas**. El tiempo en pausa no cuenta. El **récord** se guarda en el navegador y aparece en el menú.

## Características

- **Palabra objetivo:** la mecánica de los juegos de mecanografía clásicos. Las teclas equivocadas hacen temblar la palabra y bajan la precisión.
- **Dificultad progresiva:** velocidad, frecuencia y largo de las palabras aumentan con el puntaje.
- **Palabras especiales:** algunos nombres tienen su propio color y sonido.
- **Sonido:** música de fondo y efectos, con un botón para silenciar que se recuerda entre visitas.
- **Celular:** un campo de texto invisible abre el teclado del teléfono, y la pantalla se adapta al espacio que queda libre.
- **Pausa automática** si cambiás de pestaña.

## Tecnologías

HTML, CSS y JavaScript puro, sin librerías ni frameworks.

- El movimiento se hace con un bucle de `requestAnimationFrame` que usa el tiempo real entre cuadros, así la velocidad es la misma en cualquier pantalla.
- El récord y la preferencia de sonido se guardan con `localStorage`.

## Correrlo localmente

No necesita instalación. Cloná el repo y abrí `html/index.html` en el navegador.
