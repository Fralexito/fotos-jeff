import { CaretLeft, CaretRight, Check, WhatsappLogo } from '@phosphor-icons/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { PAQUETES, SEDES, TAMANOS, ZONAS, waLink } from './datos.js'

/* ---------- rutas (#/pagina/parametro) ---------- */
const VIEJAS = { precios: 'paquetes', proceso: 'colegios', contacto: 'colegios' } // enlaces de la web anterior
export const leerRuta = () => {
  const [pag = '', arg = ''] = location.hash.replace(/^#\/?/, '').split('/')
  return { pag: VIEJAS[pag] || pag, arg: decodeURIComponent(arg) }
}
export const ir = a => { location.hash = '#/' + a }
export const Link = ({ a, ...p }) => <a href={'#/' + a} {...p} />
export function useRuta() {
  const [r, setR] = useState(leerRuta)
  useEffect(() => {
    const on = () => setR(leerRuta())
    addEventListener('hashchange', on); return () => removeEventListener('hashchange', on)
  }, [])
  return r
}

/* ---------- fotos ----------
   Retratos reales (g01…, c01): solo con permiso escrito de cada familia. Si falta un archivo, sale el maniquí. */
const FOTOS = import.meta.glob('./fotos/*.webp', { eager: true, query: '?url', import: 'default' })
const MUESTRA = FOTOS['./fotos/muestra.webp']
export const foto = n => FOTOS[`./fotos/${n}.webp`] || (n === 'c01' ? FOTOS['./fotos/muestra-carnet.webp'] : MUESTRA)
export const Retrato = ({ n, alt = '', ...p }) => <img src={foto(n)} alt={alt} width="880" height="1320" {...p} />

export function Cuadro({ n = 'g01', marco = 'madera', chico, grupal }) {
  return (
    <div className={`fr ${marco} ${chico ? 'sm' : ''} ${grupal ? 'land' : ''}`}>
      <div className="mat"><div className="ph">{grupal ? (
        <div className="grp">
          <div className="r1">{['g06', 'g10', 'g09', 'g04'].map(x => <Retrato key={x} n={x} />)}</div>
          <div className="r2">{['g01', 'g05', 'g02', 'g03'].map(x => <Retrato key={x} n={x} />)}</div>
        </div>
      ) : <Retrato n={n} />}</div></div>
    </div>
  )
}
export const Fotocheck = () => (
  <div className="badge"><u /><b>FOTOCHECK</b><i><Retrato n="c01" /></i><strong>Nombre Apellido</strong><small>5.º de secundaria</small></div>
)
export const Celular = ({ n }) => <div className="tel"><Retrato n={n} /></div>
export function Dibujo({ p, marco }) {
  if (p.tipo === 'hoja') return <div className="sheet">{Array.from({ length: 8 }, (_, i) => <i key={i}><Retrato n="c01" /></i>)}</div>
  if (p.tipo === 'fotocheck') return <Fotocheck />
  if (p.tipo === 'celular') return <Celular n={p.foto} />
  return <Cuadro n={p.foto} marco={marco || p.marco} chico={p.tam === '15x21'} grupal={p.tipo === 'grupal'} />
}

/* ---------- piezas ---------- */
export const Logo = () => (
  <Link a="" className="logo">
    <svg width="30" height="36" viewBox="0 0 30 36" aria-hidden="true"><path d="M0 0h30v36H0z" fill="currentColor" /><path d="M5 5h20v26H5z" fill="var(--lf,#fff)" /><path d="M17 11h4v10a6 6 0 0 1-12 0h4a2 2 0 0 0 4 0z" fill="currentColor" /></svg>
    <span>FOTOS JEFFERSON</span>
  </Link>
)
export const Migas = ({ de = [], aqui }) => (
  <nav className="crumb" aria-label="Estás en">
    {[['', 'Inicio'], ...de].map(([a, t]) => <span key={t}><Link a={a}>{t}</Link><CaretRight size={12} /></span>)}
    <span aria-current="page">{aqui}</span>
  </nav>
)
export const NotaPrecios = ({ real }) => real ? null : <p className="note">Precios referenciales. El monto final se confirma antes de cualquier pago.</p>
// "20 × 30 cm, vidrio y marco de madera" (sin repetir la medida si la descripción del panel ya la trae)
export const detalle = p => {
  const medida = TAMANOS[p.tam]
  if (!medida || !p.d || /\d{2}\s*[x×]\s*\d{2}/.test(p.d)) return p.d || medida || ''
  return `${medida}, ${p.d[0].toLowerCase()}${p.d.slice(1)}`
}
export function Producto({ p, sub }) {
  return (
    <Link a={'producto/' + encodeURIComponent(p.id)} className="prod">
      <div className="pic"><Dibujo p={p} /></div>
      <small>{sub}</small><h3>{p.t}</h3><p>{detalle(p)}</p>
      <div className="pr">S/ {p.p}{p.u && <span> {p.u}</span>}</div>
    </Link>
  )
}
// Carrusel: desplazamiento nativo con ajuste al centro, así en el celular se pasa con el dedo.
const MUESTRAS = {
  Esencial: <Cuadro n="g03" />,
  Recuerdo: <><Cuadro n="g01" marco="negro" /><Celular n="g01" /></>,
  Familia: <><Cuadro n="g05" marco="dorado" /><Cuadro n="g05" marco="roble" /></>,
}
export function Paquetes() {
  const pista = useRef(null)
  const [i, setI] = useState(() => Math.max(0, PAQUETES.findIndex(k => k.sel)))
  const mover = (n, behavior) => {
    const t = pista.current, c = t.children[n]
    t.scrollTo({ left: c.offsetLeft - (t.clientWidth - c.offsetWidth) / 2, behavior })
  }
  useLayoutEffect(() => {
    mover(i, 'instant')
    const t = pista.current
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && setI([...t.children].indexOf(e.target))), { root: t, rootMargin: '0px -49% 0px -49%' })
    for (const c of t.children) io.observe(c)
    return () => io.disconnect()
  }, [])
  const suave = n => mover(n, matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth')
  return (
    <section className="car" aria-roledescription="carrusel" aria-label="Paquetes">
      <div className="carh">
        <button type="button" className="fl" aria-label="Paquete anterior" disabled={i === 0} onClick={() => suave(i - 1)}><CaretLeft size={22} /></button>
        <div className="cart">{PAQUETES.map((k, n) => <button type="button" key={k.n} aria-current={n === i} onClick={() => suave(n)}>{k.n}</button>)}</div>
        <button type="button" className="fl" aria-label="Paquete siguiente" disabled={i === PAQUETES.length - 1} onClick={() => suave(i + 1)}><CaretRight size={22} /></button>
      </div>
      <div className="pista" ref={pista}>{PAQUETES.map((k, n) => (
        <article key={k.n} className={n === i ? 'on' : ''} onFocus={() => n !== i && suave(n)}>
          <div className="im" aria-hidden="true">{MUESTRAS[k.n]}</div>
          <div className="tx"><h3>{k.n}</h3><div className="big">S/ {k.p}<span>por alumno</span></div>
            <ul>{k.f.map(x => <li key={x}><Check size={18} />{x}</li>)}</ul>
            <Link a={'colegios/' + k.n} className="btn">Elegir {k.n}</Link></div>
        </article>
      ))}</div>
    </section>
  )
}
export const Sedes = () => (
  <div className="sedes">{Object.values(SEDES).map(s => (
    <div key={s.wa}><h3>{s.n}</h3><p>{s.enc}</p><strong>{s.tel}</strong>
      <a className="lnk" href={`https://wa.me/${s.wa}`} target="_blank" rel="noopener"><WhatsappLogo size={20} /> Escribir a {s.enc.split(' ')[0]}</a></div>
  ))}</div>
)

