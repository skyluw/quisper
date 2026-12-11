# Quisper

Juego musical con cartas: escaneas el QR de una carta, suena un adelanto de 30 segundos de la canción sin mostrar el título y luego revelas el año, el título y el artista. Edición peruana, 222 canciones de 1913 a hoy.

En línea: https://quisper.netlify.app

## Archivos

- `index.html`: la página que publica Netlify. Se genera; no se edita a mano.
- `fuente/template.html`: diseño y código de la página.
- `fuente/data.txt`: una canción por línea, `título|artista|año|id de Spotify|id de Deezer|id de iTunes`. El id de Spotify es el que trae el QR de la carta y sirve para reconocerla; el sonido sale de Deezer y, si falla, de iTunes.
- `fuente/build.py`: junta la plantilla y la lista y escribe `index.html`.

## Hacer un cambio

1. Edita `fuente/template.html` o `fuente/data.txt`.
2. Ejecuta `python fuente/build.py`.
3. Haz commit y push: Netlify publica solo.

