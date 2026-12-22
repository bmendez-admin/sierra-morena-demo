/**
 * @template T
 * @param {HTMLButtonElement|null} boton
 * @param {() => Promise<T>} tarea
 * @param {(error: unknown) => void} alFallar
 * @returns {Promise<T|undefined>}
 */
export async function ejecutarConBoton(boton, tarea, alFallar) {
  if (boton?.disabled) return undefined;
  if (boton) {
    boton.disabled = true;
    boton.setAttribute('aria-busy', 'true');
  }
  try {
    return await tarea();
  } catch (error) {
    alFallar(error);
    return undefined;
  } finally {
    if (boton?.isConnected) {
      boton.disabled = false;
      boton.removeAttribute('aria-busy');
    }
  }
}