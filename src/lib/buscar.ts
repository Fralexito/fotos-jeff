export const sinTildes = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Normaliza lo que se escribe en un buscador: sin tildes, en minúsculas y sin caracteres que rompan el filtro.
export function palabrasBusqueda(texto: string) {
  return sinTildes(texto)
    .replace(/[%_,()*\\]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5);
}

// Aplica cada palabra como filtro sobre la columna `busqueda` (todas deben aparecer, en cualquier orden).
export function filtrarBusqueda<Q extends { ilike: (col: string, patron: string) => Q }>(consulta: Q, texto: string): Q {
  return palabrasBusqueda(texto).reduce((q, p) => q.ilike("busqueda", `%${p}%`), consulta);
}
