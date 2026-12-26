import { ref, type Ref } from 'vue'

/** Booleano con `toggle(force?)`. Devuelve una tupla para poder renombrar al desestructurar. */
export function useToggle(initial = false): [Ref<boolean>, (force?: boolean) => void] {
  const state = ref(initial)

  function toggle(force?: boolean) {
    state.value = typeof force === 'boolean' ? force : !state.value
  }

  return [state, toggle]
}
