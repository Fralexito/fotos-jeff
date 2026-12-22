-- Búsqueda sin tildes ni mayúsculas: "rios" encuentra "Ríos", "nunez" encuentra "Núñez".
-- Columna calculada (solo lectura) con nombre, apellidos y código ya normalizados.
alter table public.alumnos add column if not exists busqueda text generated always as (
  translate(lower(coalesce(nombres, '') || ' ' || coalesce(apellidos, '') || ' ' || coalesce(codigo, '')), 'áéíóúüñàèìòù', 'aeiouunaeiou')
) stored;

alter table public.colegios add column if not exists busqueda text generated always as (
  translate(lower(coalesce(nombre, '') || ' ' || coalesce(codigo, '') || ' ' || coalesce(ciudad, '')), 'áéíóúüñàèìòù', 'aeiouunaeiou')
) stored;
