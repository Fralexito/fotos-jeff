import { Check, Hourglass, ImageOff, ImageUp, Palette } from "lucide-react";
import { requirePerfil } from "@/lib/auth";
import { Aviso } from "@/components/aviso";
import { Modal } from "@/components/modal";
import { Empty, PageHeader, Tabs } from "@/components/ui";
import { salon } from "@/lib/datos";
import { revisarFotos, guardarFondo } from "../acciones-fotos";
import { Refrescar } from "@/components/refrescar";
import { Revisor, type FotoRevision } from "./revisor";
import { ElegirCampana, SubirFotos } from "./subir";
import { SimpleTitulo } from "@/components/simple";

const VISTAS = {
  revisar: { label: "Por revisar", estados: ["procesada", "excepcion"] },
  cola: { label: "En edición", estados: ["subida", "procesando"] },
  aprobadas: { label: "Aprobadas", estados: ["aprobada"] },
  rechazadas: { label: "Rechazadas", estados: ["rechazada"] },
} as const;
type Vista = keyof typeof VISTAS;

const SEMAFORO: Record<string, [string, FotoRevision["tono"]]> = {
  verde: ["Lista para imprimir", "bien"], amarillo: ["Mirar con cuidado", "mirar"], rojo: ["Tiene un problema", "mal"],
};

type Foto = {
  id: string; estado: string; producto: string; ruta_vista: string | null; motivo_excepcion: string | null;
  qa: { semaforo?: string; alertas?: string[]; salidas?: Record<string, string> } | null;
  alumnos: { codigo: string; nombres: string; apellidos: string; grado: string | null; seccion: string | null } | null;
};

const aHex = (rgb: string) => "#" + rgb.split(",").map((n) => Number(n).toString(16).padStart(2, "0")).join("");

