import type { Directive } from 'vue'

/*
 * Directivas propias. Una directiva es la herramienta justa cuando hay que tocar el DOM de un
 * elemento concreto (listeners globales, foco, medidas); si lo que se necesita es lógica reutilizable
 * con estado, corresponde un composable. Acá hay una sola porque la app no necesita más.
 */

/* ───────────────────────── v-click-outside ───────────────────────── */

type OutsideHandler = (event: PointerEvent) => void

interface OutsideState {
  handler: OutsideHandler
  listener: (event: PointerEvent) => void
}

// Estado por elemento en un WeakMap: se libera solo cuando el nodo deja de existir.
const outsideStates = new WeakMap<HTMLElement, OutsideState>()

/** Llama al handler cuando el usuario presiona fuera del elemento. */
export const vClickOutside: Directive<HTMLElement, OutsideHandler> = {
  mounted(el, binding) {
    const state: OutsideState = {
      handler: binding.value,
      listener: (event) => {
        if (!el.contains(event.target as Node)) state.handler(event)
      },
    }
    outsideStates.set(el, state)
    document.addEventListener('pointerdown', state.listener)
  },
  updated(el, binding) {
    // El padre puede pasar una función nueva en cada render: nos quedamos con la última.
    const state = outsideStates.get(el)
    if (state) state.handler = binding.value
  },
  unmounted(el) {
    const state = outsideStates.get(el)
    if (state) document.removeEventListener('pointerdown', state.listener)
    outsideStates.delete(el)
  },
}
