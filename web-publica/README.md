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

`src/fotos/g01.webp` … `g10.webp` (toga) y `c01.webp` (carnet) son retratos reales. FADG confirmó el 24-dic-2026 que tiene
el permiso escrito de las familias. La web nunca muestra el nombre de esos alumnos.

- **Quitar una foto:** borra su archivo y vuelve a publicar. En su lugar sale el maniquí (`muestra.webp`), sin tocar código.
- **Agregar una foto:** solo con permiso escrito de la familia. Fondo transparente, 880 × 1320, y `git add -f`,
  porque `.gitignore` deja fuera cualquier retrato nuevo para que nadie lo suba por accidente.
