# Web pública de FOTOS JEFFERSON

Sitio de catálogo, pedidos y servicio a colegios (Nauta e Iquitos). Es independiente del panel `/panel`.

- `npm install` y `npm run dev` para trabajar; `npm run build` genera `dist/`.
- En Vercel es un proyecto aparte con *Root Directory* = `web-publica`. Fusionar a `main` publica.

## Dónde está cada cosa

| Archivo | Contenido |
|---|---|
| `src/datos.js` | Sedes y WhatsApp, catálogo referencial, paquetes, preguntas |
| `src/tienda.jsx` | Inicio, Catálogo, Producto, Paquetes |
| `src/colegios.jsx` | Para colegios (cotizar) y Reservar sesión |
| `src/pedido.jsx` | Mi pedido y Elige tu foto (con el código de la boleta) |
| `src/api.js` | Conexión con Supabase: solo funciones `web_*` y `web-fotos` |

Si el panel tiene productos activos, el catálogo usa esos; si no, la lista referencial de `datos.js`.

## Retratos de alumnos

Los retratos reales **no están en el repositorio**: son menores y publicarlos exige permiso escrito de cada familia.
Sin ellos la web muestra un maniquí con la toga del estudio (`src/fotos/muestra.webp`).

Para usar un retrato con permiso, ponlo en `src/fotos/` como `g01.webp` … `g10.webp` (toga) o `c01.webp` (carnet),
fondo transparente, 880 × 1320, y agrégalo con `git add -f`. Cada foto que falte usa el maniquí.
