# Desarrollo — Fábrica de Disfraces Locos

Notas técnicas para quien quiera modificar el juego. Para el diseño (reglas, niveles,
piezas) ver [GAME_DESIGN.md](GAME_DESIGN.md).

## Requisitos

- Node.js 20 o superior (con npm).
- Para regenerar voces: Python 3 y la skill local `kokoro-tts` (Kokoro-82M, corre offline en CPU).

## Comandos

```bash
npm install        # instalar dependencias
npm run dev        # servidor local en http://localhost:5173/
npm run build      # chequeo de tipos + compilado en dist/
npm run preview    # servir dist/ para probar la versión compilada
```

## Estructura

| Ruta | Qué hay |
|---|---|
| `index.html` | Página única; carga `src/main.ts`. |
| `src/main.ts` | Toda la interfaz (un `<svg>` de 800 × 600), la lógica de pago, niveles, libro, animaciones y guardado en `localStorage`. |
| `src/pieces.ts` | Las 80 piezas SVG (20 por categoría) y el busto maniquí. Todas comparten el sistema de coordenadas del busto (200 × 240). |
| `src/audio.ts` | Reproducción de voces en cola y efectos sintetizados con Web Audio. |
| `src/style.css` | Estilos y animaciones CSS. |
| `assets/audio/` | Voces en MP3 y su guion `guion_voces.json`. Vite usa `assets/` como `publicDir`, así que se sirven como `./audio/*.mp3`. |
| `tools/generar_guion.py` | Genera `assets/audio/guion_voces.json` (líneas del anfitrión + precios del 1 al 99). |
| `.github/workflows/deploy.yml` | Compila y publica en GitHub Pages en cada push a `main`. |

`vite.config.ts` usa `base: './'`: todas las rutas son relativas y el juego funciona en
cualquier subruta (por ejemplo `https://usuario.github.io/fabrica-disfraces-locos/`).

## Voces

Voz `em_alex`, `lang_code="e"`, velocidad `0.95`, variante `es-419` (pronunciación
latinoamericana, sin ceceo). El texto del guion va en español normal, con tildes y signos,
para que la entonación sea natural; en pantalla todo se muestra en imprenta mayúscula.

1. Editar las frases en `tools/generar_guion.py` (no a mano en el JSON, porque se pisa).
2. Regenerar el guion y los audios. El modo lote guarda un hash por línea en
   `tools/.kokoro_hashes.json` y **solo vuelve a sintetizar las líneas que cambiaron**:

```powershell
python tools/generar_guion.py
& "$env:USERPROFILE\.claude\skills\kokoro-tts\.venv\Scripts\python.exe" "$env:USERPROFILE\.claude\skills\kokoro-tts\scripts\generar_voz.py" --lote assets\audio\guion_voces.json --carpeta-salida assets\audio --formatos mp3 --voz em_alex --idioma e --velocidad 0.95 --variante es-419 --archivo-hashes tools\.kokoro_hashes.json --limpiar-huerfanos
```

Cada clave del guion se convierte en `assets/audio/<clave>.mp3`; el juego las pide por
esa clave (por ejemplo `speak(['cuesta', 'pesos_23'])`).

## Guardado

`localStorage`, clave `fabrica-disfraces-locos-v1`. Para empezar de cero, borrarla desde
las herramientas de desarrollo del navegador.

## Publicación

Cada push a `main` dispara `.github/workflows/deploy.yml`: `npm ci`, `npm run build` y
publicación de `dist/` en GitHub Pages (modo "GitHub Actions").
