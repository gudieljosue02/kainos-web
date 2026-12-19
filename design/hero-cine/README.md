# Hero "Ayer y Hoy", versión cine

Transición del hero sobre imágenes: un ultrasonido viejo en una clínica oscura, una onda de partículas
azul que sale de su pantalla con el scroll, y la tableta con la app de Alethia, que se forma con esas
partículas y enciende la lectura de la IA en perspectiva sobre su pantalla.

El resultado es un solo archivo autocontenido: `../prototipos/hero-ayer-hoy-cine.html`.

## Cambiar las imágenes

1. Copia las imágenes en `imagenes/`.
2. En `scene.json`, todo está en píxeles de la imagen de fondo:
   - `size`: ancho y alto de la imagen de fondo.
   - `plate`: la imagen de fondo (el ultrasonido viejo en la escena, sin tableta).
   - `tablet`: `null` dibuja una tableta provisional. Con la imagen real de la tableta (PNG con fondo
     transparente, en el mismo encuadre que el fondo) usa `{ "src": "imagenes/tableta.png", "rect": [x, y, ancho, alto] }`.
   - `body`: las cuatro esquinas de la tableta (arriba izquierda, arriba derecha, abajo derecha, abajo izquierda).
   - `screen`: las cuatro esquinas de la pantalla, en el mismo orden. Ahí se coloca la app.
   - `path`: los puntos por donde pasa la onda; el primero es la pantalla del ultrasonido viejo.
   - `handoff`: el tramo de la onda (de 0 a 1) cuyas partículas forman la tableta.
   - `focusStart` y `focusEnd`: en el celular, el encuadre pasa del ultrasonido a la tableta.
3. `npm install` y `npm run build`.

`imagenes/fondo-provisional.webp` es un render de prueba para ajustar la transición; se reemplaza por
las imágenes definitivas.
