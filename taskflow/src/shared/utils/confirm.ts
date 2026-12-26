/**
 * Único punto de la app que pide confirmación al usuario.
 * Hoy usa `window.confirm`; si mañana se quiere un diálogo propio, se cambia acá
 * (y los tests ya lo mockean en un solo lugar).
 */
export function confirmAction(message: string): boolean {
  return typeof window.confirm === 'function' ? window.confirm(message) : true
}
