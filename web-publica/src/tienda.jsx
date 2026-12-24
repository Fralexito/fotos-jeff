import { ArrowRight, CalendarCheck, Camera, CaretDown, Check, Clock, CreditCard, Eye, Minus, Monitor, Package, WhatsappLogo, X } from '@phosphor-icons/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { guardarSolicitud } from './api.js'
import { CATS, COMPARA, FAQ, MARCOS, NIVELES, TAMANOS, sedeLinea } from './datos.js'
import { Campo, CamposSede, Celular, Cuadro, Dibujo, Enviado, Fotocheck, Link, Migas, NotaPrecios, Paquetes, Producto, Retrato, Sedes, abrirWa, detalle, ir, useForm } from './ui.jsx'
import { recordarCodigo } from './pedido.jsx'

export const PASOS = [
  [CalendarCheck, 'Coordinamos la fecha', 'Definimos día, salones y lista de alumnos con el colegio.'],
  [Camera, 'Sesión en el colegio', 'Llevamos cámara, luces, fondo, togas y birretes.'],
  [Monitor, 'Edición y elección', 'Corregimos cada foto y la familia elige la suya.'],
  [Package, 'Entrega por salón', 'Cuadros enmarcados, ordenados por grado y sección.'],
]
const etiqueta = p => p.lv ? NIVELES[p.lv] : CATS[p.c]
export const Preguntas = ({ n }) => FAQ.slice(0, n).map(([q, a], i) => (
  <details key={q} open={i === 0}><summary>{q}<CaretDown size={20} /></summary><p>{a}</p></details>
))

export function Inicio({ cat }) {
  const [c, setC] = useState('')
  const pedidos = useMemo(() => {
    const l = [['promo', 'cuadro'], ['promo', 'grupal'], ['grad', 'cuadro'], ['carnet']].map(([k, t]) => cat.items.find(p => p.c === k && (!t || p.tipo === t))).filter(Boolean)
    return [...l, ...cat.items.filter(p => !l.includes(p))].slice(0, 4)
  }, [cat])
  return (
    <>
      <section className="hero">
        <div className="w"><div className="tx">
          <h1>Fotografía escolar para toda la promoción</h1>
          <p>Hacemos la sesión en tu colegio, editamos cada retrato y entregamos los cuadros listos para colgar.</p>
          <div className="bt"><Link a="catalogo" className="btn big">Ver catálogo</Link><Link a="colegios" className="btn big gh">Cotizar para un colegio</Link></div>
        </div></div>
        <div className="trio" aria-hidden="true"><Retrato n="g01" className="a" /><Retrato n="g03" className="c" /><Retrato n="g02" className="b" /></div>
      </section>
      <section className="track"><div className="w">
        <div><h2>Consulta tu pedido</h2><p>Con el código de tu boleta.</p></div>
        <form onSubmit={e => { e.preventDefault(); recordarCodigo(c); ir('pedido') }}>
          <label className="sr" htmlFor="cod">Código de la boleta</label>
          <input id="cod" value={c} onChange={e => setC(e.target.value)} placeholder="FJ-XXXX-XXXX" autoCapitalize="characters" autoComplete="off" spellCheck="false" />
          <button className="btn dk">Consultar</button>
        </form>
      </div></section>
      <section className="sec w"><h2 className="h">Nuestros servicios</h2><div className="serv">
        <Link a="catalogo/promo" className="s1"><div className="t"><h3>Promociones</h3><p>Inicial, primaria, secundaria y superior. Retrato individual y foto grupal.</p><span className="lnk">Ver promociones <ArrowRight size={20} /></span></div><div className="ps"><Retrato n="g04" /></div></Link>
        <Link a="catalogo/grad" className="s2"><div className="t"><h3>Graduaciones</h3><p>Con toga, birrete y marco dorado.</p><span className="lnk">Ver graduaciones <ArrowRight size={20} /></span></div><div className="im"><Cuadro n="g05" marco="dorado" /></div></Link>
        <Link a="catalogo/carnet" className="s3"><div className="im"><Fotocheck /></div><div className="t"><h3>Carnets y fotochecks</h3><p>Para trámites o para todo el colegio.</p></div></Link>
        <Link a="catalogo/extra" className="s4"><div className="im"><Cuadro n="g06" marco="roble" chico /><Celular n="g06" /></div><div className="t"><h3>Copias y digitales</h3><p>Para los abuelos y para el celular.</p></div></Link>
      </div></section>
      <section className="sec w">
        <div className="hd"><h2 className="h">Del catálogo</h2><Link className="lnk" a="catalogo">Ver todo el catálogo <ArrowRight size={20} /></Link></div>
        <div className="grid4">{pedidos.map(p => <Producto key={p.id} p={p} sub={etiqueta(p)} />)}</div><NotaPrecios real={cat.real} />
      </section>
      <section className="band"><div className="w">
        <div className="btx"><h2>Una sola visita para todo el colegio</h2><p>Trabajamos con directores, tutores y comités de promoción. Nosotros ponemos el equipo y el vestuario.</p><Link className="btn wh" a="colegios">Conocer el servicio</Link></div>
        <ol>{PASOS.map(([I, t, d]) => <li key={t}><I size={28} /><div><h3>{t}</h3><p>{d}</p></div></li>)}</ol>
      </div></section>
      <section className="sec w"><h2 className="h">Paquetes de promoción</h2><Paquetes /><NotaPrecios /></section>
      <section className="sec w faqs"><h2 className="h">Preguntas frecuentes</h2><div><Preguntas n={4} /></div></section>
      <section className="sec w"><h2 className="h">Nuestras sedes</h2><Sedes /></section>
    </>
  )
}

