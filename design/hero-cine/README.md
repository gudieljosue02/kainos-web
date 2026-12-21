# Hero "Ayer y Hoy", versión cine

Hero con scroll construido sobre dos fotografías de la misma sala:

- `imagenes/ayer.webp`: plano cercano del ultrasonido de carro viejo.
- `imagenes/hoy-es.webp` y `imagenes/hoy-en.webp`: plano más abierto de la sala con la tableta de Alethia
  delante ("IA ACTIVADA" y "AI ACTIVATED").

La cámara arranca en el ultrasonido viejo, una onda de partículas azules sale de su pantalla y cruza la
sala, la cámara se aleja hacia el plano abierto, parte de las partículas dibuja el contorno y la pantalla
de la tableta y la tableta entra en foco; una banda de luz recorre su pantalla al activarse la IA. El
selector ES y EN de la barra cambia los textos y la imagen de la tableta.

El resultado es un solo archivo autocontenido: `../prototipos/hero-ayer-hoy-cine.html`.

## Configuración (`scene.json`)

Todo está en píxeles de la foto "hoy" (2000 x 1125).

- `match`: cómo encaja la foto "ayer" dentro de "hoy" (escala y desplazamiento), medido haciendo coincidir
  la pantalla del monitor viejo en ambas fotos.
- `tablet` y `tabletRadius`: rectángulo y radio de las esquinas de la tableta.
- `screen`: rectángulo de la pantalla de la tableta (ahí pasa la banda de luz).
- `path`: puntos por donde pasa la onda; el primero es la pantalla del monitor viejo. Mientras la tableta
  es sólida, la onda pasa por detrás de ella.
- `handoff`: tramo de la onda (de 0 a 1) cuyas partículas dibujan la tableta.
- `camera.wide` (escritorio) y `camera.tall` (celular): encuadre inicial y final (`c` punto de la foto,
  `s` dónde cae en la pantalla, `k` zoom relativo a cubrir la pantalla) y los tramos del scroll para el
  movimiento, el traspaso de partículas, el foco de la tableta y la entrada y salida de cada texto.

Las marcas del fabricante que aparecían en las fotos (en el carro) se difuminaron antes de exportar.

## Generar el archivo

`npm install` y `npm run build`.
