# Quisper

Juego musical con cartas: escaneas el QR de una carta, suena un adelanto de 30 segundos de la canción sin mostrar el título y luego revelas el año, el título y el artista. Edición peruana, 222 canciones de 1913 a hoy.

En línea: https://quisper.netlify.app

## Archivos

- `index.html`: la estructura de la página.
- `estilos.css`: colores, letras y diseño.
- `app.js`: escáner de QR, sonido y revelar.
- `canciones.txt`: una carta por línea, `título|artista|año|id de Spotify|id de Deezer|id de iTunes`.
  - El id de Spotify es el que trae el QR de la carta y sirve para reconocerla.
  - El sonido sale de Deezer y, si falla, de iTunes. Un id vacío significa que no está en ese servicio.
- `jsQR.js`: lector de QR ([jsQR 1.4.0](https://github.com/cozmo/jsQR), licencia Apache 2.0), guardado aquí para no depender de otro sitio.
- `netlify.toml`: le dice a Netlify que publique la carpeta tal cual.
- `manifest.webmanifest`, `sw.js` e `iconos/`: permiten instalar Quisper en la pantalla de inicio y abrirlo sin señal. `sw.js` siempre busca primero la versión nueva en internet.

## Hacer un cambio

1. Edita el archivo que corresponda; por ejemplo, para corregir un año, la línea de esa carta en `canciones.txt`.
2. Haz commit y push a `main`: Netlify publica solo.

No hace falta ningún paso de armado.
