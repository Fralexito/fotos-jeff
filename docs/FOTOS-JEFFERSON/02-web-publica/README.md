# 02 · Web pública

Sitio para padres y colegios: ver el catálogo, elegir y pedir por WhatsApp a la sede correcta.

- URL: **https://fotos-jefferson.vercel.app**
- Código: carpeta `web-publica/` del repo.
- **Unida al panel** (aprobado por FADG el 22-dic-2026): siguen siendo dos sitios, pero la web lee y escribe datos reales solo mediante funciones `web_*` (ver abajo).

## Tecnología

Vite 5 + React 18, iconos Phosphor y letra Hanken Grotesk servida desde el propio sitio. Sin librerías de animación.

## Páginas (rutas con `#/`)

| Ruta | Página |
|---|---|
| `#/` | Inicio: servicios, consulta de pedido, catálogo, paquetes, preguntas y sedes |
| `#/catalogo` (`/promo`, `/grad`, `/carnet`, `/extra`) | Catálogo con filtros por nivel, tamaño y marco |
| `#/producto/<id>` | Ficha: tamaño, marco, extras, total y pedido por WhatsApp |
| `#/colegios` (`/<paquete>`) | Servicio a colegios y cotización |
| `#/paquetes` | Esencial, Recuerdo y Familia, con comparación |
| `#/pedido` | Mi pedido, con el código de la boleta |
| `#/fotos` | Elige tu foto, con el código de la boleta |
| `#/reservar` | Calendario y datos del colegio |
| `#/nosotros`, `#/ayuda` | Empresa y sedes; preguntas y privacidad |

Los enlaces viejos `#/precios`, `#/proceso` y `#/contacto` llevan a su página nueva.
Cada formulario pide **sede** y **desde dónde**, guarda la solicitud en el panel y abre WhatsApp con el mensaje escrito.
Los datos editables están en `web-publica/src/datos.js`. El código de la boleta nunca se pone en la dirección ni se guarda en el navegador.

## Estilo (aprobado por FADG el 24-dic-2026)

- Sitio completo y serio, "a la altura de las grandes empresas": azul de la toga (`#1f2f8f`), blanco, tinta oscura y un solo radio de 6 px.
- El dorado sale solo de las togas y los marcos.
- Retratos reales de alumnos: solo con permiso escrito de cada familia. Cómo quitar o agregar uno: `web-publica/README.md`.

## Desarrollo y despliegue

`cd web-publica`, `npm install`, `npm run dev`. Vercel: proyecto aparte **"fotos-jefferson"** (`prj_5eW7SiSejPQo6srqQ6et6X5Klqdu`) con **Root Directory = `web-publica`** y salida `dist`. Se publica desde `main`, solo cuando FADG lo pide.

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
