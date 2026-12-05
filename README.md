# GG's Adventures

Juego de mecanografía en el navegador. Las palabras aparecen desde los bordes de la pantalla y avanzan hacia tu personaje: escribilas antes de que lo toquen. Cuanto más puntos sumás, más rápido se vuelve.

### [▶ Jugar ahora](https://hellajax.github.io/GG-s-Adventures/)

![Partida en curso](docs/partida.png)

## Cómo se juega

1. Tocá **Iniciar Juego** y elegí un personaje.
2. Escribí con el teclado las palabras que se acercan. Las letras que ya escribiste se iluminan.
3. Si una palabra llega al personaje, se termina la partida.

Cada palabra da **10 puntos + 1 por letra**. Cada 50 puntos el juego sube de nivel: las palabras se mueven más rápido, aparecen más seguido y se vuelven más largas.

## Personajes

![Selección de personaje](docs/personajes.png)

Cada personaje suma su propio vocabulario a la partida:

| Personaje | Palabras extra |
|---|---|
| **GG** | Técnicas: docker, ansible, php, servidor… |
| **Pajares** | De gestión de proyectos: gantt, backlog, pert, cpm… |

Los personajes son pixel art propio.

## Características

- **Dificultad progresiva:** velocidad, frecuencia y largo de las palabras aumentan con el puntaje.
- **Palabras especiales:** algunos nombres tienen su propio color y sonido.
- **Sonido:** música de fondo y efectos al escribir, completar palabras, subir de nivel y perder.
- **Menú, selección de personaje y game over** con opción de reiniciar o volver al inicio.

## Tecnologías

HTML, CSS y JavaScript puro, sin librerías ni frameworks. Las animaciones se hacen moviendo elementos del DOM.

## Correrlo localmente

No necesita instalación. Cloná el repo y abrí `html/index.html` en el navegador.
