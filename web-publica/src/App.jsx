import { CalendarCheck, CaretRight, Image, List, MapPin, Package, Question, X } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { catalogoReal } from './api.js'
import { Colegios, Reservar } from './colegios.jsx'
import { CATS, SEDES, catalogoDelPanel, catalogoReferencial } from './datos.js'
import { EligeFoto, MiPedido } from './pedido.jsx'
import { Catalogo, FichaProducto, Inicio, PaginaPaquetes, Preguntas } from './tienda.jsx'
import { Link, Logo, Migas, Retrato, Sedes, useRuta } from './ui.jsx'

const MENU = [['catalogo', 'Catálogo'], ['colegios', 'Para colegios'], ['paquetes', 'Paquetes'], ['nosotros', 'Nosotros']]
const PAGINAS = {
  '': [Inicio, ''], catalogo: [Catalogo, 'Catálogo'], producto: [FichaProducto, 'Producto'], colegios: [Colegios, 'Para colegios'], paquetes: [PaginaPaquetes, 'Paquetes'],
  nosotros: [Nosotros, 'Nosotros'], pedido: [MiPedido, 'Mi pedido'], fotos: [EligeFoto, 'Elige tu foto'], reservar: [Reservar, 'Reservar sesión'], ayuda: [Ayuda, 'Ayuda'],
}

function Cabecera({ pag }) {
  const [menu, setMenu] = useState(false)
  useEffect(() => {
    document.body.style.overflow = menu ? 'hidden' : ''
    const esc = e => e.key === 'Escape' && setMenu(false)
    addEventListener('keydown', esc); return () => removeEventListener('keydown', esc)
  }, [menu])
  const cerrar = () => setMenu(false)
  const activo = pag === 'producto' ? 'catalogo' : pag === 'reservar' ? 'colegios' : pag
  return (
    <>
      <a className="skip" href="#contenido" onClick={e => { e.preventDefault(); document.getElementById('contenido').focus() }}>Ir al contenido</a>
      <div className="util"><div className="w"><span><MapPin size={16} /> Sedes en Nauta e Iquitos</span><nav aria-label="Accesos"><Link a="fotos">Elige tu foto</Link><Link a="reservar">Reservar sesión</Link><Link a="ayuda">Ayuda</Link></nav></div></div>
      <header className="top"><div className="w"><Logo />
        <nav aria-label="Principal">{MENU.map(([k, t]) => <Link key={k} a={k} className={k === activo ? 'on' : ''} aria-current={k === activo ? 'page' : undefined}>{t}</Link>)}</nav>
        <div className="act"><Link a="pedido" className="ped" aria-label="Mi pedido"><Package size={22} /><span>Mi pedido</span></Link><Link a="colegios" className="btn">Cotizar</Link><button className="ham" aria-label="Abrir menú" aria-expanded={menu} onClick={() => setMenu(true)}><List size={26} /></button></div>
      </div></header>
      {menu && <div className="menu" role="dialog" aria-modal="true" aria-label="Menú">
        <div className="mt" onClick={cerrar}><Logo /><button aria-label="Cerrar menú" autoFocus><X size={26} /></button></div>
        <nav onClick={cerrar}>{MENU.map(([k, t]) => <Link key={k} a={k}>{t}<CaretRight size={20} /></Link>)}</nav>
        <div className="ms" onClick={cerrar}><Link a="pedido"><Package size={22} />Mi pedido</Link><Link a="fotos"><Image size={22} />Elige tu foto</Link><Link a="reservar"><CalendarCheck size={22} />Reservar sesión</Link><Link a="ayuda"><Question size={22} />Ayuda y sedes</Link></div>
        <Link a="colegios" className="btn big full" onClick={cerrar}>Cotizar</Link>
      </div>}
    </>
  )
}
const Pie = () => (
  <footer><div className="w"><div className="fg"><div><Logo /><p>Fotografía escolar en Nauta, Iquitos, la carretera y los pueblos de río.</p></div>
    <div><h4>Catálogo</h4>{Object.entries(CATS).map(([k, t]) => <Link key={k} a={'catalogo/' + k}>{t}</Link>)}</div>
    <div><h4>Servicios</h4><Link a="colegios">Sesión en el colegio</Link><Link a="reservar">Reservar sesión</Link><Link a="fotos">Elige tu foto</Link><Link a="pedido">Mi pedido</Link></div>
    <div><h4>Sedes</h4>{Object.values(SEDES).map(s => <a key={s.wa} href={`https://wa.me/${s.wa}`} target="_blank" rel="noopener">{s.n}, {s.tel}</a>)}</div>
    <div><h4>Pagos</h4><span>Yape</span><span>Plin</span><span>Efectivo</span></div></div>
    <div className="fb"><span>© {new Date().getFullYear()} FOTOS JEFFERSON</span><Link a="ayuda">Ayuda y privacidad</Link></div></div></footer>
)

