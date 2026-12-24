// Logo de la empresa: la J dentro de un marco de cuadro (el mismo de la web pública).
export function Marca() {
  return (
    <svg className="marca" viewBox="0 0 30 36" aria-hidden>
      <path d="M0 0h30v36H0z" fill="var(--marca-1)" />
      <path d="M5 5h20v26H5z" fill="var(--marca-2)" />
      <path d="M17 11h4v10a6 6 0 0 1-12 0h4a2 2 0 0 0 4 0z" fill="var(--marca-1)" />
    </svg>
  );
}
