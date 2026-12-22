// Conexión con el sistema del estudio (Supabase). La clave publicable es pública por diseño:
// la web solo puede llamar las funciones web_* (ver supabase/migrations/20261222210000_web_publica.sql).
const URL_SB = 'https://eaubdmwvqijgtdlevuje.supabase.co'
const KEY = 'sb_publishable_ZbSyFVXr1GoooKmVmQNTuw_YwNioTKw'
const H = { apikey: KEY, 'Content-Type': 'application/json' }

const conTiempo = (p, ms = 9000) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('tiempo')), ms))])

// Devuelve { ok:true, data } o { ok:false, motivo } — nunca lanza: la web sigue por WhatsApp si falla.
export async function rpc(nombre, args) {
  try {
    const r = await conTiempo(fetch(`${URL_SB}/rest/v1/rpc/${nombre}`, { method: 'POST', headers: H, body: JSON.stringify(args) }))
    const txt = await r.text()
    if (!r.ok) return { ok: false, motivo: txt.includes('demasiados') ? 'muchos' : 'error' }
    return { ok: true, data: txt ? JSON.parse(txt) : null }
  } catch { return { ok: false, motivo: 'red' } }
}

export async function fotosDelPedido(codigo) {
  try {
    const r = await conTiempo(fetch(`${URL_SB}/functions/v1/web-fotos`, { method: 'POST', headers: H, body: JSON.stringify({ codigo }) }))
    const j = await r.json().catch(() => ({}))
    if (r.status === 429) return { ok: false, motivo: 'muchos' }
    if (!r.ok) return { ok: false, motivo: 'error' }
    return { ok: true, data: j.fotos }
  } catch { return { ok: false, motivo: 'red' } }
}

// Productos reales del panel (los de prueba "demo_" no se muestran).
export async function catalogoReal() {
  try {
    const r = await conTiempo(fetch(`${URL_SB}/rest/v1/productos?select=codigo,nombre,descripcion,precio,categoria,nivel,es_combo&activo=eq.true&order=precio`, { headers: H }), 6000)
    if (!r.ok) return []
    return (await r.json()).filter(p => !/^demo/i.test(p.codigo))
  } catch { return [] }
}

// Formularios: guardan la solicitud en el panel (Clientes) sin esperar; WhatsApp se abre igual.
export const guardarSolicitud = a => rpc('web_solicitud', a)

export const normCodigo = c => {
  const s = (c || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  return s.length === 10 && s.startsWith('FJ') ? `FJ-${s.slice(2, 6)}-${s.slice(6)}` : (c || '').trim().toUpperCase()
}
