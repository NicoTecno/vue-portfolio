import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export interface Product {
  id: string
  name: string
  price: number
}

/** Store estilo OPTIONS: state / getters / actions. Compacto y trae `$reset()` gratis. */
export const useCatalogStore = defineStore('lab-catalog', {
  state: () => ({
    products: [
      { id: 'kb', name: 'Teclado mecánico', price: 120 },
      { id: 'ms', name: 'Mouse inalámbrico', price: 45 },
      { id: 'mn', name: 'Monitor 27"', price: 310 },
    ] as Product[],
  }),
  getters: {
    // Un getter que devuelve una función NO se cachea por argumento: es solo un lookup cómodo.
    byId: (state) => (id: string) => state.products.find((product) => product.id === id),
  },
  actions: {
    applyDiscount(percent: number) {
      this.products = this.products.map((product) => ({
        ...product,
        price: Math.round(product.price * (1 - percent / 100)),
      }))
    },
  },
})

/** Store estilo SETUP: igual que un componente (ref = state, computed = getters, function = actions). */
export const useCartStore = defineStore('lab-cart', () => {
  // Componer stores: se llama a otro store dentro del setup.
  const catalog = useCatalogStore()

  const quantities = ref<Record<string, number>>({})

  const lines = computed(() =>
    Object.entries(quantities.value).flatMap(([id, quantity]) => {
      const product = catalog.byId(id)
      return product ? [{ product, quantity, subtotal: product.price * quantity }] : []
    }),
  )
  const total = computed(() => lines.value.reduce((sum, line) => sum + line.subtotal, 0))
  const count = computed(() => lines.value.reduce((sum, line) => sum + line.quantity, 0))

  function add(id: string) {
    quantities.value[id] = (quantities.value[id] ?? 0) + 1
  }

  function remove(id: string) {
    const current = quantities.value[id] ?? 0
    if (current <= 1) delete quantities.value[id]
    else quantities.value[id] = current - 1
  }

  // Los setup stores no tienen $reset(): se escribe a mano.
  function clear() {
    quantities.value = {}
  }

  return { quantities, lines, total, count, add, remove, clear }
})
