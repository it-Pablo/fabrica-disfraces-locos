# Fábrica de Disfraces Locos — Documento de diseño

Juego educativo web para 1.º grado (6 a 7 años). El jugador compra las 4 partes de un
disfraz disparatado pagando con monedas el **precio exacto** de cada prenda. Practica
cálculo mental (sumar hasta un número, descomponer cantidades) y manejo de dinero en pesos.

Todas las ilustraciones (SVG), los efectos de sonido (sintetizados con Web Audio) y las
voces (Kokoro `em_alex`) son propios del proyecto.

## 1. Técnica

| Tema | Decisión |
|---|---|
| Stack | Vite + TypeScript, sin frameworks. Todo se dibuja en un único `<svg viewBox="0 0 800 600">` que escala al tamaño de la ventana. |
| Offline | Sin CDNs ni fuentes externas. Voces en `assets/audio/*.mp3`, efectos generados en tiempo real con Web Audio. |
| Publicación | `base: './'` y `publicDir: 'assets'` en `vite.config.ts`, así `dist/` funciona en GitHub Pages en cualquier subruta. |
| Guardado | `localStorage`, clave `fabrica-disfraces-locos-v1`. |
| Texto | Todo en IMPRENTA MAYÚSCULA, sans-serif gruesa (Arial Black / Verdana) y grande. |

## 2. Pantalla (800 × 600)

```
┌──────────────────────────────────────────────────────────────────┐
│ [📒 LIBRO]  [NIVEL 1][NIVEL 2 🔒][NIVEL 3 🔒][NIVEL 4 🔒]  ◯ ◯ ◯ ◯ │  barra superior
├────────────┬──────────────────────────┬──────────────────────────┤
│  MÁQUINA   │  FÁBRICA DE DISFRACES     │ 1. CABEZA   [$ 7][🎩][▶] │
│  [ $ 12 ]  │       ┌───────────┐       │ 2. OJOS     [$ 4][👓][▶] │
│   ranura   │       │   busto   │       │ 3. NARIZ/BOCA[$9][👃][▶] │
│            │       └───────────┘       │ 4. CUERPO   [$20][👕][▶] │
│ [DEVOLVER] │   ✋ mano con monedas       │                          │
└────────────┴──────────────────────────┴──────────────────────────┘
```

- **Barra superior:** botón LIBRO (cuaderno), 4 botones de nivel con candado mientras
  estén bloqueados, y 4 medallones que se llenan con cada disfraz terminado.
- **Izquierda – máquina de monedas:** visor con lo ingresado, ranura animada, botón
  **DEVOLVER** y el cartel **NO DA VUELTO**.
- **Centro – escenario:** marco teatral con telón y un busto maniquí. Capas (de abajo
  hacia arriba): busto → CUERPO → CABEZA → OJOS → NARIZ/BOCA.
- **Derecha – 4 filas:** 1. CABEZA, 2. OJOS, 3. NARIZ / BOCA, 4. CUERPO. Cada una con cartel de
  precio, dibujo de la prenda y flecha para rotar entre las 4 opciones de la tanda.
- **Mano con monedas:** emerge desde abajo, sobre la base del escenario, al elegir una fila.

## 3. Ciclo de juego

1. Al empezar cada disfraz se sortean **4 piezas por categoría** (16 en total) del banco
   de 80, cada una con su precio según el nivel.
2. El jugador rota opciones con las flechas y **toca una fila** para comprarla: la fila se
   resalta, el anfitrión dice el precio y aparece la mano con monedas.
3. Cada moneda tocada vuela a la ranura y suma en el visor.
   - **Menos que el precio:** el visor suma y la mano sigue visible.
   - **Precio exacto:** suena *¡clin-caja!*, la prenda vuela al busto, la fila queda
     marcada COMPRADO y la mano se guarda.
   - **Se pasa:** la mano se retira **inmediatamente**, el anfitrión pide tocar
     **DEVOLVER**. Mientras tanto todo lo demás queda bloqueado (si toca otra cosa, se le
     recuerda). DEVOLVER pone el visor en 0 y vuelve a mostrar la mano.
4. Con las 4 partes compradas, el disfraz se envuelve en un **paquete con moño**, vuela
   hasta el botón LIBRO y se guarda en la página del nivel. Se llena un medallón.
5. **4 disfraces = nivel ganado:** se desbloquea el siguiente y se pasa a él. Al ganar el
   nivel 4 hay un festejo final con confeti.

