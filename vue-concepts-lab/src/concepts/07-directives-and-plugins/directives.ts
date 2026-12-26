import type { Directive } from 'vue'

/* ───────────────────────── v-focus ───────────────────────── */

/** `v-focus` enfoca al montar. `v-focus="false"` lo desactiva (útil en condicionales). */
export const vFocus: Directive<HTMLElement, boolean | undefined> = {
  mounted(el, binding) {
    if (binding.value !== false) el.focus()
  },
}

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

/* ───────────────────────── v-long-press ───────────────────────── */

export interface LongPressOptions {
  handler: (event: PointerEvent) => void
  /** Milisegundos de presión sostenida. Por defecto 600. */
  delay?: number
}

interface LongPressState {
  options: LongPressOptions
  dispose: () => void
}

const longPressStates = new WeakMap<HTMLElement, LongPressState>()

/** `v-long-press="{ handler, delay }"`: dispara el handler tras una presión sostenida. */
export const vLongPress: Directive<HTMLElement, LongPressOptions> = {
  mounted(el, binding) {
    let timer: ReturnType<typeof setTimeout> | undefined
    const state: LongPressState = { options: binding.value, dispose: () => {} }

    const cancel = () => clearTimeout(timer)
    const start = (event: Event) => {
      cancel()
      timer = setTimeout(
        () => state.options.handler(event as PointerEvent),
        state.options.delay ?? 600,
      )
    }

    const cancelEvents = ['pointerup', 'pointerleave', 'pointercancel'] as const
    el.addEventListener('pointerdown', start)
    for (const name of cancelEvents) el.addEventListener(name, cancel)

    state.dispose = () => {
      cancel()
      el.removeEventListener('pointerdown', start)
      for (const name of cancelEvents) el.removeEventListener(name, cancel)
    }
    longPressStates.set(el, state)
  },
  updated(el, binding) {
    const state = longPressStates.get(el)
    if (state) state.options = binding.value
  },
  unmounted(el) {
    longPressStates.get(el)?.dispose()
    longPressStates.delete(el)
  },
}
