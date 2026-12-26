import {
  getCurrentScope,
  nextTick,
  onScopeDispose,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

/**
 * Manejo de foco para diálogos (WAI-ARIA «dialog modal»):
 * - al activarse recuerda quién tenía el foco y lo mueve adentro (`[data-autofocus]` tiene prioridad);
 * - Tab / Shift+Tab ciclan dentro del contenedor (`onKeydown`);
 * - al desactivarse —o al destruirse el componente— devuelve el foco al elemento original.
 */
export function useFocusTrap(
  container: Readonly<Ref<HTMLElement | null | undefined>>,
  active: MaybeRefOrGetter<boolean>,
) {
  let previouslyFocused: HTMLElement | null = null

  function restoreFocus() {
    previouslyFocused?.focus()
    previouslyFocused = null
  }

  watch(
    () => toValue(active),
    async (isActive) => {
      if (!isActive) {
        restoreFocus()
        return
      }

      previouslyFocused =
        document.activeElement instanceof HTMLElement ? document.activeElement : null

      await nextTick()
      const element = container.value
      if (!element) return

      const target =
        element.querySelector<HTMLElement>('[data-autofocus]') ??
        element.querySelector<HTMLElement>(FOCUSABLE) ??
        element
      target.focus()
    },
    { immediate: true, flush: 'post' },
  )

  // Si el componente se destruye con el diálogo abierto (p. ej. cambió la ruta), también devolvemos el foco.
  if (getCurrentScope()) onScopeDispose(restoreFocus)

  function onKeydown(event: KeyboardEvent) {
    if (event.key !== 'Tab') return

    const element = container.value
    if (!element) return

    const items = Array.from(element.querySelectorAll<HTMLElement>(FOCUSABLE))
    const first = items[0]
    const last = items[items.length - 1]

    if (!first || !last) {
      event.preventDefault()
      element.focus()
      return
    }

    const current = document.activeElement
    if (event.shiftKey && (current === first || current === element)) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && current === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return { onKeydown }
}
