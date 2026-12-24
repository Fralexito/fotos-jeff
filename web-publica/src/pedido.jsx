import { Check, Printer, WhatsappLogo } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { fotosDelPedido, normCodigo, rpc } from './api.js'
import { MARCOS, MESES, SEDES, TAMANOS, waLink } from './datos.js'
import { Campo, Cuadro, Link, Migas, Retrato, ir } from './ui.jsx'

// El código abre datos de un alumno: se guarda solo en memoria, nunca en la dirección ni en el navegador.
let codigoActual = ''
export const recordarCodigo = c => { codigoActual = normCodigo(c) }

const PASOS = ['Foto tomada', 'Edición', 'Impresión y enmarcado', 'Lista para recoger', 'Entregada']
const TITULO = [['Foto tomada', 'Pronto empezamos a editarla.'], ['En edición', 'Estamos corrigiendo la luz, el color y el fondo.'], ['En impresión', 'Tu cuadro ya se está preparando.'], ['Lista para recoger', 'Ya puedes pasar por tu cuadro.'], ['Entregada', 'Gracias por confiar en nosotros.']]
const PASO = { pendiente: 1, procesado: 2, en_impresion: 2, entregado: 4 }
const ERR = { muchos: 'Hiciste muchos intentos seguidos. Espera unos minutos y vuelve a probar.', red: 'No pudimos conectarnos. Revisa tu internet o consúltanos por WhatsApp.', error: 'No pudimos conectarnos. Consúltanos por WhatsApp.' }
const fecha = d => { if (!d) return ''; const x = new Date(d + (d.length === 10 ? 'T12:00:00' : '')); return `${x.getDate()} de ${MESES[x.getMonth()]}` }
const dinero = n => 'S/ ' + (Number.isInteger(n) ? n : n.toFixed(2))
const leer = d => ({
  c: d.codigo, al: d.alumno, col: [d.colegio, d.grado].filter(Boolean).join(', '), sede: SEDES[d.sede] ? d.sede : 'nauta', e: PASO[d.estado] ?? 1,
  entrega: d.entregado_en ? fecha(d.entregado_en) : fecha(d.fecha_entrega) || 'Por confirmar', entregado: !!d.entregado_en,
  items: d.items, total: Number(d.total), pagado: Number(d.pagado), fotos: d.fotos,
})
const EJEMPLO = { ejemplo: true, c: 'FJ-2K4M-81QZ', al: 'Nombre A.', col: 'Colegio de ejemplo, 5.º B', sede: 'nauta', e: 2, entrega: '12 de enero', items: [{ nombre: 'Cuadro de promoción 20 × 30', cantidad: 1 }, { nombre: 'Copia digital HD', cantidad: 1 }], total: 70, pagado: 30, fotos: 0 }

function Entrada({ titulo, boton, nota, onCodigo, onEjemplo, busy, error, wa }) {
  const [c, setC] = useState(codigoActual)
  return (
    <form className="form pl solo" onSubmit={e => { e.preventDefault(); onCodigo(normCodigo(c)) }} noValidate>
      <h2>{titulo}</h2><p>{nota}</p>
      <Campo t="Código de la boleta"><input value={c} onChange={e => setC(e.target.value)} placeholder="FJ-XXXX-XXXX" autoCapitalize="characters" autoComplete="off" spellCheck="false" /></Campo>
      {error && <div className="msg err" role="alert">{error} {wa && <a href={waLink('nauta', wa)} target="_blank" rel="noopener">Escribir por WhatsApp</a>}</div>}
      <button className="btn big full" disabled={busy}>{busy ? 'Buscando…' : boton}</button>
      <button type="button" className="lnk" onClick={onEjemplo}>Ver un ejemplo</button>
    </form>
  )
}

