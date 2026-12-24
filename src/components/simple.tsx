import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";

// Piezas de la vista sencilla: pensadas como una app de celular, con letra grande y una cosa por fila.

export function SimpleTitulo({ titulo, volver, sub }: { titulo: string; volver?: { href: string; texto: string }; sub?: string }) {
  return (
    <header className="simple-hola">
      {volver && <Link className="simple-volver" href={volver.href} aria-label={`Volver a ${volver.texto}`} title={volver.texto}><ArrowLeft /></Link>}
      <div>
        <h1>{titulo}</h1>
        {sub && <p>{sub}</p>}
      </div>
    </header>
  );
}

export type Fila = {
  key: string; titulo: string; sub?: string; valor?: string; tono?: "bien" | "debe" | "suave"; href?: string;
  /** Nombre para las iniciales cuando no hay foto. */
  avatar?: string; foto?: string;
  /** Avance de 0 a 1: dibuja una barra bajo el texto. */
  avance?: number;
};

// Foto del alumno; si aún no hay, sus iniciales.
export function SimpleAvatar({ nombre, foto }: { nombre: string; foto?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (foto) return <span className="simple-av con-foto"><img src={foto} alt="" loading="lazy" /></span>;
  const limpio = nombre.replace(/^(I\.?E\.?P?\.?|Colegio)\s+/i, "").replace(/^N\.?\s*[°º]\s*\d+\s*/i, "").replace(/[,.]/g, " ");
  const partes = limpio.split(/\s+/).filter(Boolean);
  return <span className="simple-av" aria-hidden>{((partes[0]?.[0] ?? "") + (partes[1]?.[0] ?? "")).toUpperCase()}</span>;
}

export function SimpleLista({ filas, vacio }: { filas: Fila[]; vacio: string }) {
  if (filas.length === 0) return <p className="simple-vacio">{vacio}</p>;
  return (
    <div className="simple-lista">
      {filas.map((f) => {
        const dentro = (
          <>
            {(f.avatar || f.foto) && <SimpleAvatar nombre={f.avatar ?? f.titulo} foto={f.foto} />}
            <span className="quien">
              <b>{f.titulo}</b>
              {f.sub && <small>{f.sub}</small>}
              {f.avance !== undefined && <span className="progress"><span style={{ width: `${Math.round(f.avance * 100)}%` }} /></span>}
            </span>
            {f.valor && <span className={`valor ${f.tono ?? ""}`}>{f.valor}</span>}
            {f.href && f.avance === undefined && <ChevronRight className="flecha" />}
          </>
        );
        return f.href ? (
          <Link key={f.key} className="simple-item" href={f.href}>{dentro}</Link>
        ) : (
          <div key={f.key} className="simple-item">{dentro}</div>
        );
      })}
    </div>
  );
}

export function SimpleNumeros({ items }: { items: { texto: string; valor: string; tono?: "bien" | "debe"; href?: string }[] }) {
  return (
    <div className="simple-numeros">
      {items.map((i) => {
        const dentro = (<><small>{i.texto}</small><b className={i.tono === "debe" ? "debe" : i.tono === "bien" ? "" : "neutro"}>{i.valor}</b></>);
        return i.href ? <Link key={i.texto} href={i.href}>{dentro}</Link> : <div key={i.texto} className="simple-num">{dentro}</div>;
      })}
    </div>
  );
}