const GRUPOS = [['lv', 'Nivel', NIVELES], ['tam', 'Tamaño', TAMANOS], ['marco', 'Marco', Object.fromEntries(Object.entries(MARCOS).map(([k, [n]]) => [k, n]))]]
export function Catalogo({ cat, arg }) {
  const c = CATS[arg] ? arg : ''
  const [sel, setSel] = useState({ lv: [], tam: [], marco: [] })
  const [orden, setOrden] = useState('')
  const [abierto, setAbierto] = useState(false)
  const base = cat.items.filter(p => !c || p.c === c)
  const pasa = (p, salvo) => GRUPOS.every(([k]) => k === salvo || !sel[k].length || sel[k].includes(p[k]))
  const lista = base.filter(p => pasa(p))
  if (orden) lista.sort((a, b) => orden === 'menor' ? a.p - b.p : b.p - a.p)
  const activos = GRUPOS.reduce((n, [k]) => n + sel[k].length, 0)
  const marcar = (k, v) => setSel(s => ({ ...s, [k]: s[k].includes(v) ? s[k].filter(x => x !== v) : [...s[k], v] }))
  const limpiar = () => setSel({ lv: [], tam: [], marco: [] })
  return (
    <div className="w page">
      <Migas aqui="Catálogo" /><h1>Catálogo</h1><p className="lead">Cuadros, fotos grupales, carnets y copias. Elige el producto y pídelo por WhatsApp.</p>
      <nav className="chips" aria-label="Categorías">{[['', 'Todo'], ...Object.entries(CATS)].map(([k, t]) => <Link key={k} a={'catalogo' + (k && '/' + k)} className={c === k ? 'on' : ''} aria-current={c === k ? 'page' : undefined} onClick={limpiar}>{t}</Link>)}</nav>
      <div className="cat">
        <aside className={abierto ? 'open' : ''}>{GRUPOS.map(([k, t, ops]) => {
          const hay = Object.entries(ops).filter(([v]) => base.some(p => p[k] === v))
          return hay.length > 1 && <fieldset key={k}><legend>{t}</legend>{hay.map(([v, n]) => (
            <label key={v}><input type="checkbox" checked={sel[k].includes(v)} onChange={() => marcar(k, v)} />{n}<em>{base.filter(p => p[k] === v && pasa(p, k)).length}</em></label>
          ))}</fieldset>
        })}</aside>
        <div>
          <div className="bar"><span role="status">{lista.length} {lista.length === 1 ? 'producto' : 'productos'}</span>
            <button className="filt" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>{abierto ? 'Cerrar filtros' : `Filtros${activos ? ` (${activos})` : ''}`}</button>
            <select aria-label="Ordenar" value={orden} onChange={e => setOrden(e.target.value)}><option value="">Orden del catálogo</option><option value="menor">Precio: menor a mayor</option><option value="mayor">Precio: mayor a menor</option></select>
          </div>
          {lista.length ? <div className="grid3">{lista.map(p => <Producto key={p.id} p={p} sub={etiqueta(p)} />)}</div>
            : <div className="empty"><h3>No hay productos con esos filtros</h3><button className="btn gh" onClick={limpiar}>Quitar filtros</button></div>}
          <NotaPrecios real={cat.real} />
        </div>
      </div>
    </div>
  )
}

