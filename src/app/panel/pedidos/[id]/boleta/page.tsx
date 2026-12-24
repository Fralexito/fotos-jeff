import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Send } from "lucide-react";
import { requirePerfil } from "@/lib/auth";
import { Imprimir } from "@/components/imprimir";
import { S, fecha, whatsapp } from "@/lib/formato";

type Boleta = {
  id: string; numero: number; estado: string; total: number; creado_en: string; codigo_web: string; sede: string;
  alumnos: { id: string; nombres: string; apellidos: string; grado: string | null; seccion: string | null; apoderado_telefono: string | null } | null;
  campanas: { nombre: string; colegios: { nombre: string } | null } | null;
  pedido_items: { cantidad: number; precio_unitario: number; productos: { nombre: string } | null }[];
};

const WEB = "fotos-jefferson.vercel.app";

// Boleta para entregar al apoderado: lo que pidió, cuánto pagó y el código para ver su pedido en la web.
export default async function BoletaPedido({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requirePerfil();
  const { data: p } = await supabase
    .from("pedidos")
    .select("id, numero, estado, total, creado_en, codigo_web, sede, alumnos(id, nombres, apellidos, grado, seccion, apoderado_telefono), campanas(nombre, colegios(nombre)), pedido_items(cantidad, precio_unitario, productos(nombre))")
    .eq("id", id)
    .returns<Boleta[]>()
    .maybeSingle();
  if (!p) notFound();

  const [{ data: saldo }, { data: sede }] = await Promise.all([
    supabase.from("pedidos_saldo").select("pagado, saldo").eq("id", id).maybeSingle(),
    supabase.from("sedes").select("nombre, telefono").eq("id", p.sede).maybeSingle(),
  ]);
  const pagado = Number(saldo?.pagado ?? 0);
  const debe = Number(saldo?.saldo ?? 0);
  const a = p.alumnos;
  const nombre = a ? `${a.nombres} ${a.apellidos}` : "Alumno";
  const tel = sede?.telefono ? sede.telefono.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3") : null;
  const mensaje = `Hola, le saluda FOTOS JEFFERSON. Este es el código del pedido N.º ${p.numero} de ${a?.nombres.split(" ")[0] ?? "su hijo(a)"}: ${p.codigo_web}. Con él puede ver cómo va su pedido en ${WEB} (opción "Mi pedido").`;
  const wa = whatsapp(a?.apoderado_telefono, mensaje);

  return (
    <div className="boleta-pagina">
      <div className="boleta-acciones no-print">
        {a && <Link className="btn ghost" href={`/panel/alumnos/${a.id}`}><ChevronLeft className="i" /> Volver</Link>}
        {wa && <a className="btn wa" href={wa}><Send className="i" /> Enviar código por WhatsApp</a>}
        <Imprimir label="Imprimir boleta" />
      </div>

      <article className="boleta">
        <header>
          <b>FOTOS JEFFERSON</b>
          <small>Sede {sede?.nombre ?? p.sede}{tel && ` · WhatsApp ${tel}`}</small>
        </header>
        <div className="boleta-fila"><span>Pedido</span><b>N.º {p.numero}</b></div>
        <div className="boleta-fila"><span>Fecha</span><b>{fecha(p.creado_en)}</b></div>
        <div className="boleta-fila"><span>Alumno</span><b>{nombre}</b></div>
        <div className="boleta-fila"><span>Colegio</span><b>{p.campanas?.colegios?.nombre ?? "—"}{a?.grado ? ` · ${a.grado}.º ${a.seccion ?? ""}` : ""}</b></div>
        <ul className="boleta-items">
          {p.pedido_items.map((i, k) => (
            <li key={k}><span>{i.cantidad > 1 ? `${i.cantidad} × ` : ""}{i.productos?.nombre ?? "Producto"}</span><b>{S(i.cantidad * Number(i.precio_unitario))}</b></li>
          ))}
        </ul>
        <div className="boleta-fila total"><span>Total</span><b>{S(p.total)}</b></div>
        <div className="boleta-fila"><span>Pagó</span><b>{S(pagado)}</b></div>
        <div className={`boleta-fila ${debe > 0 ? "debe" : "ok"}`}><span>{debe > 0 ? "Falta pagar" : "Estado"}</span><b>{debe > 0 ? S(debe) : "Pagado"}</b></div>
        <div className="boleta-codigo">
          <small>Código para ver su pedido</small>
          <b>{p.codigo_web}</b>
          <small>Entre a <u>{WEB}</u>, toque “Mi pedido” y escriba este código.</small>
        </div>
        <footer>¡Gracias por su confianza!</footer>
      </article>
    </div>
  );
}
