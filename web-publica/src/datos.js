// Datos del negocio que muestra la web. Los precios son referenciales hasta que el panel tenga productos reales.
export const SEDES = {
  nauta: { n: 'Nauta', enc: 'Jefferson Gómez Tuesta', wa: '51901009717', tel: '901 009 717' },
  iquitos: { n: 'Iquitos', enc: 'Liz Nery Gómez Ríos', wa: '51927966733', tel: '927 966 733' },
  iquitos2: { n: 'Iquitos', enc: 'Dan Jefferson Gómez Ríos', wa: '51931581328', tel: '931 581 328' },
}
export const ZONAS = ['En la ciudad', 'Carretera Iquitos–Nauta', 'Pueblo o comunidad por el río']

export const CATS = { promo: 'Promociones', grad: 'Graduaciones', carnet: 'Carnets', extra: 'Extras' }
export const NIVELES = { inicial: 'Inicial', primaria: 'Primaria', secundaria: 'Secundaria', superior: 'Superior' }
export const MARCOS = {
  madera: ['Madera oscura', '#4a2c1c'], roble: ['Roble', '#b98a5a'], dorado: ['Dorado', '#c79a3c'],
  negro: ['Negro', '#1b1c20'], blanco: ['Blanco', '#f4f4f2'],
}
export const TAMANOS = { '15x21': '15 × 21 cm', '20x30': '20 × 30 cm', '30x40': '30 × 40 cm' }

// tipo: qué se dibuja (cuadro, grupal, hoja de carnets, fotocheck o celular)
const REFERENCIALES = [
  { id: 's-cuadro', c: 'promo', lv: 'secundaria', t: 'Cuadro de promoción', d: 'Vidrio y marco de madera', p: 55, tipo: 'cuadro', foto: 'g01', tam: '20x30', marco: 'madera' },
  { id: 'p-cuadro', c: 'promo', lv: 'primaria', t: 'Cuadro de promoción', d: 'Vidrio y marco de madera', p: 50, tipo: 'cuadro', foto: 'g07', tam: '20x30', marco: 'roble' },
  { id: 'i-cuadro', c: 'promo', lv: 'inicial', t: 'Cuadro de promoción', d: 'Vidrio y marco de madera', p: 40, tipo: 'cuadro', foto: 'g08', tam: '15x21', marco: 'blanco' },
  { id: 'u-cuadro', c: 'promo', lv: 'superior', t: 'Cuadro de promoción', d: 'Vidrio y marco dorado', p: 60, tipo: 'cuadro', foto: 'g05', tam: '20x30', marco: 'dorado' },
  { id: 's-grupal', c: 'promo', lv: 'secundaria', t: 'Foto grupal', d: 'Toda la promoción de 5.º', p: 30, u: 'por alumno', tipo: 'grupal', tam: '30x40', marco: 'negro' },
  { id: 'p-grupal', c: 'promo', lv: 'primaria', t: 'Foto grupal', d: 'Toda la promoción de 6.º', p: 30, u: 'por alumno', tipo: 'grupal', tam: '30x40', marco: 'madera' },
  { id: 'i-grupal', c: 'promo', lv: 'inicial', t: 'Foto grupal del aula', d: 'Todos los niños juntos', p: 25, u: 'por niño', tipo: 'grupal', tam: '20x30', marco: 'roble' },
  { id: 'u-grupal', c: 'promo', lv: 'superior', t: 'Foto grupal', d: 'Todos los egresados', p: 35, u: 'por persona', tipo: 'grupal', tam: '30x40', marco: 'dorado' },
  { id: 'gradg', c: 'grad', t: 'Graduación grande', d: 'Con toga y birrete, marco dorado', p: 50, tipo: 'cuadro', foto: 'g02', tam: '20x30', marco: 'dorado' },
  { id: 'grad', c: 'grad', t: 'Cuadro de graduación', d: 'Con toga y birrete', p: 35, tipo: 'cuadro', foto: 'g03', tam: '15x21', marco: 'negro' },
  { id: 'carnet', c: 'carnet', t: 'Fotos carnet', d: 'Juego de 8, fondo blanco o azul', p: 5, u: 'el juego', tipo: 'hoja' },
  { id: 'fcheck', c: 'carnet', t: 'Fotocheck', d: 'Credencial con foto, nombre y cinta', p: 8, tipo: 'fotocheck' },
  { id: 'abue', c: 'extra', t: 'Cuadro para los abuelos', d: 'Copia extra para regalar', p: 30, tipo: 'cuadro', foto: 'g04', tam: '15x21', marco: 'roble' },
  { id: 'digital', c: 'extra', t: 'Copia digital HD', d: 'Tu foto editada, en el celular', p: 15, tipo: 'celular', foto: 'g02' },
]
export const catalogoReferencial = { real: false, items: REFERENCIALES }

