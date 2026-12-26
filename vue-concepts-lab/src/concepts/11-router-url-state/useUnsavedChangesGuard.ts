import { onBeforeRouteLeave } from 'vue-router'

/**
 * Pide confirmación antes de abandonar la ruta si hay cambios sin guardar.
 * `confirmLeave` es inyectable para poder testearlo sin `window.confirm`.
 */
export function useUnsavedChangesGuard(
  isDirty: () => boolean,
  confirmLeave: () => boolean = () =>
    window.confirm('Tenés cambios sin guardar. ¿Querés salir igual?'),
) {
  // Devolver `false` cancela la navegación; `true` la deja continuar.
  onBeforeRouteLeave(() => (isDirty() ? confirmLeave() : true))
}