export function MiPedido() {
  const [p, setP] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const buscar = async c => {
    if (busy) return
    if (!c) { setError('Escribe el código de tu boleta.'); return }
    setBusy(true); setError('')
    const r = await rpc('web_pedido', { p_codigo: c })
    setBusy(false)
    if (!r.ok) return setError(ERR[r.motivo])
    if (!r.data) return setError('No encontramos ese código. Revisa que esté igual que en tu boleta.')
    recordarCodigo(c); setP(leer(r.data))
  }
  useEffect(() => { if (codigoActual) buscar(codigoActual) }, [])
  const otro = () => { codigoActual = ''; setP(null); setError('') }
  if (!p) return (
    <div className="w page"><Migas aqui="Mi pedido" /><h1>Mi pedido</h1>
      <Entrada titulo="Consulta tu pedido" boton="Consultar" nota="El código está en tu boleta. Es privado: solo muestra tu pedido." onCodigo={buscar} onEjemplo={() => setP(EJEMPLO)} busy={busy} error={error} wa={error && codigoActual ? `Hola, consulto por mi pedido ${codigoActual}.` : error ? 'Hola, consulto por mi pedido.' : ''} /></div>
  )
  const saldo = Math.max(0, p.total - p.pagado)
  return (
    <div className="w page"><Migas aqui="Mi pedido" />
      <div className="hd"><h1>Mi pedido</h1><button className="lnk" onClick={otro}>Consultar otro código</button></div>
      {p.ejemplo && <div className="msg info">Este es un ejemplo. Con tu código verás tu propio pedido.</div>}
      <div className="ord">
        <div className="pan">
          <div className="oh"><div><small>Código</small><strong>{p.c}</strong></div><div><small>Sede</small><strong>{SEDES[p.sede].n}</strong></div><div><small>{p.entregado ? 'Entregado' : 'Entrega estimada'}</small><strong>{p.entrega}</strong></div></div>
          <h2>{TITULO[p.e][0]}</h2><p className="lead">{TITULO[p.e][1]} {p.al && `${p.al}, ${p.col}.`}</p>
          <ol className="st">{PASOS.map((t, i) => { const ok = i < p.e || p.e === 4; return <li key={t} className={ok ? 'ok' : i === p.e ? 'now' : ''}><i>{ok ? <Check size={16} /> : i === p.e ? <Printer size={16} /> : null}</i><b>{t}</b></li> })}</ol>
        </div>
        <aside className="sum"><div className="pic"><Cuadro n="muestra" /></div>
          {p.items.map((x, i) => <div className="sl" key={i}><span>{x.nombre}</span>{x.cantidad > 1 && <b>× {x.cantidad}</b>}</div>)}
          <div className="sl lin"><span>Total</span><b>{dinero(p.total)}</b></div><div className="sl"><span>Pagado</span><b>{dinero(p.pagado)}</b></div>
          <div className="sl tt"><span>Saldo</span><b>{saldo ? dinero(saldo) : 'Pagado'}</b></div>
          {p.fotos > 0 && <Link a="fotos" className="btn big full">Elegir mi foto</Link>}
          {saldo > 0 && !p.ejemplo && <a className={`btn big full ${p.fotos > 0 ? 'gh' : ''}`} href={waLink(p.sede, `Hola, quiero pagar el saldo de ${dinero(saldo)} de mi pedido ${p.c}. ¿A qué número hago el Yape o Plin?`)} target="_blank" rel="noopener">Pagar con Yape o Plin</a>}
          {!p.ejemplo && <a className="btn big full gh" href={waLink(p.sede, `Hola, consulto por mi pedido ${p.c}.`)} target="_blank" rel="noopener"><WhatsappLogo size={20} /> Escribir a la sede</a>}
        </aside>
      </div>
    </div>
  )
}

