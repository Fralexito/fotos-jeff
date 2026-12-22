// Edge Function "web-fotos": la web pública pide las fotos de UN alumno con el código secreto del pedido.
// Solo devuelve vistas previas aprobadas, firmadas por 10 minutos. Nunca lista ni expone rutas.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const ORIGENES = ["https://fotos-jefferson.vercel.app", "http://localhost:5173", "null"];

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  const cors = {
    "Access-Control-Allow-Origin": ORIGENES.includes(origin) ? origin : ORIGENES[0],
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "content-type": "application/json" } });
  if (req.method !== "POST") return json({ error: "metodo" }, 405);

  let codigo = "";
  try { codigo = String((await req.json())?.codigo ?? "").trim().toUpperCase().slice(0, 20); } catch { return json({ error: "datos" }, 400); }
  if (!/^FJ-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/.test(codigo)) return json({ fotos: null });

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "sin-ip";
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data, error } = await sb.rpc("web_fotos_rutas", { p_codigo: codigo, p_ip: ip });
  if (error) return json({ error: error.message.includes("demasiados") ? "demasiados_intentos" : "error" }, error.message.includes("demasiados") ? 429 : 500);
  if (!data) return json({ fotos: null });

  const lista = (data.fotos ?? []) as { id: string; ruta: string }[];
  if (!lista.length) return json({ fotos: [] });
  const { data: firmadas, error: e2 } = await sb.storage.from("procesadas").createSignedUrls(lista.map((f) => f.ruta), 600);
  if (e2) return json({ error: "error" }, 500);
  return json({ fotos: lista.map((f, i) => ({ id: f.id, url: firmadas?.[i]?.signedUrl ?? null })).filter((f) => f.url) });
});
