"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Check, CircleAlert, Download, Hourglass, RotateCcw, X } from "lucide-react";
import { revisarFotos } from "../acciones-fotos";

export type FotoRevision = {
  id: string; url?: string; nombre: string; detalle: string; estado: string;
  tono: "bien" | "mirar" | "mal" | ""; texto: string; alertas: string[]; salidas: { medida: string; url: string }[];
};

// Un formulario por botón: la acción va en un campo oculto y no depende de qué botón envió el formulario.
function Accion({ id, volver, accion, className, children }: { id: string; volver: string; accion: string; className: string; children: React.ReactNode }) {
  return (
    <form action={revisarFotos}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="volver" value={volver} />
      <input type="hidden" name="accion" value={accion} />
      <Boton className={className}>{children}</Boton>
    </form>
  );
}
function Boton({ className, children }: { className: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return <button className={className} type="submit" disabled={pending}>{children}</button>;
}

const Espera = ({ estado }: { estado: string }) => (
  <span className="foto-espera"><Hourglass className="i" />{estado === "procesando" ? "Editando" : estado === "subida" ? "En cola" : "Sin vista previa"}</span>
);

// Revisión de fotos. Celular: una grande con miniaturas. Computadora: cuadrícula con la elegida al costado.
export function Revisor({ fotos, volver }: { fotos: FotoRevision[]; volver: string }) {
  const [n, setN] = useState(0);
  const i = Math.min(n, fotos.length - 1);
  const f = fotos[i];
  const editable = f.estado !== "subida" && f.estado !== "procesando";
  return (
    <div className="revisor">
      <div className="revisor-lista" role="group" aria-label="Fotos">
        {fotos.map((x, k) => (
          <button key={x.id} type="button" aria-pressed={k === i} onClick={() => setN(k)} aria-label={`${x.nombre}. ${x.texto}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span className="marco">{x.url ? <img src={x.url} alt="" loading="lazy" /> : <Espera estado={x.estado} />}</span>
            <span className="pie"><b>{x.nombre}</b>{x.texto && <small className={x.tono}>{x.texto}</small>}</span>
          </button>
        ))}
      </div>
      <section className="revisor-foto" aria-label="Foto elegida">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="marco">{f.url ? <img src={f.url} alt={f.nombre} /> : <Espera estado={f.estado} />}</div>
        <div className="revisor-datos">
          <div><h2>{f.nombre}</h2><p>{f.detalle}</p></div>
          {f.texto && <span className={`revisor-estado ${f.tono}`}>{f.tono === "bien" ? <Check /> : f.tono ? <CircleAlert /> : null}{f.texto}</span>}
        </div>
        {f.alertas.length > 0 && <ul className="revisor-alertas">{f.alertas.map((a) => <li key={a}><CircleAlert />{a}</li>)}</ul>}
        {f.salidas.length > 0 && (
          <div className="revisor-salidas">{f.salidas.map((s) => <a key={s.medida} className="btn ghost sm" href={s.url} target="_blank" rel="noopener noreferrer"><Download className="i" /> {s.medida}</a>)}</div>
        )}
        {editable && (
          <div className="revisor-acciones">
            <Accion id={f.id} volver={volver} accion="reprocesar" className="btn lg secondary"><RotateCcw className="i" /> Corregir</Accion>
            {f.estado === "aprobada"
              ? <Accion id={f.id} volver={volver} accion="rechazar" className="btn lg danger"><X className="i" /> No sirve</Accion>
              : <Accion id={f.id} volver={volver} accion="aprobar" className="btn lg">Aprobar</Accion>}
          </div>
        )}
        {editable && f.estado !== "aprobada" && f.estado !== "rechazada" && <div className="revisor-descartar"><Accion id={f.id} volver={volver} accion="rechazar" className="btn ghost sm">Descartar esta foto</Accion></div>}
      </section>
    </div>
  );
}
