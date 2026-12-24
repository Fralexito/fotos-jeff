import type { SupabaseClient } from "@supabase/supabase-js";

// Miniatura de cada alumno: su foto aprobada o, si aún no hay, la última editada (enlaces de 1 hora).
export async function carasDe(supabase: SupabaseClient, alumnos: string[]) {
  const caras = new Map<string, string>();
  if (alumnos.length === 0) return caras;
  const { data } = await supabase
    .from("fotos").select("alumno_id, ruta_vista, estado").in("alumno_id", alumnos)
    .in("estado", ["aprobada", "procesada"]).not("ruta_vista", "is", null)
    .order("creado_en", { ascending: false })
    .returns<{ alumno_id: string; ruta_vista: string; estado: string }[]>();
  const ruta = new Map<string, string>();
  for (const f of [...(data ?? [])].sort((a, b) => Number(b.estado === "aprobada") - Number(a.estado === "aprobada")))
    if (!ruta.has(f.alumno_id)) ruta.set(f.alumno_id, f.ruta_vista);
  if (ruta.size === 0) return caras;
  const { data: firmas } = await supabase.storage.from("procesadas").createSignedUrls([...ruta.values()], 3600);
  const url = new Map((firmas ?? []).filter((f) => f.path && f.signedUrl).map((f) => [f.path!, f.signedUrl]));
  for (const [id, r] of ruta) if (url.has(r)) caras.set(id, url.get(r)!);
  return caras;
}