export function FichaProducto({ cat, arg }) {
  const p = cat.items.find(x => x.id === arg)
  if (!p) return <div className="w page"><Migas de={[['catalogo', 'Catálogo']]} aqui="Producto" /><h1>Ese producto ya no está</h1><p className="lead">Puede que haya cambiado de nombre.</p><p><Link className="btn big" a="catalogo">Ver el catálogo</Link></p></div>
  return <Ficha key={p.id} p={p} cat={cat} />
}
function Ficha({ p, cat }) {
  const conMarco = p.tipo === 'cuadro' || p.tipo === 'grupal'
  const [tam, setTam] = useState(p.tam)
  const [marco, setMarco] = useState(p.marco)
  const [mas, setMas] = useState([])
  const [pedir, setPedir] = useState(false)
  const extras = p.c === 'extra' || !conMarco ? [] : cat.items.filter(x => x.c === 'extra').slice(0, 3)
  const otroTam = tam !== p.tam
  const suma = extras.filter(x => mas.includes(x.id)).reduce((s, x) => s + x.p, 0)
  const relacionados = [...cat.items.filter(x => x.id !== p.id && x.c === p.c), ...cat.items.filter(x => x.c !== p.c)].slice(0, 4)
  const precio = `S/ ${p.p + suma}`
  const resumen = `${p.t}${p.lv ? ` (${NIVELES[p.lv]})` : ''}${tam ? `, ${TAMANOS[tam]}` : ''}${conMarco ? `, marco ${MARCOS[marco][0].toLowerCase()}` : ''}`
    + (mas.length ? `. También: ${extras.filter(x => mas.includes(x.id)).map(x => x.t).join(', ')}` : '')
  return (
    <div className="w page">
      <Migas de={[['catalogo', 'Catálogo'], ['catalogo/' + p.c, CATS[p.c]]]} aqui={p.t} />
      <div className="pdp">
        <div className="gal"><div className="main"><Dibujo p={{ ...p, tam }} marco={marco} /></div>
          {conMarco && <div className="th">{Object.entries(MARCOS).map(([k, [n]]) => <button key={k} className={marco === k ? 'on' : ''} aria-label={`Ver con marco ${n.toLowerCase()}`} aria-pressed={marco === k} onClick={() => setMarco(k)}><Dibujo p={p} marco={k} /></button>)}</div>}
        </div>
        <div className="info">
          <h1>{p.t}</h1><p className="lead">{[p.lv && NIVELES[p.lv], detalle(p)].filter(Boolean).join('. ').replace(/\.?$/, '.')}</p>
          <div className="price">S/ {p.p} <span>{[p.u, !cat.real && 'precio referencial'].filter(Boolean).join(', ')}</span></div>
          {conMarco && <><h4>Tamaño</h4><div className="opt">{Object.entries(TAMANOS).filter(([k]) => p.tipo !== 'grupal' || k !== '15x21').map(([k, n]) => <button key={k} className={tam === k ? 'on' : ''} aria-pressed={tam === k} onClick={() => setTam(k)}>{n}</button>)}</div>
            <h4>Marco: {MARCOS[marco][0].toLowerCase()}</h4><div className="sw">{Object.entries(MARCOS).map(([k, [n, col]]) => <button key={k} className={marco === k ? 'on' : ''} aria-label={n} aria-pressed={marco === k} style={{ '--c': col }} onClick={() => setMarco(k)} />)}</div></>}
          {extras.length > 0 && <><h4>Agregar</h4>{extras.map(x => <label key={x.id} className="add"><input type="checkbox" checked={mas.includes(x.id)} onChange={() => setMas(m => m.includes(x.id) ? m.filter(y => y !== x.id) : [...m, x.id])} />{x.t}<b>+ S/ {x.p}</b></label>)}</>}
          <div className="tot"><span>Total</span><b>{otroTam ? 'A confirmar' : precio}</b></div>
          {otroTam && <p className="note tam">Te damos el precio en {TAMANOS[tam]} por WhatsApp.</p>}
          <button className="btn big full" onClick={() => setPedir(true)}><WhatsappLogo size={22} /> Pedir por WhatsApp</button>
          <ul className="inc"><li><Eye size={20} />Ves la foto editada antes de pagar</li><li><Clock size={20} />Entrega entre 1 y 2 semanas</li><li><CreditCard size={20} />Yape, Plin o efectivo</li></ul>
        </div>
      </div>
      <section className="sec"><h2 className="h">También te puede interesar</h2><div className="grid4">{relacionados.map(x => <Producto key={x.id} p={x} sub={etiqueta(x)} />)}</div></section>
      {pedir && <Pedir resumen={resumen} producto={p.t} precio={otroTam ? 'precio a confirmar' : `${precio}${p.u ? ' ' + p.u : ''}${cat.real ? '' : ' (referencial)'}`} cerrar={() => setPedir(false)} />}
    </div>
  )
}
function Pedir({ resumen, producto, precio, cerrar }) {
  const ref = useRef(null)
  const { f, set, err, validar } = useForm()
  const [href, setHref] = useState('')
  useEffect(() => { ref.current.showModal() }, [])
  const enviar = e => {
    e.preventDefault()
    if (!validar({ n: 'Escribe tu nombre' })) return
    const m = sedeLinea(f.sede, f.zona, f.lugar) + `Hola, soy ${f.n.trim()}. Quiero pedir: ${resumen}. Precio visto: ${precio}.${f.c.trim() ? ` Colegio y grado: ${f.c.trim()}.` : ''}${f.w ? ` Mi WhatsApp: ${f.w}.` : ''}`
    setHref(abrirWa(f.sede, m))
    guardarSolicitud({ p_tipo: 'padre', p_nombre: f.n.trim(), p_telefono: f.w, p_sede: f.sede, p_colegio: f.c.trim() || null, p_alumnos: null, p_servicio: producto, p_detalle: m })
  }
  return (
    <dialog ref={ref} className="dlg" onClose={cerrar} onClick={e => e.target === ref.current && ref.current.close()} aria-labelledby="dlg-t">
      <form className="form" onSubmit={enviar} noValidate>
        <button type="button" className="x" aria-label="Cerrar" onClick={() => ref.current.close()}><X size={24} /></button>
        <h2 id="dlg-t">Tu pedido</h2><p>{resumen}. <b>{precio}</b></p>
        <div className="two"><Campo t="Tu nombre" error={err.n}><input value={f.n} onChange={set('n')} autoComplete="name" placeholder="Nombre y apellido" /></Campo>
          <Campo t="Tu WhatsApp"><input value={f.w} onChange={set('w')} inputMode="tel" autoComplete="tel" placeholder="999 999 999" /></Campo></div>
        <Campo t="Colegio y grado"><input value={f.c} onChange={set('c')} placeholder="Ej. San Martín, 5.º B" /></Campo>
        <CamposSede f={f} set={set} />
        {href ? <Enviado href={href} /> : <button className="btn big full">Continuar en WhatsApp</button>}
      </form>
    </dialog>
  )
}

const Celda = ({ v }) => v === true ? <Check size={20} aria-label="Incluido" /> : v === false ? <Minus size={20} aria-label="No incluido" /> : v
export const PaginaPaquetes = () => (
  <div className="w page"><Migas aqui="Paquetes" /><h1>Paquetes de promoción</h1><p className="lead">Un precio por alumno. Todos incluyen la sesión en el colegio y la edición.</p>
    <Paquetes /><NotaPrecios />
    <div className="tw"><table><thead><tr>{['Qué incluye', 'Esencial', 'Recuerdo', 'Familia'].map(t => <th key={t} scope="col">{t}</th>)}</tr></thead>
      <tbody>{COMPARA.map(([t, ...v]) => <tr key={t}><td>{t}</td>{v.map((x, i) => <td key={i}><Celda v={x} /></td>)}</tr>)}</tbody></table></div>
  </div>
)
