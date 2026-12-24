"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { X } from "lucide-react";
import { SimpleAvatar } from "@/components/simple";
import { registrarPago } from "../actions";

export type Deuda = {
  id: string; alumnoId: string; numero: number; nombre: string; salon: string; colegio: string; pedido: string;
  total: string; pagado: string; saldo: number; foto?: string;
};

const METODOS = [["efectivo", "Efectivo"], ["yape", "Yape"], ["plin", "Plin"]] as const;
const soles = (n: number) => `S/ ${n.toLocaleString("es-PE", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

function Registrar({ monto }: { monto: number }) {
  const { pending } = useFormStatus();
  return <button className="btn lg block" type="submit" disabled={pending || !(monto > 0)}>{pending ? "Guardando" : monto > 0 ? `Registrar ${soles(monto)}` : "Escribe el monto"}</button>;
}

// Formulario de pago de un pedido: todo, mitad u otro monto, y cómo pagó.
function Pago({ d, q }: { d: Deuda; q: string }) {
  const [parte, setParte] = useState<"todo" | "mitad" | "otro">("todo");
  const [otro, setOtro] = useState("");
  const [metodo, setMetodo] = useState<string>("efectivo");
  const monto = parte === "todo" ? d.saldo : parte === "mitad" ? Math.round(d.saldo * 50) / 100 : Number(otro.replace(",", ".")) || 0;
  return (
    <form action={registrarPago} className="pago">
      <input type="hidden" name="pedido_id" value={d.id} />
      <input type="hidden" name="q" value={q} />
      <input type="hidden" name="monto" value={monto} />
      <input type="hidden" name="metodo" value={metodo} />
      <div className="pago-monto">
        <span>Monto que paga</span>
        {parte === "otro" ? (
          <label>S/ <input autoFocus inputMode="decimal" value={otro} onChange={(e) => setOtro(e.target.value.replace(/[^\d.,]/g, ""))} placeholder="0" aria-label="Monto en soles" /></label>
        ) : <b>{soles(monto)}</b>}
        <span className={monto > d.saldo ? "txt-bad" : ""}>{monto > d.saldo ? `Es más de lo que debe (${soles(d.saldo)})` : `Debe ${soles(d.saldo)}`}</span>
      </div>
      <div className="opciones" role="group" aria-label="Cuánto paga">
        {([["todo", "Todo"], ["mitad", "Mitad"], ["otro", "Otro monto"]] as const).map(([v, t]) => (
          <button key={v} type="button" aria-pressed={parte === v} onClick={() => setParte(v)}>{t}</button>
        ))}
      </div>
      <p className="pago-sub">¿Cómo paga?</p>
      <div className="opciones" role="group" aria-label="Cómo paga">
        {METODOS.map(([v, t]) => <button key={v} type="button" aria-pressed={metodo === v} onClick={() => setMetodo(v)}>{t}</button>)}
      </div>
      {metodo !== "efectivo" && (
        <label className="field">N.º de operación<input name="operacion" inputMode="numeric" autoComplete="off" required placeholder="Sale en la captura del pago" /></label>
      )}
      <Registrar monto={monto} />
    </form>
  );
}

// Lista de quienes deben. Al tocar uno se abre el pago: hoja desde abajo en celular, panel al costado en computadora.
export function Cobrador({ deudas, q, resumen, vacio }: { deudas: Deuda[]; q: string; resumen: string; vacio: string }) {
  const [elegida, setElegida] = useState<string | null>(null);
  const hoja = useRef<HTMLDialogElement>(null);
  const conSaldo = deudas.filter((d) => d.saldo > 0);
  const d = deudas.find((x) => x.id === elegida) ?? null;
  const lateral = d ?? conSaldo[0] ?? null;

  // Tras registrar, la lista llega con saldos nuevos: se cierra la hoja.
  useEffect(() => { hoja.current?.close(); setElegida(null); }, [deudas]);

  const quien = (x: Deuda) => <p>{[x.salon, x.colegio].filter(Boolean).join(", ")}</p>;
  const abrir = (x: Deuda) => {
    setElegida(x.id);
    if (matchMedia("(max-width: 1080px)").matches) hoja.current?.showModal();
  };

  return (
    <div className="cobrador">
      <section className="deben">
        <header><h2>{q ? `Resultados de “${q}”` : "Deben"}</h2><span>{resumen}</span></header>
        {deudas.length === 0 ? <p className="simple-vacio">{vacio}</p> : (
          <ul>
            <li className="deben-cab" aria-hidden><span>Alumno</span><span>Pedido</span><span>Colegio</span><span>Debe</span></li>
            {deudas.map((x) => (
              <li key={x.id}>
                <button type="button" className="deuda" disabled={x.saldo <= 0} aria-pressed={lateral?.id === x.id} onClick={() => abrir(x)}>
                  <span className="deuda-quien"><SimpleAvatar nombre={x.nombre} foto={x.foto} /><span><b>{x.nombre}</b><small className="solo-movil">{[x.salon, x.colegio].filter(Boolean).join(", ")}</small></span></span>
                  <span className="deuda-dato">{x.pedido}<small>N.º {x.numero}</small></span>
                  <span className="deuda-dato">{x.colegio}<small>{x.salon}</small></span>
                  <strong className={x.saldo > 0 ? "debe" : "ok-text"}>{x.saldo > 0 ? soles(x.saldo) : "Pagado"}</strong>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {lateral && lateral.saldo > 0 && (
        <aside className="card pago-lado" aria-label="Registrar pago">
          <span className="muted-text">Cobrar a</span>
          <h2><Link href={`/panel/alumnos/${lateral.alumnoId}`}>{lateral.nombre}</Link></h2>
          {quien(lateral)}
          <Pago key={lateral.id} d={lateral} q={q} />
        </aside>
      )}

      <dialog ref={hoja} className="hoja-pago" aria-label="Registrar pago" onClick={(e) => e.target === e.currentTarget && hoja.current?.close()} onClose={() => setElegida(null)}>
        {d && (
          <div>
            <header>
              <SimpleAvatar nombre={d.nombre} foto={d.foto} />
              <div><h2>{d.nombre}</h2>{quien(d)}</div>
              <button type="button" className="icon-btn" aria-label="Cerrar" onClick={() => hoja.current?.close()}><X /></button>
            </header>
            <Pago key={d.id} d={d} q={q} />
          </div>
        )}
      </dialog>
    </div>
  );
}