const CAT_PANEL = { promocion: 'promo', graduacion: 'grad', carnet: 'carnet', otro: 'extra' }
const FOTO_NIVEL = { inicial: 'g08', primaria: 'g07', secundaria: 'g01', superior: 'g05' }

// Productos del panel → catálogo. El dibujo, el tamaño y el marco se deducen del nombre y la descripción.
export function catalogoDelPanel(productos) {
  const items = productos.map(x => {
    const c = CAT_PANEL[x.categoria] || 'extra'
    const txt = `${x.nombre} ${x.descripcion || ''}`.toLowerCase()
    const medida = txt.match(/(\d{2})\s*[x×]\s*(\d{2})/)
    const tam = medida && TAMANOS[`${medida[1]}x${medida[2]}`] ? `${medida[1]}x${medida[2]}` : undefined
    const tipo = /fotocheck|credencial/.test(txt) ? 'fotocheck' : c === 'carnet' ? 'hoja' : /digital/.test(txt) && !tam ? 'celular'
      : /grupal/.test(txt) && !x.es_combo ? 'grupal' : 'cuadro'
    const marco = /dorad/.test(txt) ? 'dorado' : /negr/.test(txt) ? 'negro' : /blanc/.test(txt) ? 'blanco' : c === 'grad' ? 'dorado' : 'madera'
    return {
      id: 'r-' + x.codigo, c, lv: c === 'promo' ? x.nivel || undefined : undefined, t: x.nombre, d: x.descripcion || '', p: Number(x.precio),
      tipo, tam, marco: tipo === 'cuadro' || tipo === 'grupal' ? marco : undefined, foto: c === 'grad' ? 'g02' : FOTO_NIVEL[x.nivel] || 'g04',
    }
  })
  return { real: true, items }
}

export const PAQUETES = [
  { n: 'Esencial', p: 45, f: ['Cuadro 15 × 21 con marco', 'Foto grupal impresa', 'Edición y retoque'] },
  { n: 'Recuerdo', p: 75, f: ['Cuadro 20 × 30 con vidrio', 'Foto grupal 30 × 40', 'Copia digital HD', 'Edición y retoque'], sel: true },
  { n: 'Familia', p: 110, f: ['2 cuadros 20 × 30', 'Cuadro 15 × 21 extra', 'Foto grupal 30 × 40', 'Copias digitales HD', 'Edición y retoque'] },
]
export const COMPARA = [
  ['Sesión en el colegio', true, true, true], ['Edición y retoque', true, true, true],
  ['Cuadro principal', '15 × 21', '20 × 30', '2 de 20 × 30'], ['Foto grupal', 'Impresa', '30 × 40', '30 × 40'],
  ['Copia digital HD', false, true, true], ['Copia extra 15 × 21', false, false, true],
]
export const FAQ = [
  ['¿Van hasta el colegio?', 'Sí. Llevamos cámara, luces y fondo, y hacemos la sesión en un día.'],
  ['¿Cuánto demora la entrega?', 'Normalmente entre 1 y 2 semanas después de la sesión, según la cantidad de alumnos.'],
  ['¿Puedo ver la foto antes de pagar?', 'Sí. Te mostramos las fotos editadas y eliges la que más te gusta.'],
  ['¿Cómo pago?', 'Con Yape, Plin o en efectivo. Puedes dejar un adelanto para separar tu pedido.'],
  ['¿Hacen fotos carnet sueltas?', 'Sí, también para trámites. Escríbenos y te decimos el horario.'],
  ['¿Puedo pedir copias extra?', 'Claro: cuadros para los abuelos, copias digitales y otros tamaños.'],
]
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

export const sedeLinea = (sede, zona, lugar) =>
  `[Sede ${SEDES[sede].n} · ${SEDES[sede].enc}] ` + (zona && zona !== ZONAS[0] ? `Pido desde: ${zona}${lugar ? ` (${lugar.trim()})` : ''}. ` : '')
export const waLink = (sede, m) => `https://wa.me/${SEDES[sede].wa}?text=${encodeURIComponent(m)}`
