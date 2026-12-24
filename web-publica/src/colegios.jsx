import { CaretLeft, CaretRight, Check } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { guardarSolicitud } from './api.js'
import { MESES, PAQUETES, sedeLinea } from './datos.js'
import { Campo, CamposSede, Cuadro, Enviado, Link, Migas, NotaPrecios, Paquetes, Retrato, abrirWa, useForm } from './ui.jsx'
import { PASOS } from './tienda.jsx'

const NIV = ['Secundaria', 'Primaria', 'Inicial', 'Superior']
const RECIBE = ['Retrato individual editado de cada alumno', 'Foto grupal 30 × 40 cm de todo el salón', 'Togas, birretes y pecheras para la sesión', 'Cuadros separados por grado y sección', 'Cobro por alumno: cada familia paga lo suyo']

export function Colegios({ arg }) {
  const paquete = PAQUETES.some(p => p.n === arg) ? arg : ''
  const { f, setF, set, err, validar } = useForm({ nivel: NIV[0], a: '', paq: paquete })
  const [href, setHref] = useState('')
  useEffect(() => {
    if (!paquete) return
    setF(x => ({ ...x, paq: paquete })); setHref('')
    document.getElementById('cotizar').scrollIntoView({ block: 'center' })
  }, [paquete])
  const enviar = e => {
    e.preventDefault()
    if (!validar({ c: 'Escribe el colegio', n: 'Escribe tu nombre' })) return
    const m = sedeLinea(f.sede, f.zona, f.lugar) + `Hola, soy ${f.n.trim()} del colegio ${f.c.trim()}. Queremos cotizar la sesión de la promoción de ${f.nivel.toLowerCase()}.`
      + (f.a ? ` Somos ${f.a} alumnos.` : '') + (f.paq ? ` Paquete: ${f.paq}.` : '') + (f.w ? ` Mi WhatsApp: ${f.w}.` : '')
    setHref(abrirWa(f.sede, m))
    guardarSolicitud({ p_tipo: 'colegio', p_nombre: f.n.trim(), p_telefono: f.w, p_sede: f.sede, p_colegio: f.c.trim(), p_alumnos: parseInt(f.a) || null, p_servicio: 'Promoción', p_detalle: m })
  }
  return (
    <>
      <section className="chero">
        <div className="w"><div className="tx"><h1>La sesión de fotos de tu colegio, resuelta en un día</h1><p>Para directores, tutores y comités de promoción. Vamos a Nauta, Iquitos, la carretera y los pueblos de río.</p><Link a="reservar" className="lnk">Prefiero elegir una fecha <CaretRight size={16} /></Link></div>
          <form className="form" id="cotizar" onSubmit={enviar} noValidate>
            <h2>Solicita tu cotización</h2><p>Te respondemos por WhatsApp.</p>
            <Campo t="Colegio" error={err.c}><input value={f.c} onChange={set('c')} placeholder="Nombre de la institución" /></Campo>
            <div className="two"><Campo t="Nivel"><select value={f.nivel} onChange={set('nivel')}>{NIV.map(x => <option key={x}>{x}</option>)}</select></Campo><Campo t="N.º de alumnos"><input value={f.a} onChange={set('a')} inputMode="numeric" placeholder="Ej. 60" /></Campo></div>
            <div className="two"><Campo t="Tu nombre" error={err.n}><input value={f.n} onChange={set('n')} autoComplete="name" placeholder="Nombre y apellido" /></Campo><Campo t="Tu WhatsApp"><input value={f.w} onChange={set('w')} inputMode="tel" autoComplete="tel" placeholder="999 999 999" /></Campo></div>
            <CamposSede f={f} set={set} />
            {f.paq && <p className="paq">Paquete {f.paq} <button type="button" onClick={() => setF({ ...f, paq: '' })}>Quitar</button></p>}
            {href ? <Enviado href={href} /> : <button className="btn big full">Enviar solicitud</button>}
          </form></div>
        <div className="line" aria-hidden="true">{['g06', 'g05', 'g02', 'g09', 'g04'].map(x => <Retrato key={x} n={x} />)}</div>
      </section>
      <section className="sec w"><h2 className="h">Cómo trabajamos</h2><ol className="tl">{PASOS.map(([I, t, d]) => <li key={t}><I size={28} /><h3>{t}</h3><p>{d}</p></li>)}</ol></section>
      <section className="sec w gp"><div className="gpi"><Cuadro marco="negro" grupal /></div><div><h2 className="h">Qué recibe tu promoción</h2><ul className="ck">{RECIBE.map(x => <li key={x}><Check size={20} />{x}</li>)}</ul></div></section>
      <section className="sec w"><h2 className="h">Paquetes por alumno</h2><Paquetes /><NotaPrecios /></section>
    </>
  )
}

