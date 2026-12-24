"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { CalendarDays, ChartColumn, GraduationCap, HandCoins, Handshake, House, Images, Layers, LayoutGrid, Package, Printer, School, Settings, Tag, Vault } from "lucide-react";

const ICONOS = {
  inicio: House, colegios: School, alumnos: GraduationCap, fotos: Images, produccion: Printer, entregas: Package, calendario: CalendarDays,
  cobros: HandCoins, caja: Vault, reportes: ChartColumn, clientes: Handshake, catalogo: Tag, inventario: Layers, ajustes: Settings, mas: LayoutGrid,
};

export type ItemNav = { href: string; texto: string; icono: keyof typeof ICONOS; count?: number };

// Secciones que no tienen enlace propio en el menú y se marcan en su grupo.
const DE_COLEGIOS = /^\/panel\/(colegios|campanas|pedidos|alumnos|buscar|tabla)/;

export function Nav({ items, movil }: { items: ItemNav[]; movil?: boolean }) {
  const ruta = usePathname();
  const entregas = useSearchParams().get("vista") === "entregas";
  const enlazados = items.map((i) => i.href.split("?")[0]);
  return items.map(({ href, texto, icono, count }) => {
    const Icono = ICONOS[icono];
    const activo =
      href === "/panel" ? ruta === href
      : icono === "colegios" || icono === "alumnos" ? DE_COLEGIOS.test(ruta)
      : icono === "produccion" ? ruta === "/panel/produccion" && (!entregas || !items.some((i) => i.icono === "entregas"))
      : icono === "entregas" ? ruta === "/panel/produccion" && entregas
      : icono === "mas" ? movil ? ruta !== "/panel" && !DE_COLEGIOS.test(ruta) && !enlazados.some((e) => e !== "/panel" && e !== href && ruta.startsWith(e)) : ruta === href
      : ruta.startsWith(href);
    return (
      <Link key={href} href={href} className="navlink" aria-current={activo ? "page" : undefined}>
        <Icono className="i" />
        <span>{texto}</span>
        {!!count && <span className="count">{count}</span>}
      </Link>
    );
  });
}
