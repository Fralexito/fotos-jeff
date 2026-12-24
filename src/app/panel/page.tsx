import Link from "next/link";
import { Boxes, Camera, ChevronRight, CircleCheck, HandCoins, Images, ListTodo, Package, Search, Smartphone, Target } from "lucide-react";
import { SEDES, filtroSede } from "@/lib/sedes";
import { requirePerfil, puede } from "@/lib/auth";
import { S, TIPO_CAMPANA, dia as diaCorto, saludo } from "@/lib/formato";
import { todas } from "@/lib/datos";
import { Contador } from "@/components/contador";
import { Barras } from "@/components/graficos";
import { Modal } from "@/components/modal";
import { Aviso } from "@/components/aviso";
import { Empty } from "@/components/ui";
import { tablero } from "@/lib/tablero";
import { guardarMeta } from "./actions";

const RANGOS = [7, 30, 60];
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

type Campana = { id: string; nombre: string; tipo: string; fecha_captura: string | null; fecha_entrega: string | null; colegios: { nombre: string } | null; alumnos: { count: number }[] };
type PagoPendiente = { id: string; monto: number; metodo: string; pedidos: { alumnos: { nombres: string; apellidos: string } | null } | null };

export default async function Inicio({ searchParams }: { searchParams: Promise<{ dias?: string; ok?: string; error?: string }> }) {
  const { dias: d, ...aviso } = await searchParams;
  const rango = RANGOS.includes(Number(d)) ? Number(d) : 7;
  const { supabase, perfil } = await requirePerfil();
  const veDinero = puede(perfil, "cobros");
  const sencilla = perfil.preferencias.vista === "sencilla";

  const diaLima = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(d);
  const hoy = diaLima(new Date());

  // Si arriba se eligió una sede, el resumen es solo de esa sede.
  const sede = filtroSede(perfil.preferencias.sede);
  let qHoy = supabase.from("pagos").select(sede ? "monto, pedidos!inner(sede)" : "monto").eq("estado", "confirmado").gte("creado_en", `${hoy}T00:00:00-05:00`);
  let qPorVerificar = supabase.from("pagos").select(sede ? "id, monto, metodo, pedidos!inner(sede, alumnos(nombres, apellidos))" : "id, monto, metodo, pedidos(alumnos(nombres, apellidos))").eq("estado", "por_verificar").order("creado_en");
  let qFotos = supabase.from("fotos").select(sede ? "id, campanas!inner(colegios!inner(sede))" : "id", { count: "exact", head: true }).in("estado", ["procesada", "excepcion"]);
  if (sede) {
    qHoy = qHoy.eq("pedidos.sede", sede);
    qPorVerificar = qPorVerificar.eq("pedidos.sede", sede);
    qFotos = qFotos.eq("campanas.colegios.sede", sede);
  }
  const [cobros, porVerificar, fotos, pedidos] = await Promise.all([
    veDinero ? qHoy.returns<{ monto: number }[]>() : null,
    veDinero ? qPorVerificar.returns<PagoPendiente[]>() : null,
    qFotos,
    todas<{ campana_id: string; estado: string; pagado: number; saldo: number }>((a, b) => {
      let q = supabase.from("pedidos_saldo").select("campana_id, estado, pagado, saldo").neq("estado", "anulado").order("numero").range(a, b);
      if (sede) q = q.eq("sede", sede);
      return q.returns<{ campana_id: string; estado: string; pagado: number; saldo: number }[]>();
    }),
  ]);

  const cobradoHoy = (cobros?.data ?? []).reduce((s, p) => s + Number(p.monto), 0);
  const nPagos = cobros?.data?.length ?? 0;
  const deudores = pedidos.filter((p) => Number(p.saldo) > 0);
  const porCobrar = deudores.reduce((s, p) => s + Number(p.saldo), 0);
  const listos = pedidos.filter((p) => p.estado === "en_impresion");
  const colegiosListos = new Set(listos.map((p) => p.campana_id)).size;
  const pendientes = porVerificar?.data ?? [];
  const primero = pendientes[0];
  const nombreMetodo = (m: string) => (m === "yape" ? "Yape" : m === "plin" ? "Plin" : "pago");
  const textoPago = pendientes.length === 1 ? `1 ${nombreMetodo(primero.metodo)} por confirmar` : `${pendientes.length} pagos por confirmar`;
  const detallePago = primero && (pendientes.length === 1
    ? `${S(primero.monto)} de ${primero.pedidos?.alumnos?.nombres ?? ""} ${primero.pedidos?.alumnos?.apellidos.split(" ")[0] ?? ""}`
    : `${S(pendientes.reduce((s, p) => s + Number(p.monto), 0))} en total`);
  const nFotos = fotos.count ?? 0;
  const largo = new Intl.DateTimeFormat("es-PE", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Lima" }).format(new Date()).replace(",", "");
  const hoyTexto = largo.charAt(0).toUpperCase() + largo.slice(1);
  const hola = `${saludo()}, ${perfil.nombre.split(" ")[0]}`;

  // Vista sencilla: dos números y tres botones, nada más.
  if (sencilla) {
    return (
      <div className="simple">
        <header className="simple-saludo"><p>{hoyTexto}</p><h1>{hola}</h1></header>
        <Aviso {...aviso} />

        <div className="simple-numeros">
          {veDinero ? (
            <>
              <Link href="/panel/caja"><small>Hoy entró</small><b className="neutro"><Contador valor={cobradoHoy} soles /></b></Link>
              <Link href="/panel/cobros"><small>Falta cobrar</small><b className="debe"><Contador valor={porCobrar} soles /></b></Link>
            </>
          ) : (
            <>
              <Link href="/panel/produccion?vista=entregas"><small>Listos para entregar</small><b className="neutro"><Contador valor={listos.length} /></b></Link>
              <Link href="/panel/fotos"><small>Fotos por revisar</small><b className="neutro"><Contador valor={nFotos} /></b></Link>
            </>
          )}
        </div>

        {pendientes.length > 0 && (
          <Link className="simple-aviso" href="/panel/cobros#verificar">
            <Smartphone /><span><b>{textoPago}</b><small>{detallePago}</small></span><ChevronRight />
          </Link>
        )}

        <nav className="simple-botones" aria-label="Qué quieres hacer">
          {veDinero && <Link className="principal" href="/panel/cobros"><HandCoins /><span><b>Cobrar</b><small>Alguien vino a pagar</small></span><ChevronRight /></Link>}
          <Link href="/panel/buscar"><Search /><span><b>Buscar alumno</b><small>Por nombre o código</small></span><ChevronRight /></Link>
          <Link href="/panel/produccion?vista=entregas"><Package /><span><b>Entregar cuadros</b><small>{listos.length ? `${plural(listos.length, "listo", "listos")} para entregar` : "Todavía no hay listos"}</small></span><ChevronRight /></Link>
        </nav>
      </div>
    );
  }

  // Vista completa: cuatro números, lo que hay que hacer hoy, ingresos y colegios en proceso.
  let qCampanas = supabase
    .from("campanas")
    .select(sede ? "id, nombre, tipo, fecha_captura, fecha_entrega, colegios!inner(nombre, sede), alumnos(count)" : "id, nombre, tipo, fecha_captura, fecha_entrega, colegios(nombre), alumnos(count)")
    .neq("estado", "cerrada")
    .order("fecha_entrega", { ascending: true, nullsFirst: false });
  if (sede) qCampanas = qCampanas.eq("colegios.sede", sede);
  const esDueno = perfil.rol === "dueno";
  const [t, { data: campanasData }, { data: tareas }, { data: materiales }] = await Promise.all([
    tablero(supabase, sede, rango),
    qCampanas.returns<Campana[]>(),
    supabase.from("tareas").select("id, titulo, vence, colegios(nombre), oportunidad_id").eq("hecha", false).lte("vence", hoy).order("vence").limit(4)
      .returns<{ id: string; titulo: string; vence: string; colegios: { nombre: string } | null; oportunidad_id: string | null }[]>(),
    supabase.from("materiales").select("id, nombre, stock, minimo").eq("activo", true),
  ]);
  const metasSede = esDueno ? (await supabase.from("metas").select("sede, monto").eq("mes", `${t.mes}-01`)).data ?? [] : [];
  const campanas = campanasData ?? [];
  const bajos = (materiales ?? []).filter((m) => Number(m.stock) <= Number(m.minimo));
  const manana = diaLima(new Date(Date.now() + 86400000));
  const sesiones = campanas.filter((c) => c.fecha_captura === hoy || c.fecha_captura === manana);
  const avance = t.meta > 0 ? Math.min(t.ingresosMes / t.meta, 1) : 0;
  const nombreMes = new Intl.DateTimeFormat("es-PE", { month: "long", timeZone: "UTC" }).format(new Date(`${t.mes}-15T12:00:00Z`)).toLowerCase();
  const etiquetaDia = (x: string) => {
    if (x === t.hoy) return "Hoy";
    if (rango !== 7) return `${Number(x.slice(8))}/${Number(x.slice(5, 7))}`;
    const e = new Intl.DateTimeFormat("es-PE", { weekday: "short", timeZone: "UTC" }).format(new Date(x + "T12:00:00Z")).replace(".", "");
    return e.charAt(0).toUpperCase() + e.slice(1);
  };

  const pendientesHoy = [
    pendientes.length > 0 && { k: "pagos", I: Smartphone, t: textoPago, s: detallePago, href: "/panel/cobros#verificar", b: "Revisar" },
    nFotos > 0 && { k: "fotos", I: Images, t: `Revisar ${plural(nFotos, "foto", "fotos")}`, s: "Editadas, falta tu visto bueno", href: "/panel/fotos", b: "Abrir" },
    listos.length > 0 && { k: "entregas", I: Package, t: `Entregar ${plural(listos.length, "pedido", "pedidos")}`, s: `En ${plural(colegiosListos, "colegio", "colegios")}`, href: "/panel/produccion?vista=entregas", b: "Ver lista" },
    ...sesiones.map((c) => ({ k: c.id, I: Camera, t: `Sesión ${c.fecha_captura === hoy ? "hoy" : "mañana"}`, s: `${c.colegios?.nombre}, ${plural(c.alumnos[0]?.count ?? 0, "alumno", "alumnos")}`, href: `/panel/campanas/${c.id}`, b: "Ver datos" })),
    ...(tareas ?? []).map((x) => ({ k: x.id, I: ListTodo, t: x.titulo, s: `${x.colegios?.nombre ?? "Recordatorio"}${x.vence < hoy ? `, venció el ${diaCorto(x.vence)}` : ""}`, href: x.oportunidad_id ? `/panel/clientes/${x.oportunidad_id}` : "/panel/clientes?vista=tareas", b: "Abrir" })),
    bajos.length > 0 && { k: "material", I: Boxes, t: `Comprar ${plural(bajos.length, "material", "materiales")}`, s: bajos.slice(0, 3).map((m) => m.nombre).join(", "), href: "/panel/inventario", b: "Ver stock" },
  ].filter((x) => !!x);

  return (
    <>
      <header className="pagehead">
        <div className="pagehead-text"><h1>{hola}</h1><p>{hoyTexto}</p></div>
        {veDinero && <div className="actions"><Link className="btn lg" href="/panel/cobros"><HandCoins className="i" /> Registrar pago</Link></div>}
      </header>
      <Aviso {...aviso} />

      <div className="cifras">
        {veDinero && <Link href="/panel/caja"><span>Hoy entró</span><b><Contador valor={cobradoHoy} soles /></b><small>{plural(nPagos, "pago", "pagos")}</small></Link>}
        {veDinero && <Link href="/panel/cobros"><span>Falta cobrar</span><b className="debe"><Contador valor={porCobrar} soles /></b><small>{plural(deudores.length, "pedido", "pedidos")}</small></Link>}
        <Link href="/panel/produccion?vista=entregas"><span>Listos para entregar</span><b><Contador valor={listos.length} /></b><small>en {plural(colegiosListos, "colegio", "colegios")}</small></Link>
        <Link href="/panel/fotos"><span>Fotos por revisar</span><b><Contador valor={nFotos} /></b><small>{t.procesados} {t.procesados === 1 ? "pedido" : "pedidos"} por imprimir</small></Link>
      </div>

      <div className={veDinero ? "inicio-dos" : undefined}>
        <section className="card">
          <div className="card-head"><h2>Para hoy</h2></div>
          {pendientesHoy.length === 0 ? <Empty icon={CircleCheck} title="Todo al día">No hay nada pendiente para hoy.</Empty> : (
            <ul className="para-hoy">
              {pendientesHoy.map(({ k, I, t: titulo, s, href, b }) => (
                <li key={k}><I /><div><b>{titulo}</b><small>{s}</small></div><Link className="btn secondary" href={href}>{b}</Link></li>
              ))}
            </ul>
          )}
        </section>

        {veDinero && (
          <section className="card">
            <div className="card-head">
              <h2>Ingresos</h2>
              <nav className="segmented" aria-label="Rango de días">
                {RANGOS.map((r) => <Link key={r} href={`/panel?dias=${r}`} scroll={false} aria-current={r === rango ? "true" : undefined}><span>{r} días</span></Link>)}
              </nav>
            </div>
            <div className="card-body">
              <p className="ingresos-total"><b>{S(t.serie.reduce((s, x) => s + x.monto, 0))}</b> en {rango} días</p>
              <Barras
                grupos={t.serie.map((x) => ({ etiqueta: etiquetaDia(x.dia), valores: [x.monto] }))}
                series={["Cobrado"]} resaltar={t.serie.length - 1} alto={170}
                etiquetaCada={rango === 7 ? 1 : rango === 30 ? 5 : 10}
              />
              <div className="meta-mes">
                <div>
                  <span>Meta de {nombreMes}</span>
                  <b>{t.meta > 0 ? `${S(t.ingresosMes)} de ${S(t.meta)}` : `${S(t.ingresosMes)}, sin meta`}</b>
                </div>
                {esDueno && (
                  <Modal variant="secondary" label={t.meta > 0 ? "Cambiar" : "Fijar meta"} title={`Meta de ventas de ${nombreMes}`} icon={<Target className="i" />}>
                    <form action={guardarMeta} className="form">
                      <input type="hidden" name="mes" value={t.mes} />
                      <p className="muted-text">Cuánto quieres cobrar este mes en cada sede.</p>
                      {SEDES.map(([id, nombre]) => (
                        <label key={id} className="field">
                          <span>{nombre}</span>
                          <input name={`meta_${id}`} type="number" min="0" step="10" inputMode="decimal" placeholder="0"
                            defaultValue={Number(metasSede.find((m) => m.sede === id)?.monto ?? 0) || ""} />
                        </label>
                      ))}
                      <button className="btn">Guardar meta</button>
                    </form>
                  </Modal>
                )}
                {t.meta > 0 && <div className="progress" role="img" aria-label={`Meta al ${Math.round(avance * 100)}%`}><span style={{ width: `${avance * 100}%` }} /></div>}
              </div>
            </div>
          </section>
        )}
      </div>

      <section className="card">
        <div className="card-head"><h2>Colegios en proceso</h2><Link className="enlace" href="/panel/colegios">Ver todos</Link></div>
        {campanas.length === 0 ? <Empty icon={Camera} title="Sin campañas abiertas">Crea una campaña desde la ficha de un colegio.</Empty> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Colegio</th><th>Alumnos</th>{veDinero && <th>Pagado</th>}<th>Avance de entrega</th><th>Entrega</th></tr></thead>
              <tbody>
                {campanas.slice(0, 8).map((c) => {
                  const suyos = pedidos.filter((p) => p.campana_id === c.id);
                  const hecho = suyos.length ? suyos.filter((p) => p.estado === "entregado").length / suyos.length : 0;
                  return (
                    <tr key={c.id}>
                      <td><Link className="celda-link" href={`/panel/campanas/${c.id}`}><b>{c.colegios?.nombre}</b><small>{c.nombre || TIPO_CAMPANA[c.tipo]}</small></Link></td>
                      <td>{c.alumnos[0]?.count ?? 0}</td>
                      {veDinero && <td>{S(suyos.reduce((s, p) => s + Number(p.pagado), 0))}</td>}
                      <td><div className="progress-row"><div className="progress"><span style={{ width: `${hecho * 100}%` }} /></div><small>{Math.round(hecho * 100)}%</small></div></td>
                      <td>{c.fecha_entrega ? diaCorto(c.fecha_entrega) : "Sin fecha"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
