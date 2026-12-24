import Link from "next/link";
import { requirePerfil, puede } from "@/lib/auth";
import { Marca } from "@/components/marca";
import { Suspense } from "react";
import { Nav, type ItemNav } from "./nav";
import { Topbar } from "./topbar";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { supabase, perfil } = await requirePerfil();
  const dinero = puede(perfil, "cobros");
  const [{ count: porVerificar }, { count: porRevisar }] = await Promise.all([
    dinero
      ? supabase.from("pagos").select("id", { count: "exact", head: true }).eq("estado", "por_verificar")
      : Promise.resolve({ count: 0 }),
    supabase.from("fotos").select("id", { count: "exact", head: true }).in("estado", ["procesada", "excepcion"]),
  ]);

  const inicio: ItemNav = { href: "/panel", texto: "Inicio", icono: "inicio" };
  const fotos: ItemNav = { href: "/panel/fotos", texto: "Fotos", icono: "fotos", count: porRevisar ?? 0 };
  const cobros: ItemNav = { href: "/panel/cobros", texto: "Cobros", icono: "cobros", count: porVerificar ?? 0 };
  const entregas: ItemNav = { href: "/panel/produccion?vista=entregas", texto: "Entregas", icono: "entregas" };
  const p = perfil.preferencias;

  // Vista sencilla: solo lo esencial. Completa: tres grupos. Lo demás vive en "Todo".
  const grupos: [string, ItemNav[]][] = p.vista === "sencilla"
    ? [["", [inicio, ...(dinero ? [{ ...cobros, texto: "Cobrar" }] : []), { href: "/panel/colegios", texto: "Alumnos", icono: "alumnos" }, { ...entregas, texto: "Entregar" }, ...(dinero ? [] : [fotos]), { href: "/panel/mas", texto: "Más", icono: "mas" }]]]
    : [
        ["", [inicio]],
        ["Trabajo", [
          { href: "/panel/colegios", texto: "Colegios", icono: "colegios" }, fotos,
          { href: "/panel/produccion", texto: "Producción", icono: "produccion" }, entregas,
          { href: "/panel/calendario", texto: "Calendario", icono: "calendario" },
        ]],
        ["Dinero", [
          ...(dinero ? [cobros, { href: "/panel/caja", texto: "Caja", icono: "caja" } as ItemNav] : []),
          ...(puede(perfil, "reportes") ? [{ href: "/panel/reportes", texto: "Reportes", icono: "reportes" } as ItemNav] : []),
        ]],
        ["Estudio", [
          ...(puede(perfil, "clientes") ? [{ href: "/panel/clientes", texto: "Clientes", icono: "clientes" } as ItemNav] : []),
          ...(puede(perfil, "catalogo") ? [{ href: "/panel/catalogo", texto: "Catálogo", icono: "catalogo" } as ItemNav] : []),
          { href: "/panel/inventario", texto: "Materiales", icono: "inventario" },
          { href: "/panel/ajustes", texto: "Ajustes", icono: "ajustes" },
          { href: "/panel/mas", texto: "Todo", icono: "mas" },
        ]],
      ];
  // Celular: cuatro accesos abajo.
  const movil: ItemNav[] = [
    inicio, dinero ? { ...cobros, texto: "Cobrar" } : fotos,
    { href: "/panel/colegios", texto: "Alumnos", icono: "alumnos" }, { href: "/panel/mas", texto: "Más", icono: "mas" },
  ];

  return (
    <div className="app" data-vista={p.vista} data-color={p.color} data-tema={p.tema} data-letra={p.letra} data-densidad={p.densidad}>
      <aside className="side" aria-label="Secciones">
        <Link href="/panel" className="logo"><Marca /><b>FOTOS JEFFERSON</b></Link>
        <nav className="side-nav" aria-label="Menú">
          {grupos.map(([titulo, items]) => items.length > 0 && (
            <div key={titulo} className="side-grupo">
              {titulo && <div className="section">{titulo}</div>}
              <Nav items={items} />
            </div>
          ))}
        </nav>
      </aside>
      <main>
        <Suspense>
          <Topbar cobros={dinero} catalogo={puede(perfil, "catalogo")} clientes={puede(perfil, "clientes")} prefs={p} nombre={perfil.nombre} />
        </Suspense>
        <div className="content">{children}</div>
      </main>
      <nav className="abajo" aria-label="Menú principal"><Nav items={movil} movil /></nav>
    </div>
  );
}