function Nosotros() {
  return (
    <>
      <div className="w page"><Migas aqui="Nosotros" /><div className="nh"><h1>Décadas retratando a los estudiantes de Loreto</h1><p className="lead">FOTOS JEFFERSON es una empresa familiar de Nauta. Hoy atendemos desde tres sedes, con el mismo cuidado de siempre y un proceso más rápido.</p></div></div>
      <div className="wall w" aria-hidden="true">{['g03', 'g05', 'g01', 'g09', 'g04', 'g02'].map(x => <div key={x}><Retrato n={x} /></div>)}</div>
      <section className="sec w vals"><h2 className="h">Lo que cuidamos en cada foto</h2><div><h3>La identidad del alumno</h3><p>Corregimos luz, color y fondo. El rostro no se cambia.</p></div><div><h3>El acabado</h3><p>Impresión a 300 DPI, vidrio limpio y marco bien cortado.</p></div><div><h3>La privacidad</h3><p>Las fotos se ven solo con el código del pedido.</p></div></section>
      <section className="sec w"><h2 className="h">Nuestras sedes</h2><Sedes /></section>
    </>
  )
}
function Ayuda() {
  return (
    <div className="w page"><Migas aqui="Ayuda" /><h1>Ayuda</h1><p className="lead">Lo que más nos preguntan. Si falta algo, escríbenos por WhatsApp.</p>
      <section className="sec faqs"><h2 className="h">Preguntas frecuentes</h2><div><Preguntas /></div></section>
      <section className="sec"><h2 className="h">Nuestras sedes</h2><Sedes /></section>
      <section className="sec faqs"><h2 className="h">Privacidad</h2><div className="prose"><p>Las fotos de cada alumno se ven solo con el código de su boleta. No compartas ese código fuera de tu familia.</p><p>Los datos que escribes en los formularios se guardan en el sistema del estudio y se usan para responder tu pedido.</p><p>Para corregir o borrar tus datos o tus fotos, escribe a tu sede por WhatsApp.</p></div></section>
    </div>
  )
}

export default function App() {
  const { pag, arg } = useRuta()
  const [cat, setCat] = useState(catalogoReferencial)
  useEffect(() => { catalogoReal().then(l => l.length && setCat(catalogoDelPanel(l))) }, [])
  const [Pagina, titulo] = PAGINAS[pag] || PAGINAS['']
  useEffect(() => {
    if (!(pag === 'colegios' && arg)) scrollTo(0, 0)
    document.title = titulo ? `${titulo} | FOTOS JEFFERSON` : 'FOTOS JEFFERSON | Fotografía escolar en Nauta e Iquitos'
  }, [pag, pag === 'producto' && arg])
  return <><Cabecera pag={pag} /><main id="contenido" tabIndex="-1"><Pagina cat={cat} arg={arg} /></main><Pie /></>
}