export default async function Fotos({ searchParams }: { searchParams: Promise<{ campana?: string; ver?: string; ok?: string; error?: string }> }) {
  const { campana: pedida, ver: pedidaVista, ...aviso } = await searchParams;
  const { supabase, perfil } = await requirePerfil();

  const { data: campanas } = await supabase
    .from("campanas")
    .select("id, nombre, anio, estado, fondo_rgb, colegios(nombre)")
    .order("creado_en", { ascending: false });
  const lista = (campanas ?? []) as unknown as { id: string; nombre: string; anio: number; estado: string; fondo_rgb: string | null; colegios: { nombre: string } | null }[];
  const campana = lista.find((c) => c.id === pedida) ?? lista.find((c) => c.estado !== "cerrada") ?? lista[0];

  if (!campana) {
    return (
      <>
        <PageHeader title="Fotos" />
        <div className="card"><Empty icon={ImageOff} title="Primero crea una campaña">Las fotos se suben dentro de una campaña de un colegio.</Empty></div>
      </>
    );
  }

  const ver: Vista = pedidaVista && pedidaVista in VISTAS ? (pedidaVista as Vista) : "revisar";
  const cuenta = (estados: readonly string[]) =>
    supabase.from("fotos").select("id", { count: "exact", head: true }).eq("campana_id", campana.id).in("estado", estados as string[]);

  const [conteos, { data: fotosData }, { data: alumnos }, { data: productos }] = await Promise.all([
    Promise.all((Object.keys(VISTAS) as Vista[]).map((k) => cuenta(VISTAS[k].estados).then((r) => [k, r.count ?? 0] as const))),
    supabase
      .from("fotos")
      .select("id, estado, producto, ruta_vista, motivo_excepcion, qa, alumnos(codigo, nombres, apellidos, grado, seccion)")
      .eq("campana_id", campana.id)
      .in("estado", VISTAS[ver].estados as unknown as string[])
      .order("estado")
      .order("creado_en", { ascending: false })
      .limit(120),
    supabase.from("alumnos").select("id, codigo").eq("campana_id", campana.id),
    supabase.from("productos").select("codigo").eq("es_combo", false).eq("activo", true),
  ]);
  const n = Object.fromEntries(conteos) as Record<Vista, number>;
  const fotos = (fotosData ?? []) as unknown as Foto[];

  // Problemas primero, luego las que hay que mirar, al final las verdes.
  const peso = (f: Foto) => ({ rojo: 0, amarillo: 1, verde: 2 })[f.qa?.semaforo ?? ""] ?? (f.estado === "excepcion" ? 0 : 3);
  fotos.sort((a, b) => peso(a) - peso(b));

  // Enlaces firmados (1 hora) para ver y descargar desde el bucket privado.
  const rutas = [...new Set(fotos.flatMap((f) => [f.ruta_vista, ...Object.values(f.qa?.salidas ?? {})]).filter((r): r is string => !!r))];
  const firmadas = new Map<string, string>();
  if (rutas.length) {
    const { data } = await supabase.storage.from("procesadas").createSignedUrls(rutas, 3600);
    for (const d of data ?? []) if (d.path && d.signedUrl) firmadas.set(d.path, d.signedUrl);
  }

  const medidas = (productos ?? []).map((p) => p.codigo).filter((c) => /^\d+x\d+$|^carnet$/i.test(c));
  const opciones = medidas.length ? [...new Set(medidas)] : ["15x21", "20x30", "carnet"];
  const verdes = fotos.filter((f) => f.estado === "procesada" && f.qa?.semaforo === "verde").map((f) => f.id);
  const volver = `/panel/fotos?campana=${campana.id}&ver=${ver}`;
  const fondo = campana.fondo_rgb ?? "107,201,237";
  const colegio = campana.colegios?.nombre ?? "";
  const revision: FotoRevision[] = fotos.map((f) => {
    const a = f.alumnos;
    const [texto, tono] = f.estado === "aprobada" ? ["Aprobada", "bien" as const] : f.estado === "rechazada" ? ["Descartada", "" as const]
      : SEMAFORO[f.qa?.semaforo ?? ""] ?? (f.estado === "excepcion" ? ["Tiene un problema", "mal" as const] : ["", "" as const]);
    return {
      id: f.id, estado: f.estado, texto, tono, url: (f.ruta_vista && firmadas.get(f.ruta_vista)) || undefined,
      nombre: a ? `${a.nombres} ${a.apellidos}` : "Sin alumno asignado",
      detalle: [a && salon(a), f.producto.split(",").map((m) => m.replace("x", " × ")).join(" y "), a?.codigo].filter(Boolean).join(", "),
      alertas: f.qa?.alertas?.length ? f.qa.alertas : f.estado === "excepcion" && f.motivo_excepcion ? [f.motivo_excepcion] : [],
      salidas: Object.entries(f.qa?.salidas ?? {}).flatMap(([medida, ruta]) => (firmadas.get(ruta) ? [{ medida, url: firmadas.get(ruta)! }] : [])),
    };
  });
  const elegir = <ElegirCampana actual={campana.id} ver={ver} campanas={lista.map((c) => ({ id: c.id, texto: `${c.colegios?.nombre ?? ""}, ${c.nombre}` }))} />;
  const pestanas = <Tabs items={(Object.keys(VISTAS) as Vista[]).map((k) => ({ href: `/panel/fotos?campana=${campana.id}&ver=${k}`, label: VISTAS[k].label, count: n[k], active: k === ver }))} />;
  const aprobarTodas = ver === "revisar" && verdes.length > 1 && (
    <form action={revisarFotos}>
      <input type="hidden" name="accion" value="aprobar" />
      <input type="hidden" name="volver" value={volver} />
      {verdes.map((id) => <input key={id} type="hidden" name="id" value={id} />)}
      <button className="btn secondary" type="submit"><Check className="i" /> Aprobar las {verdes.length} listas</button>
    </form>
  );
  const revisor = revision.length === 0 ? (
    <div className="card">
      <Empty icon={ver === "cola" ? Hourglass : ImageOff} title={ver === "revisar" ? "Nada por revisar" : ver === "cola" ? "No hay fotos en edición" : "Sin fotos aquí"}>
        {ver === "revisar" ? "Cuando el motor termine una foto, aparece aquí." : null}
      </Empty>
    </div>
  ) : <Revisor key={ver + campana.id} fotos={revision} volver={volver} />;

  // Vista sencilla: mirar cada foto y decidir; subir y ajustar queda en la vista completa.
  if (perfil.preferencias.vista === "sencilla") {
    return (
      <div className="simple ancho">
        <Refrescar activo={n.cola > 0} />
        <SimpleTitulo titulo="Revisar fotos" volver={{ href: "/panel/mas", texto: "Más" }} sub={`${colegio}, ${campana.nombre}`} />
        <Aviso {...aviso} />
        {lista.length > 1 && elegir}
        {pestanas}
        {revisor}
        {aprobarTodas}
      </div>
    );
  }

  return (
    <>
      <Refrescar activo={n.cola > 0} />
      <PageHeader
        title="Fotos"
        actions={
          <>
            {aprobarTodas}
            <Modal label="Color de fondo" title="Color del fondo liso" icon={<Palette className="i" />} variant="secondary">
              <form action={guardarFondo} className="form">
                <input type="hidden" name="campana_id" value={campana.id} />
                <input type="hidden" name="volver" value={volver} />
                <p className="muted-text">El motor pinta este color detrás de cada alumno en <b>{campana.nombre}</b>. Solo cambia las fotos que se procesen desde ahora.</p>
                <label className="field fondo-campo">
                  Color
                  <input type="color" name="color" defaultValue={aHex(fondo)} />
                </label>
                <div className="form-foot"><button className="btn" type="submit">Guardar color</button></div>
              </form>
            </Modal>
            <Modal label="Subir fotos" title={`Subir fotos de ${colegio}`} icon={<ImageUp className="i" />}>
              <SubirFotos campanaId={campana.id} alumnos={alumnos ?? []} medidas={opciones} />
            </Modal>
          </>
        }
      />
      <Aviso {...aviso} />
      <div className="fotos-barra">{elegir}{pestanas}</div>
      {revisor}
    </>
  );
}
