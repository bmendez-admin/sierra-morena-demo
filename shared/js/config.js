export const CONFIG = Object.freeze({
  SUPABASE_URL: 'https://uubbcebqoafaqykoeevh.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable__vSZ8OOtQaKWIuASOIZcJA_2piWv4Bh',
  FUENTE_DATOS: Object.freeze({
    catalogo: 'supabase',
    avisos: 'mock',
    auth: 'mock',
    comanda: 'mock',
    cocina: 'mock',
  }),
  ZONA_HORARIA: 'America/Mexico_City',
  RUTA_DATOS: new URL('../../data/', import.meta.url).href,
  MOCK_LATENCIA_MS: 450,
  AVISO_ESPERA_SEG: 60,
  COCINA_AMBAR_MIN: 10,
  COCINA_ROJO_MIN: 20,
  COCINA_DESHACER_SEG: 5,
  INTERVALO_REFRESCO_MS: 30000,
});