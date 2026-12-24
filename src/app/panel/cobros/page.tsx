import Link from "next/link";
import { Send, Smartphone } from "lucide-react";
import { filtroSede } from "@/lib/sedes";
import { PERMISOS, requirePerfil } from "@/lib/auth";
import { carasDe } from "@/lib/caras";
import { salon } from "@/lib/datos";
import { Aviso } from "@/components/aviso";
import { PageHeader } from "@/components/ui";
import { S, fecha } from "@/lib/formato";
import { verificarPago } from "../actions";
import { BusquedaViva } from "@/components/busqueda-viva";
import { SimpleTitulo } from "@/components/simple";
import { filtrarBusqueda } from "@/lib/buscar";
import { Cobrador, type Deuda } from "./cobrador";

type Saldo = { id: string; numero: number; alumno_id: string; estado: string; total: number; pagado: number; saldo: number };
type Alumno = { id: string; nombres: string; apellidos: string; grado: string | null; seccion: string | null };

const METODO: Record<string, string> = { efectivo: "Efectivo", yape: "Yape", plin: "Plin", transferencia: "Transferencia", tarjeta: "Tarjeta" };

export default async function Cobros({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; ok?: string; error?: string }>;
}) {
  const { q = "", ...aviso } = await searchParams;
  const { supabase, perfil } = await requirePerfil(PERMISOS.cobros);
  const busqueda = q.trim();
  const sede = filtroSede(perfil.preferencias.sede);

  // Resumen de todos los pedidos vigentes
  let qTodos = supabase.from("pedidos_saldo").select("pagado, saldo").neq("estado", "anulado");
  if (sede) qTodos = qTodos.eq("sede", sede);
  const { data: todos } = await qTodos.returns<Pick<Saldo, "pagado" | "saldo">[]>();

  // Lista: con búsqueda, los pedidos de esos alumnos; sin búsqueda, los que deben.
  let alumnosBuscados: Alumno[] | null = null;
  if (busqueda) {
    const { data } = await filtrarBusqueda(supabase.from("alumnos").select("id, nombres, apellidos, grado, seccion"), busqueda)
      .limit(40)
      .returns<Alumno[]>();
    alumnosBuscados = data ?? [];
  }
  let consulta = supabase.from("pedidos_saldo").select("id, numero, alumno_id, estado, total, pagado, saldo").neq("estado", "anulado");
  if (sede) consulta = consulta.eq("sede", sede);
  consulta = alumnosBuscados ? consulta.in("alumno_id", alumnosBuscados.map((a) => a.id)) : consulta.gt("saldo", 0);
  const { data: pedidos } = await consulta.order("numero", { ascending: false }).limit(50).returns<Saldo[]>();

  const { data: porVerificar } = await supabase
    .from("pagos")
    .select("id, monto, metodo, operacion, creado_en, pedidos(numero, alumnos(nombres, apellidos)), perfiles(nombre)")
    .eq("estado", "por_verificar")
    .order("creado_en");

  // Nombres de los alumnos de la lista
  const ids = [...new Set((pedidos ?? []).map((p) => p.alumno_id))];
  const alumnos = new Map<string, Alumno>((alumnosBuscados ?? []).map((a) => [a.id, a]));
  const faltan = ids.filter((id) => !alumnos.has(id));
  if (faltan.length) {
    const { data } = await supabase.from("alumnos").select("id, nombres, apellidos, grado, seccion").in("id", faltan).returns<Alumno[]>();
    (data ?? []).forEach((a) => alumnos.set(a.id, a));
  }

  const lista = pedidos ?? [];
  const idsPedidos = lista.map((p) => p.id);
  const [caras, { data: itemsData }, { data: lugares }] = await Promise.all([
    carasDe(supabase, ids),
    supabase.from("pedido_items").select("pedido_id, cantidad, productos(nombre)").in("pedido_id", idsPedidos)
      .returns<{ pedido_id: string; cantidad: number; productos: { nombre: string } | null }[]>(),
    supabase.from("alumnos").select("id, campanas(colegios(nombre))").in("id", ids)
      .returns<{ id: string; campanas: { colegios: { nombre: string } | null } | null }[]>(),
  ]);
  const colegio = new Map((lugares ?? []).map((l) => [l.id, l.campanas?.colegios?.nombre ?? ""]));
  const deudas: Deuda[] = lista.map((p) => {
    const a = alumnos.get(p.alumno_id);
    return {
      id: p.id, alumnoId: p.alumno_id, numero: p.numero, saldo: Number(p.saldo), total: S(p.total), pagado: S(p.pagado),
      nombre: a ? `${a.nombres} ${a.apellidos}` : "Alumno",
      salon: a && (a.grado || a.seccion) ? salon(a) : "",
      colegio: colegio.get(p.alumno_id) ?? "",
      pedido: (itemsData ?? []).filter((i) => i.pedido_id === p.id).map((i) => `${i.cantidad > 1 ? `${i.cantidad} ` : ""}${i.productos?.nombre ?? ""}`).join(", ") || "Sin productos",
      foto: caras.get(p.alumno_id),
    };
  });
  const porCobrar = (todos ?? []).reduce((t, p) => t + Math.max(0, Number(p.saldo)), 0);
  const nDeben = (todos ?? []).filter((p) => Number(p.saldo) > 0).length;
  const sencilla = perfil.preferencias.vista === "sencilla";

  return (
    <div className={sencilla ? "simple" : undefined}>
      {sencilla ? <SimpleTitulo titulo="Cobrar" volver={{ href: "/panel", texto: "Inicio" }} /> : (
        <PageHeader title="Cobros" actions={<Link className="btn secondary" href="/panel/cobros/whatsapp"><Send className="i" /> Recordar por WhatsApp</Link>} />
      )}
      <Aviso {...aviso} />

      {(porVerificar ?? []).length > 0 && (
        <section className="verificar" id="verificar" aria-label="Pagos por confirmar">
          {(porVerificar ?? []).map((p) => {
            const pedido = p.pedidos as unknown as { numero: number; alumnos: { nombres: string; apellidos: string } };
            const quien = p.perfiles as unknown as { nombre: string } | null;
            return (
              <div key={p.id}>
                <Smartphone />
                <p>
                  <b>¿Llegó este {METODO[p.metodo] ?? p.metodo} de {S(p.monto)}?</b>
                  <span>{pedido.alumnos.nombres} {pedido.alumnos.apellidos}, {fecha(p.creado_en)}{p.operacion && `, operación ${p.operacion}`}{!sencilla && quien && `. Lo anotó ${quien.nombre}`}</span>
                </p>
                <form action={verificarPago}>
                  <input type="hidden" name="pago_id" value={p.id} />
                  <button className="btn" name="estado" value="confirmado">Sí llegó</button>
                  <button className="btn secondary" name="estado" value="rechazado">No llegó</button>
                </form>
              </div>
            );
          })}
        </section>
      )}

      <BusquedaViva placeholder="¿Quién vino a pagar?" />
      <Cobrador
        deudas={deudas} q={busqueda}
        resumen={busqueda ? `${deudas.length} ${deudas.length === 1 ? "pedido" : "pedidos"}` : `${nDeben} ${nDeben === 1 ? "pedido" : "pedidos"}, ${S(porCobrar)}`}
        vacio={busqueda ? "No encontré pedidos con ese nombre." : "Nadie debe. Todo está cobrado."}
      />
      {!busqueda && nDeben > deudas.length && <p className="muted-text">Se muestran los últimos {deudas.length}. Busca por nombre para ver los demás.</p>}
    </div>
  );
}