function Calendario({ value, onChange }) {
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0)
  const este = new Date(hoy.getFullYear(), hoy.getMonth(), 1)
  const [m, setM] = useState(este)
  const vacios = (m.getDay() + 6) % 7, dias = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate()
  const mover = n => setM(new Date(m.getFullYear(), m.getMonth() + n, 1))
  return (
    <div className="cal">
      <div className="ch"><button type="button" aria-label="Mes anterior" disabled={m <= este} onClick={() => mover(-1)}><CaretLeft size={20} /></button><b>{MESES[m.getMonth()]} {m.getFullYear()}</b><button type="button" aria-label="Mes siguiente" onClick={() => mover(1)}><CaretRight size={20} /></button></div>
      <div className="cg">{['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <span key={i}>{d}</span>)}
        {Array.from({ length: vacios }, (_, i) => <i key={'v' + i} />)}
        {Array.from({ length: dias }, (_, i) => {
          const d = new Date(m.getFullYear(), m.getMonth(), i + 1), on = value?.getTime() === d.getTime()
          return <button type="button" key={i} disabled={d < hoy || d.getDay() === 0} className={on ? 'on' : ''} aria-pressed={on} aria-label={`${i + 1} de ${MESES[m.getMonth()]}`} onClick={() => onChange(d)}>{i + 1}</button>
        })}</div>
      <p className="note">No hay sesiones los domingos. Te confirmamos el día por WhatsApp.</p>
    </div>
  )
}
const SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
export function Reservar() {
  const { f, set, err, validar } = useForm({ a: '', s: 'Promoción', cargo: 'Director(a)' })
  const [dia, setDia] = useState(null)
  const [turno, setTurno] = useState('Mañana')
  const [sinDia, setSinDia] = useState(false)
  const [href, setHref] = useState('')
  const enviar = e => {
    e.preventDefault()
    const ok = validar({ n: 'Escribe tu nombre', c: 'Escribe el colegio' })
    setSinDia(!dia)
    if (!ok || !dia) return
    const m = sedeLinea(f.sede, f.zona, f.lugar) + `Hola, soy ${f.n.trim()}, ${f.cargo.toLowerCase()} del colegio ${f.c.trim()}. Quiero reservar una sesión de ${f.s.toLowerCase()} el ${SEMANA[dia.getDay()]} ${dia.getDate()} de ${MESES[dia.getMonth()]}, en la ${turno.toLowerCase()}.`
      + (f.a ? ` Somos ${f.a} alumnos.` : '') + (f.w ? ` Mi WhatsApp: ${f.w}.` : '')
    setHref(abrirWa(f.sede, m))
    const dos = n => String(n).padStart(2, '0')
    guardarSolicitud({ p_tipo: 'reserva', p_nombre: f.n.trim(), p_telefono: f.w, p_sede: f.sede, p_colegio: f.c.trim(), p_alumnos: parseInt(f.a) || null, p_servicio: f.s, p_fecha: `${dia.getFullYear()}-${dos(dia.getMonth() + 1)}-${dos(dia.getDate())}`, p_detalle: m })
  }
  return (
    <div className="w page"><Migas de={[['colegios', 'Para colegios']]} aqui="Reservar sesión" /><h1>Reservar sesión</h1><p className="lead">Elige el día y te confirmamos por WhatsApp.</p>
      <div className="ord res">
        <div className="pan"><h2>Elige el día</h2><Calendario value={dia} onChange={d => { setDia(d); setSinDia(false); setHref('') }} />
          <h4>Turno</h4><div className="opt">{[['Mañana', '8 a 12'], ['Tarde', '2 a 5']].map(([t, h]) => <button type="button" key={t} className={turno === t ? 'on' : ''} aria-pressed={turno === t} onClick={() => { setTurno(t); setHref('') }}>{t}, {h}</button>)}</div>
        </div>
        <form className="form pl" onSubmit={enviar} noValidate><h2>Datos del colegio</h2>
          <p>{dia ? `${SEMANA[dia.getDay()]} ${dia.getDate()} de ${MESES[dia.getMonth()]}, turno ${turno.toLowerCase()}.` : 'Primero toca un día en el calendario.'}</p>
          <Campo t="Colegio" error={err.c}><input value={f.c} onChange={set('c')} placeholder="Nombre de la institución" /></Campo>
          <div className="two"><Campo t="Tu nombre" error={err.n}><input value={f.n} onChange={set('n')} autoComplete="name" placeholder="Nombre y apellido" /></Campo><Campo t="Tu cargo"><select value={f.cargo} onChange={set('cargo')}>{['Director(a)', 'Profesor(a) o tutor(a)', 'Padre o madre delegado(a)', 'Otro'].map(x => <option key={x}>{x}</option>)}</select></Campo></div>
          <div className="two"><Campo t="Tu WhatsApp"><input value={f.w} onChange={set('w')} inputMode="tel" autoComplete="tel" placeholder="999 999 999" /></Campo><Campo t="N.º de alumnos"><input value={f.a} onChange={set('a')} inputMode="numeric" placeholder="Ej. 60" /></Campo></div>
          <Campo t="Servicio"><select value={f.s} onChange={set('s')}>{['Promoción', 'Graduación', 'Fotos carnet', 'Otro'].map(x => <option key={x}>{x}</option>)}</select></Campo>
          <CamposSede f={f} set={set} />
          {sinDia && <div className="msg err" role="alert">Elige un día en el calendario.</div>}
          {href ? <Enviado href={href} /> : <button className="btn big full">Reservar por WhatsApp</button>}
        </form>
      </div>
    </div>
  )
}
