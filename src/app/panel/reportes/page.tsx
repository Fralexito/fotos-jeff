import Link from "next/link";
import { Download, HandCoins, Send, MapPin, Receipt, ShoppingBag, TrendingUp } from "lucide-react";
import { PERMISOS, requirePerfil } from "@/lib/auth";
import { ESTADO_PEDIDO, S, whatsapp } from "@/lib/formato";
import { deudores } from "@/lib/reportes";
import { NOMBRE_SEDE, SEDES, filtroSede } from "@/lib/sedes";
import { Avatar, Empty, PageHeader, WhatsApp } from "@/components/ui";
import { Apiladas, Barras, Dona } from "@/components/graficos";
import { SimpleLista, SimpleNumeros, SimpleTitulo } from "@/components/simple";

const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Set", "Oct", "Nov", "Dic"];

export default async function Reportes({ searchParams }: { searchParams: Promise<{ anio?: string }> }) {
  const { anio: a } = await searchParams;
  const { supabase, perfil } = await requirePerfil(PERMISOS.reportes);
  const sede = filtroSede(perfil.preferencias.sede);
  const actual = new Date().getFullYear();
  const anio = Number(a) || actual;
  const desde = `${anio}-01-01T00:00:00-05:00`;
  const hasta = `${anio + 1}-01-01T00:00:00-05:00`;

  // Con una sede elegida arriba, todo se filtra a esa sede.
  let qCampanas = supabase.from("campanas").select("id, nombre, colegio_id, colegios!inner(nombre, sede)").eq("anio", anio);
  let qPagos = supabase.from("pagos").select("monto, metodo, creado_en, pedidos!inner(sede)").eq("estado", "confirmado").gte("creado_en", desde).lt("creado_en", hasta);
  let qGastos = supabase.from("movimientos_caja").select("monto, categoria, sede, fecha").eq("tipo", "egreso").gte("fecha", `${anio}-01-01`).lt("fecha", `${anio + 1}-01-01`);
  let qItems = supabase
    .from("pedido_items")
    .select("cantidad, precio_unitario, productos(nombre), pedidos!inner(estado, sede, campanas!inner(anio))")
    .eq("pedidos.campanas.anio", anio)
    .neq("pedidos.estado", "anulado");
  if (sede) {
    qCampanas = qCampanas.eq("colegios.sede", sede);
    qPagos = qPagos.eq("pedidos.sede", sede);
    qGastos = qGastos.eq("sede", sede);
    qItems = qItems.eq("pedidos.sede", sede);
  }
  const [{ data: campanas }, { data: pagos }, { data: gastos }, { data: items }, lista] = await Promise.all([
    qCampanas, qPagos, qGastos, qItems, deudores(supabase, sede),
  ]);

  const idsCamp = (campanas ?? []).map((c) => c.id);
  const { data: saldos } = idsCamp.length
    ? await supabase.from("pedidos_saldo").select("campana_id, estado, total, pagado, saldo, sede").in("campana_id", idsCamp).neq("estado", "anulado")
    : { data: [] as { campana_id: string; estado: string; total: number; pagado: number; saldo: number; sede: string }[] };

  // Comparación entre sedes (solo cuando se ven todas).
  const porSede = SEDES.map(([id, nombre]) => {
    const ss = (saldos ?? []).filter((x) => x.sede === id);
    const cobr = (pagos ?? []).filter((p) => (p.pedidos as unknown as { sede: string } | null)?.sede === id).reduce((t, p) => t + Number(p.monto), 0);
    const gast = (gastos ?? []).filter((g) => g.sede === id).reduce((t, g) => t + Number(g.monto), 0);
    return { id, nombre, pedidos: ss.length, vendido: ss.reduce((t, x) => t + Number(x.total), 0), cobrado: cobr, gastos: gast, debe: ss.reduce((t, x) => t + Number(x.saldo), 0) };
  });

  // Ventas por colegio.
  const porColegio = new Map<string, { id: string; nombre: string; pedidos: number; vendido: number; cobrado: number; saldo: number }>();
  for (const s of saldos ?? []) {
    const c = (campanas ?? []).find((x) => x.id === s.campana_id);
    if (!c) continue;
    const nombre = (c.colegios as unknown as { nombre: string } | null)?.nombre ?? c.nombre;
    const fila = porColegio.get(c.colegio_id) ?? { id: c.colegio_id, nombre, pedidos: 0, vendido: 0, cobrado: 0, saldo: 0 };
    fila.pedidos += 1; fila.vendido += Number(s.total); fila.cobrado += Number(s.pagado); fila.saldo += Number(s.saldo);
    porColegio.set(c.colegio_id, fila);
  }
  const colegios = [...porColegio.values()].sort((x, y) => y.vendido - x.vendido);
  const vendido = colegios.reduce((s, c) => s + c.vendido, 0);
  const nPedidos = colegios.reduce((s, c) => s + c.pedidos, 0);

  const meses = MESES.map((_, i) =>
    (pagos ?? []).filter((p) => Number(new Intl.DateTimeFormat("en-US", { month: "numeric", timeZone: "America/Lima" }).format(new Date(p.creado_en))) === i + 1)
      .reduce((s, p) => s + Number(p.monto), 0),
  );
  const cobrado = meses.reduce((s, m) => s + m, 0);
  const gastado = (gastos ?? []).reduce((s, g) => s + Number(g.monto), 0);
  const gastosMes = MESES.map((_, i) => (gastos ?? []).filter((g) => Number(String(g.fecha).slice(5, 7)) === i + 1).reduce((s, g) => s + Number(g.monto), 0));
  const mesActual = anio === actual ? new Date().getMonth() : undefined;

  // Para las donas: cómo pagan, en qué estado están los pedidos y en qué se gasta.
  const METODO: Record<string, string> = { efectivo: "Efectivo", yape: "Yape", plin: "Plin", transferencia: "Transferencia", tarjeta: "Tarjeta" };
  const sumaPor = <T,>(xs: T[], clave: (x: T) => string, valor: (x: T) => number) => {
    const m = new Map<string, number>();
    for (const x of xs) m.set(clave(x), (m.get(clave(x)) ?? 0) + valor(x));
    return [...m.entries()].map(([nombre, v]) => ({ nombre, valor: v })).sort((a, b) => b.valor - a.valor);
  };
  const porMetodo = sumaPor(pagos ?? [], (p) => METODO[p.metodo] ?? p.metodo, (p) => Number(p.monto));
  const porEstado = ["pendiente", "procesado", "en_impresion", "entregado"].map((e) => ({ nombre: ESTADO_PEDIDO[e][0], valor: (saldos ?? []).filter((x) => x.estado === e).length }));
  const porGasto = sumaPor(gastos ?? [], (g) => g.categoria ?? "Otros", (g) => Number(g.monto));

  const productos = new Map<string, { cantidad: number; monto: number }>();
  for (const it of items ?? []) {
    const n = (it.productos as unknown as { nombre: string } | null)?.nombre ?? "—";
    const f = productos.get(n) ?? { cantidad: 0, monto: 0 };
    f.cantidad += it.cantidad; f.monto += it.cantidad * Number(it.precio_unitario);
    productos.set(n, f);
  }
  const top = [...productos.entries()].sort((x, y) => y[1].monto - x[1].monto).slice(0, 8);
  const maxProd = Math.max(...top.map(([, v]) => v.monto), 1);
  const deuda = lista.reduce((s, d) => s + d.saldo, 0);

  // Vista sencilla: tres números del año, cada sede y quién debe más.
  if (perfil.preferencias.vista === "sencilla") {
    return (
      <div className="simple">
        <SimpleTitulo titulo={`Cómo va el ${anio}`} sub={sede ? `Sede ${NOMBRE_SEDE[sede]}` : "Las tres sedes juntas"} />
        <SimpleNumeros items={[
          { texto: "Cobrado", valor: S(cobrado), tono: "bien" },
          { texto: "Gastado", valor: S(gastado), tono: "debe" },
          { texto: "Falta cobrar", valor: S(deuda), tono: "debe", href: "/panel/cobros" },
        ]} />
        {!sede && (
          <>
            <h2 className="simple-sub">Cada sede</h2>
            <SimpleLista vacio="" filas={porSede.map((x) => ({ key: x.id, titulo: x.nombre, sub: x.debe > 0 ? `Le deben ${S(x.debe)}` : "Nadie debe", valor: S(x.cobrado), tono: "bien" as const }))} />
          </>
        )}
        <h2 className="simple-sub">Los que más deben</h2>
        <SimpleLista
          vacio="Nadie debe. ¡Todo cobrado!"
          filas={lista.slice(0, 10).map((d) => ({ key: d.id, href: `/panel/alumnos/${d.alumnoId}`, titulo: d.alumno, avatar: d.alumno, sub: [d.colegio, d.salon].filter(Boolean).join(" · "), valor: S(d.saldo), tono: "debe" as const }))}
        />
        <div className="simple-acciones">
          {[actual - 1, actual].filter((y) => y !== anio).map((y) => <Link key={y} className="btn secondary" href={`/panel/reportes?anio=${y}`}>Ver {y}</Link>)}
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        modulo="reportes"
        title="Reportes"
        subtitle={sede ? `Sede ${NOMBRE_SEDE[sede]}: ventas, cobros, gastos y quién debe.` : "Cómo va el negocio: ventas, cobros, gastos y quién debe."}
        actions={
          <div className="seg-links">
            {[actual - 2, actual - 1, actual].map((y) => (
              <Link key={y} href={`/panel/reportes?anio=${y}`} aria-current={y === anio ? "page" : undefined}>{y}</Link>
            ))}
          </div>
        }
      />

      <div className="kpis">
        <div className="kpi"><div className="top">Vendido {anio} <span className="ico"><ShoppingBag className="i" /></span></div><div className="val">{S(vendido)}</div><div className="sub">{nPedidos} pedidos · ticket {S(nPedidos ? vendido / nPedidos : 0)}</div></div>
        <div className="kpi"><div className="top">Cobrado {anio} <span className="ico info"><TrendingUp className="i" /></span></div><div className="val">{S(cobrado)}</div><div className="sub">pagos confirmados</div></div>
        <div className="kpi"><div className="top">Gastos {anio} <span className="ico bad"><Receipt className="i" /></span></div><div className="val">{S(gastado)}</div><div className="sub">quedan {S(cobrado - gastado)} libres</div></div>
        <div className={`kpi${deuda > 0 ? " alert" : ""}`}><div className="top">Por cobrar (total) <span className="ico warn"><HandCoins className="i" /></span></div><div className="val">{S(deuda)}</div><div className="sub">{lista.length} pedidos con saldo</div></div>
      </div>

      {!sede && (
        <div className="card">
          <div className="card-head"><div><h2>Por sede</h2><p>Campañas {anio}. Elige una sede arriba para ver solo esa.</p></div></div>
          <div className="card-body">
            <Apiladas series={["Cobrado", "Falta cobrar"]} filas={porSede.map((x) => ({ etiqueta: x.nombre, valores: [Math.max(x.vendido - x.debe, 0), x.debe] }))} />
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Sede</th><th className="num">Pedidos</th><th className="num">Vendido</th><th className="num">Cobrado</th><th className="num">Gastos</th><th className="num">Debe</th></tr></thead>
              <tbody>
                {porSede.map((x) => (
                  <tr key={x.id}>
                    <td><span className="person"><span className="avatar sq c0"><MapPin className="i" /></span><b>{x.nombre}</b></span></td>
                    <td className="num" data-label="Pedidos">{x.pedidos}</td>
                    <td className="num money" data-label="Vendido">{S(x.vendido)}</td>
                    <td className="num" data-label="Cobrado">{S(x.cobrado)}</td>
                    <td className="num" data-label="Gastos">{S(x.gastos)}</td>
                    <td className="num" data-label="Debe">{x.debe > 0 ? <span className="neg">{S(x.debe)}</span> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid-2">
        <div className="card">
          <div className="card-head"><div><h2>Entró y salió cada mes</h2><p>Cobros confirmados y gastos de {anio}. Pasa el mouse por una barra para ver el monto.</p></div></div>
          <div className="card-body">
            <Barras series={["Entró (cobros)", "Salió (gastos)"]} grupos={MESES.map((m, i) => ({ etiqueta: m, valores: [meses[i], gastosMes[i]] }))} resaltar={mesActual} />
          </div>
        </div>
        <div className="card">
          <div className="card-head"><div><h2>Lo que más se vende</h2><p>Productos de las campañas {anio}.</p></div></div>
          {top.length === 0 ? <Empty icon={ShoppingBag} title="Sin ventas este año" /> : (
            <div className="card-body hbars">
              {top.map(([n, v]) => (
                <div className="hbar" key={n}>
                  <div className="hbar-top"><span>{n}</span><span className="money">{S(v.monto)} <small className="muted">· {v.cantidad} u.</small></span></div>
                  <div className="progress"><span style={{ width: `${(v.monto / maxProd) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="graficos">
        <div className="card">
          <div className="card-head"><div><h2>Cómo pagan</h2><p>Cobros {anio} por método.</p></div></div>
          <div className="card-body"><Dona partes={porMetodo} centro={{ valor: S(cobrado), texto: "cobrado" }} /></div>
        </div>
        <div className="card">
          <div className="card-head"><div><h2>Estado de los pedidos</h2><p>Campañas {anio}, sin anulados.</p></div></div>
          <div className="card-body"><Dona formato="num" partes={porEstado} centro={{ valor: String(porEstado.reduce((t, e) => t + e.valor, 0)), texto: "pedidos" }} /></div>
        </div>
        <div className="card">
          <div className="card-head"><div><h2>En qué se gasta</h2><p>Gastos {anio} por categoría.</p></div></div>
          <div className="card-body"><Dona partes={porGasto} centro={{ valor: S(gastado), texto: "gastado" }} /></div>
        </div>
      </div>

      <div className="card">
        <div className="card-head"><div><h2>Ventas por colegio</h2><p>Campañas {anio}.</p></div></div>
        {colegios.length === 0 ? <Empty icon={TrendingUp} title={`Sin campañas en ${anio}`} /> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Colegio</th><th className="num">Pedidos</th><th className="num">Vendido</th><th className="num">Cobrado</th><th className="num">Debe</th><th style={{ width: 160 }}>Avance de cobro</th></tr></thead>
              <tbody>
                {colegios.map((c) => {
                  const pct = c.vendido ? (c.cobrado / c.vendido) * 100 : 0;
                  return (
                    <tr key={c.id}>
                      <td><Link className="person" href={`/panel/colegios/${c.id}`}><Avatar name={c.nombre} square /><b>{c.nombre}</b></Link></td>
                      <td className="num" data-label="Pedidos">{c.pedidos}</td>
                      <td className="num money" data-label="Vendido">{S(c.vendido)}</td>
                      <td className="num" data-label="Cobrado">{S(c.cobrado)}</td>
                      <td className="num" data-label="Debe">{c.saldo > 0 ? <span className="neg">{S(c.saldo)}</span> : "—"}</td>
                      <td data-label="Avance" className="avance"><div className="progress-row"><div className={`progress ${pct >= 90 ? "b-good" : pct >= 50 ? "b-warn" : "b-bad"}`}><span style={{ width: `${pct}%` }} /></div><small>{Math.round(pct)}%</small></div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card" id="deudores">
        <div className="card-head">
          <div><h2>Quién debe</h2><p>Todos los pedidos con saldo, de mayor a menor. El botón manda un recordatorio amable por WhatsApp.</p></div>
          {lista.length > 0 && <Link className="btn wa sm" href="/panel/cobros/whatsapp"><Send className="i" /> Cobrar a todos por WhatsApp</Link>}
          {lista.length > 0 && <a className="btn secondary sm" href="/panel/reportes/deudores" download><Download className="i" /> Descargar Excel</a>}
        </div>
        {lista.length === 0 ? <Empty icon={HandCoins} title="Nadie debe">Todos los pedidos están pagados.</Empty> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Alumno</th><th>Colegio</th><th className="num">Total</th><th className="num">Debe</th><th></th></tr></thead>
              <tbody>
                {lista.slice(0, 50).map((d) => (
                  <tr key={d.id}>
                    <td><Link href={`/panel/alumnos/${d.alumnoId}`}><b>{d.alumno}</b></Link><br /><small className="muted">N.º {d.numero}{d.salon && ` · ${d.salon}`}</small></td>
                    <td>{d.colegio}<br /><small className="muted">{d.campana}</small></td>
                    <td className="num">{S(d.total)}</td>
                    <td className="num money neg">{S(d.saldo)}</td>
                    <td className="num">
                      <WhatsApp
                        label="Recordar"
                        href={whatsapp(d.telefono, `Hola, le saluda FOTOS JEFFERSON. Le recordamos que el pedido N.º ${d.numero} de ${d.alumno.split(", ")[1] ?? d.alumno} tiene un saldo de ${S(d.saldo)}. Puede pagar por Yape o Plin. ¡Gracias!`)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {lista.length > 50 && <p className="muted-text" style={{ padding: "0 20px 16px" }}>Se muestran 50 de {lista.length}. Descarga el Excel para ver todos.</p>}
          </div>
        )}
      </div>
    </>
  );
}
