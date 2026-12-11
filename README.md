# Quisper

Juego musical con cartas: escaneas el QR de una carta, la canción suena en Spotify sin mostrar el título y luego revelas el año, el título y el artista. Edición peruana, 222 canciones de 1913 a hoy.

En línea: https://quisper.netlify.app

## Archivos

- `index.html`: la página que publica Netlify. Se genera; no se edita a mano.
- `fuente/template.html`: diseño y código de la página.
- `fuente/data.txt`: una canción por línea, `título|artista|año|id de Spotify|id de Deezer`.
- `fuente/build.py`: junta la plantilla y la lista y escribe `index.html`.

## Hacer un cambio

1. Edita `fuente/template.html` o `fuente/data.txt`.
2. Ejecuta `python fuente/build.py`.
3. Haz commit y push: Netlify publica solo.

Para usar Spotify hace falta Premium y la app del panel de desarrolladores de Spotify con la Redirect URI `https://quisper.netlify.app/`.