const DEMO = ['g01', 'g02', 'g03'].map(id => ({ id }))
export function EligeFoto() {
  const [fotos, setFotos] = useState(null)
  const [demo, setDemo] = useState(false)
  const [sel, setSel] = useState(-1)
  const [tam, setTam] = useState('20x30')
  const [marco, setMarco] = useState('madera')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [listo, setListo] = useState(false)
  const entrar = async c => {
    if (busy) return
    if (!c) { setError('Escribe el código de tu boleta.'); return }
    setBusy(true); setError('')
    const r = await fotosDelPedido(c)
    setBusy(false)
    if (!r.ok) return setError(ERR[r.motivo])
    if (!r.data) return setError('No encontramos ese código. Revisa que esté igual que en tu boleta.')
    if (!r.data.length) return setError('Tus fotos todavía se están editando. Te avisamos por WhatsApp cuando puedas elegir.')
    recordarCodigo(c); setDemo(false); setFotos(r.data)
  }
  useEffect(() => { if (codigoActual) entrar(codigoActual) }, [])
  const elegir = async () => {
    setBusy(true); setError('')
    const r = await rpc('web_elegir_foto', { p_codigo: codigoActual, p_foto: fotos[sel].id, p_tamano: tam, p_marco: MARCOS[marco][0] })
    setBusy(false)
    if (r.ok && r.data) setListo(true); else setError('No pudimos guardar tu elección.')
  }
  const texto = `foto ${sel + 1}, ${TAMANOS[tam]}, marco ${MARCOS[marco][0].toLowerCase()}`
  if (!fotos) return (
    <div className="w page"><Migas de={[['pedido', 'Mi pedido']]} aqui="Elige tu foto" /><h1>Elige tu foto</h1>
      <Entrada titulo="Entra a tus fotos" boton="Ver mis fotos" nota="Las fotos de cada alumno son privadas: solo se ven con el código de la boleta." onCodigo={entrar} onEjemplo={() => { setDemo(true); setFotos(DEMO); setError('') }} busy={busy} error={error} wa={error ? 'Hola, quiero ver las fotos para elegir.' : ''} /></div>
  )
  return (
    <div className="w page"><Migas de={[['pedido', 'Mi pedido']]} aqui="Elige tu foto" />
      <div className="hd"><h1>Elige tu foto</h1><button className="lnk" onClick={() => { codigoActual = ''; setFotos(null); setDemo(false); setSel(-1); setListo(false); setError('') }}>Usar otro código</button></div>
      {demo && <div className="msg info">Este es un ejemplo. Con tu código verás tus propias fotos.</div>}
      {listo ? <div className="msg ok" role="status"><b>El estudio recibió tu elección:</b> {texto}. Si quieres cambiarla, escríbenos por WhatsApp. <button onClick={() => ir('pedido')}>Volver a mi pedido</button></div> : <>
        <div className="proofs" onContextMenu={e => e.preventDefault()}>{fotos.map((x, i) => (
          <button key={x.id} className={sel === i ? 'on' : ''} aria-pressed={sel === i} onClick={() => setSel(i)}>
            <span className="pf">{demo ? <Retrato n={x.id} /> : <img src={x.url} alt={`Foto ${i + 1}`} draggable="false" />}<span className="wm" aria-hidden="true">{Array.from({ length: 6 }, (_, j) => <i key={j}>FOTOS JEFFERSON</i>)}</span></span>
            <b>Foto {i + 1}{sel === i && <Check size={18} />}</b></button>
        ))}</div>
        <div className="pick"><div><h4>Tamaño</h4><div className="opt">{Object.entries(TAMANOS).map(([k, n]) => <button key={k} className={tam === k ? 'on' : ''} aria-pressed={tam === k} onClick={() => setTam(k)}>{n}</button>)}</div></div>
          <div><h4>Marco: {MARCOS[marco][0].toLowerCase()}</h4><div className="sw">{Object.entries(MARCOS).map(([k, [n, col]]) => <button key={k} className={marco === k ? 'on' : ''} aria-label={n} aria-pressed={marco === k} style={{ '--c': col }} onClick={() => setMarco(k)} />)}</div></div>
          <button className="btn big" disabled={demo || sel < 0 || busy} onClick={elegir}>{busy ? 'Enviando…' : sel < 0 ? 'Toca una foto' : `Elegir la foto ${sel + 1}`}</button></div>
        {error && <div className="msg err" role="alert">{error} <a href={waLink('nauta', `Hola, elegí la ${texto}. Código: ${codigoActual}.`)} target="_blank" rel="noopener">Mandarla por WhatsApp</a></div>}
      </>}
    </div>
  )
}
