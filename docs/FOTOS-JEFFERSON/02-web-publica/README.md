# 02 · Web pública

Sitio para padres y colegios: ver el catálogo, elegir y pedir por WhatsApp a la sede correcta.

- URL: **https://fotos-jefferson.vercel.app**
- Código: carpeta `web-publica/` del repo.
- **Unida al panel** (aprobado por FADG el 22-dic-2026): siguen siendo dos sitios, pero la web lee y escribe datos reales solo mediante funciones `web_*` (ver abajo).

## Tecnología

Vite 5 + React 18, `motion` (animaciones), `lenis` (scroll suave), fuentes locales Archivo, Inter y Cormorant Garamond (`@fontsource`). `vite-plugin-singlefile` genera **un solo** `dist/index.html` con todo dentro.

## Páginas (rutas con `#/`)

| Ruta | Página |
|---|---|
| `#/` | Inicio: portada oscura cálida y formulario "Cotiza en 1 minuto" (para mi hijo / para un colegio) |
| `#/catalogo` | Catálogo por categoría: Promociones (por nivel: inicial, primaria, secundaria, superior), Graduaciones, Carnets, Extras |
| `#/precios` | Paquetes (Esencial, etc.) |
| `#/proceso` | "Cómo trabajamos": 4 pasos con animación en PC; en celular o con animaciones reducidas, versión estática (cuadro arriba, pasos en lista) |
| `#/nosotros` | Historia y trayectoria |
| `#/contacto` | Dos formularios: pedido individual (padre) y pedido para un colegio |
| `#/pedido` | Mi pedido: busca por código. Aún sin datos reales: si el código no está, ofrece consultar por WhatsApp; "Ver un ejemplo" muestra uno marcado EJEMPLO |
| `#/fotos` | Elige tu foto: aún sin galerías reales; códigos reales llevan a WhatsApp; "Ver un ejemplo" muestra dibujos marcados EJEMPLO |
| `#/reservar` | Reservar sesión: calendario + datos del colegio, envía por WhatsApp a la sede |

Cada formulario pide **sede** (Nauta / Iquitos Liz / Iquitos Dan) y **desde dónde** (ciudad, carretera Iquitos–Nauta, pueblo por el río + nombre del lugar). Al enviar, abre WhatsApp de esa sede con el mensaje ya escrito, que empieza con `[Sede X · Encargado]`.

## Datos editables (en `web-publica/src/App.jsx`)

| Constante | Qué es |
|---|---|
| `SEDES` | Nombre, encargado, WhatsApp (`wa`, formato `51` + número) y teléfono. WhatsApp reales desde el 22-oct-2026 |
| `WA` | WhatsApp general |
| `PAGES` | Menú |
| `LEVELS`, `CATS` | Niveles y categorías |
| `ITEMS` | Productos: categoría, nivel, título, descripción, precio en soles (referencial, sin confirmar: la web muestra el aviso "Precios referenciales") |
| `PACKS` | Paquetes |

## Estilo (decisiones de FADG)

- Varias páginas (6), nada de "estilo genérico de IA".
- Base elegida: ejemplo editorial tipo ATRIUM (cabecera blanca flotante, mosaico de fichas en movimiento), luego **más compacto, cálido y familiar**.
- Formularios estilo tarjeta blanca, campos con borde, botón sólido (portadas 4/5).
- Rechazó el hero oscuro 3D complejo. Versiones descartadas en la carpeta del proyecto `web/` (portadas 1–9, sitio-simple).

## Desarrollo y despliegue

```bash
cd web-publica
npm install
npm run dev        # local
npm run build      # dist/index.html (un solo archivo)
```

Vercel: proyecto aparte **"fotos-jefferson"** (`prj_5eW7SiSejPQo6srqQ6et6X5Klqdu`), conectado al mismo repo con **Root Directory = `web-publica`**, framework Vite, salida `dist`. Autodeploy desde `main`.

## Unir con el panel (futuro, solo cuando FADG lo pida)

Leer `productos` (activo = true, categoria, nivel, precio) con la clave publicable; la RLS ya permite lectura `anon` de los activos. Los paquetes son `productos.es_combo = true`.


## Reglas de honestidad (dic-2026)

- Nada de ejemplo debe parecer real: datos de muestra llevan la etiqueta EJEMPLO y no se envían al estudio.
- Precios sin confirmar: aviso "Precios referenciales" en Catálogo y Precios.
- Historia: solo hechos confirmados (familia Gómez, décadas, 3 sedes). Nada inventado.
- La marca se escribe FOTOS JEFFERSON en todo lo visible.

## Unión con el panel (dic-2026)

Código: `web-publica/src/api.js`. Base: `supabase/migrations/20261222210000_web_publica.sql` y la Edge Function `supabase/functions/web-fotos`. **Ninguna tabla se abre al público.**

| En la web | Qué usa | Qué ve el público |
|---|---|---|
| Catálogo y precios | `productos` activos (ya era público). Los `demo_*` se ignoran; si no hay productos reales, la web usa su lista referencial con aviso | Nombre, descripción y precio |
| Mi pedido | `web_pedido(codigo)` | Solo con `pedidos.codigo_web` (FJ-XXXX-XXXX, aleatorio): estado, ítems, total, pagado, fecha de entrega, nombre del alumno + inicial del apellido, colegio. Sin DNI ni teléfonos |
| Elige tu foto | Edge Function `web-fotos` → `web_fotos_rutas` (solo service_role) | Vistas de fotos **aprobadas** de ese alumno, firmadas 10 min, con marca de agua encima |
| Elegir foto | `web_elegir_foto` → tabla `pedido_elecciones` (solo staff) | Nada; solo guarda |
| Formularios (cotiza, contacto, reservar) | `web_solicitud` → `oportunidades` con `origen='web'` y `sede` | Nada; solo guarda. WhatsApp se abre igual |

Frenos: 15 códigos fallidos por IP cada 15 min; 6 solicitudes por IP por hora y 300 al día (tabla `privado.intentos_web`).
Si Supabase no responde, la web sigue funcionando por WhatsApp.
