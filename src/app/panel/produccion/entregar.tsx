"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Check } from "lucide-react";
import { entregarPedidos } from "../acciones-erp";

export type PedidoEntrega = { id: string; nombre: string; salon: string; items: string; estado: string; debe: string | null };

function Boton({ n }: { n: number }) {
  const { pending } = useFormStatus();
  return <button className="btn lg block" type="submit" disabled={n === 0 || pending}>{pending ? "Guardando" : n === 0 ? "Marca los que entregas" : `Entregar ${n} ${n === 1 ? "pedido" : "pedidos"}`}</button>;
}

// Entrega por salón: se marcan los que se llevan su pedido y se confirma con un solo botón.
export function Entregar({ pedidos, volver }: { pedidos: PedidoEntrega[]; volver: string }) {
  const salones = [...new Set(pedidos.map((p) => p.salon))].sort((a, b) => a.localeCompare(b, "es", { numeric: true }));
  const listos = (s: string) => pedidos.filter((p) => p.salon === s && p.estado === "en_impresion").length;
  const [salon, setSalon] = useState(() => salones.find((s) => listos(s) > 0) ?? salones[0]);
  const [marcados, setMarcados] = useState<string[]>([]);
  const orden = (p: PedidoEntrega) => (p.estado === "en_impresion" ? 0 : p.estado === "entregado" ? 2 : 1);
  const lista = pedidos.filter((p) => p.salon === salon).sort((a, b) => orden(a) - orden(b) || a.nombre.localeCompare(b.nombre, "es"));
  return (
    <form action={entregarPedidos} className="entregar">
      <input type="hidden" name="volver" value={volver} />
      {marcados.map((id) => <input key={id} type="hidden" name="pedido" value={id} />)}
      {salones.length > 1 && (
        <div className="salones" role="group" aria-label="Salón">
          {salones.map((s) => <button key={s} type="button" aria-pressed={s === salon} onClick={() => setSalon(s)}>{s}<span>{listos(s)}</span></button>)}
        </div>
      )}
      <ul>
        {lista.map((p) => {
          const puede = p.estado === "en_impresion";
          return (
            <li key={p.id}>
              <label className={puede ? "" : "apagado"}>
                {p.estado === "entregado" ? <span className="hecho"><Check /></span> : (
                  <input type="checkbox" checked={marcados.includes(p.id)} disabled={!puede}
                    onChange={(e) => setMarcados((m) => (e.target.checked ? [...m, p.id] : m.filter((x) => x !== p.id)))} />
                )}
                <span><b>{p.nombre}</b><small>{puede ? p.items : p.estado === "entregado" ? "Ya se entregó" : "Todavía no está impreso"}</small></span>
                {p.debe && p.estado !== "entregado" && <em>Debe {p.debe}</em>}
              </label>
            </li>
          );
        })}
      </ul>
      <div className="barra-fija"><Boton n={marcados.length} /></div>
    </form>
  );
}
