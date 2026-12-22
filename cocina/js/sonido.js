const CLAVE_SILENCIO = 'sierra-morena:cocina:silencio';
const NOTAS = Object.freeze([
  { frecuencia: 880, inicio: 0 },
  { frecuencia: 1175, inicio: 0.18 },
]);
const DURACION_NOTA = 0.16;
const VOLUMEN = 0.25;

let contexto = null;

export function leerSilencio() {
  try {
    return window.localStorage.getItem(CLAVE_SILENCIO) === '1';
  } catch {
    return false;
  }
}

export function guardarSilencio(silencio) {
  try {
    if (silencio) window.localStorage.setItem(CLAVE_SILENCIO, '1');
    else window.localStorage.removeItem(CLAVE_SILENCIO);
  } catch {
    return;
  }
}

export function desbloquearAudio() {
  const Contexto = window.AudioContext ?? window.webkitAudioContext;
  if (!Contexto) return;
  contexto ??= new Contexto();
  if (contexto.state === 'suspended') contexto.resume().catch(() => {});
}

export function sonarAviso() {
  if (!contexto || contexto.state !== 'running') return;
  const ahora = contexto.currentTime;
  for (const { frecuencia, inicio } of NOTAS) {
    const oscilador = contexto.createOscillator();
    const ganancia = contexto.createGain();
    oscilador.type = 'sine';
    oscilador.frequency.value = frecuencia;
    ganancia.gain.setValueAtTime(0.0001, ahora + inicio);
    ganancia.gain.exponentialRampToValueAtTime(VOLUMEN, ahora + inicio + 0.02);
    ganancia.gain.exponentialRampToValueAtTime(0.0001, ahora + inicio + DURACION_NOTA);
    oscilador.connect(ganancia).connect(contexto.destination);
    oscilador.start(ahora + inicio);
    oscilador.stop(ahora + inicio + DURACION_NOTA + 0.02);
  }
}