Detalles:
- Cambiar de opción con la flecha en la fila seleccionada devuelve las monedas puestas
  (el precio cambió).
- Tocar otra fila con monedas puestas también las devuelve (no se pierde dinero).
- Cambiar de nivel descarta el disfraz a medio armar.
- Un nivel ya ganado se puede volver a jugar: los nuevos disfraces reemplazan los del libro
  en orden, y los medallones arrancan en 0.

## 4. Niveles

| Nivel | Precios posibles | Monedas en la mano |
|---|---|---|
| 1 | 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40 | $1, $5, $10 |
| 2 | múltiplos de 5 del 5 al 60 | $1, $5, $10 |
| 3 | cualquier entero del 12 al 75 | $1, $2, $5, $10, $20 |
| 4 | cualquier entero del 35 al 99 | $1, $2, $5, $10, $20, $50 |

## 5. Banco de 80 piezas (SVG propio)

Todas comparten el sistema de coordenadas del busto (200 × 240), así encajan solas en su capa.

| CABEZA | OJOS | NARIZ / BOCA | CUERPO |
|---|---|---|---|
| Galera con flor | Anteojos redondos | Nariz de payaso | Traje de robot |
| Corona con joyas | Anteojos de corazón | Bigote enrulado | Capa de superhéroe |
| Orejas de conejo | Antifaz de héroe | Pico de pato | Moño gigante |
| Orejas de gato | Ojos saltones con resorte | Trompa de elefante | Disfraz de tigre |
| Antenas de marciano | Anteojos de estrella | Hocico de chancho | Traje de astronauta |
| Gorro de cumpleaños | Monóculo | Nariz de zanahoria | Vestido de princesa |
| Casco vikingo | Antifaz de carnaval | Bigotes de gato | Armadura |
| Sombrero pirata | Parche pirata | Sonrisa gigante | Traje de payaso |
| Gorro de chef | Antiparras con snorkel | Colmillos de vampiro | Disfraz de vaca |
| Gorra con hélice | Ojos de dibujito | Barba de mago | Camiseta de fútbol |
| Orejas de oso | Anteojos 3D | Lengua afuera | Traje pirata |
| Cuerno de unicornio | Lentes de sol | Pico de loro | Disfraz de abeja |
| Sombrero de mago | Ojo de cíclope | Labios gigantes | Smoking |
| Peluca arcoíris | Anteojos de flor | Dientes de conejo | Disfraz de dinosaurio |
| Cresta de dinosaurio | Ojos hipnóticos | Nariz de perro | Capa de mago |
| Sombrero de vaquero | Cejas gigantes | Chupete gigante | Camisa hawaiana |
| Gorro de rana | Antifaz de mapache | Bigote manubrio | Disfraz de pingüino |
| Moño gigante | Anteojos telescopio | Boca de robot | Gola gigante |
| Sombrero cupcake | Ojos dormilones | Corneta de fiesta | Traje de bombero |
| Gorro de abeja | Visor de robot | Globo de chicle | Disfraz de sandía |

## 6. Libro de Disfraces Locos

- 4 páginas, una por nivel, con 4 espacios cada una.
- Espacio vacío: silueta gris con signo de pregunta. Espacio lleno: busto vestido con sus
  4 piezas y el **TOTAL** del disfraz.
- Flechas grandes para pasar de página y botón X para cerrar. Se abre en la página del nivel actual.

## 7. Audio

- **Voces:** skill `kokoro-tts`, voz `em_alex`, `lang_code="e"`, velocidad 0.95, variante
  `es-419` (seseo rioplatense). Guion en `assets/audio/guion_voces.json`, generado por
  `tools/generar_guion.py`. Incluye los precios del 1 al 99 ("veintitrés pesos.") para que el
  anfitrión diga el precio de cada prenda.
- **Locuciones de nivel:** son breves y solo anuncian el nivel o felicitan por pasarlo e
  invitan a seguir armando disfraces (`inicio_nivel_1..4`, `desbloqueo_nivel_2..4`). No
  explican precios ni monedas: eso lo descubre el chico jugando. Al ganar un nivel suena solo
  la felicitación (`desbloqueo_nivel_N`); `inicio_nivel_N` se usa al elegir el nivel con su
  botón o al volver a abrir el juego.
- **Efectos (Web Audio, sin archivos):** moneda, *clin-caja*, devolver monedas, flecha,
  error suave, paquete y fanfarria.

Cómo regenerar las voces: ver [DEVELOPMENT.md](DEVELOPMENT.md).
