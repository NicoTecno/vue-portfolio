import { computed, reactive, toRefs } from 'vue'

export interface CartItem {
  id: number
  name: string
  price: number
  qty: number
}

/**
 * Carrito reactivo. Existe para ilustrar tres cosas:
 * 1. `reactive` + `toRefs`: estado agrupado que igual se puede desestructurar.
 * 2. `computed` encadenados (`subtotal` → `total`).
 * 3. El cacheo de `computed`, observable mediante `getSubtotalRuns()`.
 */
export function useCart(initialItems: CartItem[] = []) {
  const state = reactive({
    items: initialItems.map((item) => ({ ...item })),
    discount: 0,
  })

  // Contador de ejecuciones del getter, solo para poder mostrar el cacheo.
  // Un computed de producción NO debería tener efectos secundarios como este.
  let subtotalRuns = 0

  const subtotal = computed(() => {
    subtotalRuns++
    return state.items.reduce((sum, item) => sum + item.price * item.qty, 0)
  })

  const total = computed(() => Math.round(subtotal.value * (1 - state.discount) * 100) / 100)
  const itemCount = computed(() => state.items.reduce((sum, item) => sum + item.qty, 0))

  function setQty(id: number, qty: number) {
    const item = state.items.find((candidate) => candidate.id === id)
    if (item) item.qty = Math.max(0, Math.floor(qty))
  }

  function addItem(name: string, price: number) {
    const id = state.items.reduce((max, item) => Math.max(max, item.id), 0) + 1
    state.items.push({ id, name, price, qty: 1 })
  }

  return {
    // `toRefs` convierte cada propiedad de `state` en un ref: se puede desestructurar sin perder reactividad.
    ...toRefs(state),
    subtotal,
    total,
    itemCount,
    setQty,
    addItem,
    getSubtotalRuns: () => subtotalRuns,
  }
}