/* ---------- formularios ---------- */
export const Campo = ({ t, error, children }) => <label className={error ? 'bad' : ''}>{t}{children}{error && <em role="alert">{error}</em>}</label>
export function CamposSede({ f, set }) {
  return (
    <>
      <Campo t="Sede"><select value={f.sede} onChange={set('sede')}>{Object.entries(SEDES).map(([k, s]) => <option key={k} value={k}>{s.n}, {s.enc}</option>)}</select></Campo>
      <div className="two">
        <Campo t="¿Desde dónde?"><select value={f.zona} onChange={set('zona')}>{ZONAS.map(z => <option key={z}>{z}</option>)}</select></Campo>
        <Campo t={f.zona === ZONAS[0] ? 'Barrio (opcional)' : 'Nombre del lugar'}><input value={f.lugar} onChange={set('lugar')} placeholder={f.zona === ZONAS[1] ? 'Ej. km 45' : f.zona === ZONAS[2] ? 'Ej. San Regis' : 'Ej. Centro'} /></Campo>
      </div>
    </>
  )
}
export function useForm(inicial) {
  const [f, setF] = useState(() => ({ sede: 'nauta', zona: ZONAS[0], lugar: '', n: '', w: '', c: '', ...inicial }))
  const [err, setErr] = useState({})
  const set = k => e => { setF({ ...f, [k]: e.target.value }); setErr({ ...err, [k]: undefined }) }
  const validar = campos => {
    const m = Object.fromEntries(Object.entries(campos).filter(([k]) => !String(f[k]).trim()))
    setErr(m); return !Object.keys(m).length
  }
  return { f, setF, set, err, validar }
}
// Tras enviar: el enlace queda visible por si el navegador bloqueó la ventana de WhatsApp.
export const Enviado = ({ href }) => (
  <div className="msg ok" role="status">Tu mensaje está listo en WhatsApp. Solo falta enviarlo. <a href={href} target="_blank" rel="noopener">Abrir WhatsApp otra vez</a></div>
)
export const abrirWa = (sede, m) => { const h = waLink(sede, m); window.open(h, '_blank', 'noopener'); return h }
