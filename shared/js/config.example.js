export const CONFIG = Object.freeze({
  SUPABASE_URL: 'https://<proyecto>.supabase.co',
  SUPABASE_ANON_KEY: '<llave-publica-anon>',
  FUENTE_DATOS: 'mock',
  ZONA_HORARIA: 'America/Mexico_City',
  RUTA_DATOS: new URL('../../data/', import.meta.url).href,
  MOCK_LATENCIA_MS: 450,
  AVISO_ESPERA_SEG: 60,
});