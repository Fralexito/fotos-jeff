-- Aviso del linter de Supabase: fijar search_path de privado.ip_web().
alter function privado.ip_web() set search_path = '';
