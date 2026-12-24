import Link from "next/link";
import { CalendarDays, Camera, ChartColumn, Handshake, Images, Layers, LogOut, Package, Printer, School, Settings, Sheet, Sparkles, Sun, Tag, Vault } from "lucide-react";
import { puede, requirePerfil } from "@/lib/auth";
import { salir } from "../../login/actions";
import { SimpleTitulo } from "@/components/simple";
import { CambiarVista } from "./vista";

// Todas las secciones en tres grupos. Inicio, Cobrar y Alumnos ya están en la barra de abajo.
export default async function Mas() {
  const { perfil } = await requirePerfil();
  const sencilla = perfil.preferencias.vista === "sencilla";
  const grupos = [
    { titulo: "Trabajo", items: [
      { href: "/panel/fotos", t: "Fotos", I: Images, ok: true },
      { href: "/panel/produccion?vista=tablero", t: "Producción", I: Printer, ok: true },
      { href: "/panel/produccion?vista=entregas", t: "Entregas", I: Package, ok: true },
      { href: "/panel/calendario", t: "Calendario", I: CalendarDays, ok: true },
      { href: "/panel/colegios", t: "Colegios", I: School, ok: true },
      { href: "/panel/hoy", t: "Resumen del día", I: Sun, ok: true },
      { href: "/panel/tabla", t: "Tabla general", I: Sheet, ok: !sencilla },
    ] },
    { titulo: "Dinero", items: [
      { href: "/panel/caja", t: "Caja", I: Vault, ok: puede(perfil, "caja") },
      { href: "/panel/reportes", t: "Reportes", I: ChartColumn, ok: puede(perfil, "reportes") },
      { href: "/panel/catalogo", t: "Catálogo", I: Tag, ok: puede(perfil, "catalogo") },
      { href: "/panel/clientes", t: "Clientes", I: Handshake, ok: puede(perfil, "clientes") },
    ] },
    { titulo: "Estudio", items: [
      { href: "/panel/inventario", t: "Materiales", I: Layers, ok: true },
      { href: "/panel/equipos", t: "Equipos", I: Camera, ok: true },
      { href: "/panel/asistente", t: "Asistente", I: Sparkles, ok: puede(perfil, "reportes") },
      { href: "/panel/ajustes", t: "Ajustes", I: Settings, ok: true },
    ] },
  ];
  return (
    <div className="simple ancho">
      <SimpleTitulo titulo="Más" />
      {grupos.map(({ titulo, items }) => {
        const visibles = items.filter((i) => i.ok);
        return visibles.length > 0 && (
          <section key={titulo} className="mas-grupo">
            <h2>{titulo}</h2>
            <div className="mas-grid">{visibles.map(({ href, t, I }) => <Link key={href} href={href}><I /><b>{t}</b></Link>)}</div>
          </section>
        );
      })}
      <div className="mas-pie">
        <CambiarVista prefs={perfil.preferencias} />
        <form action={salir}><button type="submit" className="btn secondary"><LogOut className="i" /> Cerrar sesión</button></form>
      </div>
    </div>
  );
}
