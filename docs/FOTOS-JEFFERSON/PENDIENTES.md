# Pendientes (al 22-oct-2026)

## Urgente
- [ ] **Rotar la clave secreta de Supabase**: se pegó en un chat. Supabase → Settings → API Keys → nueva *secret key* → pegarla en `motor.env` de la PC (y en Vercel si se usa) → borrar la vieja.

## Panel web
- [ ] Cargar datos reales: colegios, campañas, alumnos, precios del catálogo.
- [ ] Probar el flujo completo de fotos subiendo un lote real en `/panel/fotos`.
- [ ] Crear usuarios para Liz y otros encargados cuando lo pidan.
- [ ] **Asistente IA**: poner `ANTHROPIC_API_KEY` en Vercel (proyecto del panel, Production) y volver a desplegar. Cuesta por uso (aprox. S/ 0,10–0,25 por pregunta).
- [ ] Fijar la meta del mes por sede (Inicio → "Fijar meta") y registrar las cámaras y equipos.

## Web pública
- [ ] Poner el **WhatsApp real de cada sede** (`SEDES` en `web-publica/src/App.jsx`); hoy son de ejemplo y los pedidos no llegan a nadie.
- [ ] Precios, dirección e historia reales.
- [ ] Unir con el panel (leer `productos`) **solo cuando FADG lo pida**.

## Motor de edición
- [x] Cartel pegado al cuerpo (caso SARA): `quitar_cartel` lo saca y rehace el borde de la toga (PR #45, 22-dic).
- [x] Borla perdida en fondos cargados, toga que vira a morado y birrete roto (PR #45).
- [ ] Arrugas finas de la toga.
- [ ] Velocidad: con el recorte al cuadro bajó a ~25–28 s/foto en CPU (antes ~35–40). Siguiente: denoise NLM y desenfoques de `uniforme_limpio`; evaluar ViTMatte en GPU.
- [ ] Probar el motor nuevo con BiRefNet en la GPU de la PC (en la nube solo se probó ISNet).
- [ ] Calibrar encuadre con los marcos reales (rebaje de moldura por tamaño).

## Programa de PC
- [ ] Construirlo según [04-programa-pc](04-programa-pc/README.md) (empezado el 22-oct).
- [ ] Definir presets de tamaños más usados con FADG.
- [ ] Decidir plan de Google Drive (espacio) y respaldo en disco externo.

## Marketing
- [ ] Validar costos con el proveedor y número de colegios con ESCALE.
- [ ] Ejecutar el plan de 90 días (lista maestra, WhatsApp Business, muestras).
