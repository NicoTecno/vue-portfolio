import { describe, expect, it } from 'vitest'
import { nextTick, onWatcherCleanup, reactive, ref, toRefs, watch, watchEffect } from 'vue'
import { useCart } from './cart'

const seed = [
  { id: 1, name: 'Teclado', price: 100, qty: 1 },
  { id: 2, name: 'Mouse', price: 50, qty: 2 },
]

describe('computed (useCart)', () => {
  it('cachea: lecturas repetidas no re-ejecutan el getter', () => {
    const cart = useCart(seed)

    expect(cart.subtotal.value).toBe(200)
    expect(cart.subtotal.value).toBe(200)
    expect(cart.subtotal.value).toBe(200)
    expect(cart.getSubtotalRuns()).toBe(1)
  })

  it('se invalida solo cuando cambia una dependencia', () => {
    const cart = useCart(seed)
    void cart.subtotal.value

    cart.setQty(2, 4)

    expect(cart.subtotal.value).toBe(300)
    expect(cart.getSubtotalRuns()).toBe(2)
  })

  it('encadena computed: el total aplica el descuento sobre el subtotal', () => {
    const cart = useCart(seed)

    cart.discount.value = 0.1

    expect(cart.total.value).toBe(180)
  })

  it('no muta los items de entrada', () => {
    const cart = useCart(seed)

    cart.setQty(1, 9)

    expect(seed[0]?.qty).toBe(1)
  })
})

describe('desestructuración', () => {
  it('desestructurar un reactive copia el valor y pierde la conexión', () => {
    const state = reactive({ count: 1 })
    const { count } = state

    state.count = 5

    expect(count).toBe(1)
  })

  it('toRefs mantiene la conexión en ambos sentidos', () => {
    const state = reactive({ count: 1 })
    const { count } = toRefs(state)

    state.count = 5
    expect(count.value).toBe(5)

    count.value = 7
    expect(state.count).toBe(7)
  })
})

describe('watchers', () => {
  it('watch agrupa cambios síncronos y corre una sola vez', async () => {
    const count = ref(0)
    const seen: number[] = []
    watch(count, (value) => seen.push(value))

    count.value++
    count.value++
    count.value++
    await nextTick()

    expect(seen).toEqual([3])
  })

  it('watchEffect corre de inmediato y rastrea dependencias solo', async () => {
    const a = ref(1)
    const b = ref(2)
    const seen: number[] = []
    watchEffect(() => {
      seen.push(a.value + b.value)
    })

    expect(seen).toEqual([3])

    a.value = 10
    await nextTick()

    expect(seen).toEqual([3, 12])
  })

  it('onWatcherCleanup ejecuta la limpieza anterior antes de la siguiente corrida', async () => {
    const query = ref('a')
    const cleaned: string[] = []
    watch(query, (value) => {
      onWatcherCleanup(() => cleaned.push(value))
    })

    query.value = 'b'
    await nextTick()
    query.value = 'c'
    await nextTick()

    expect(cleaned).toEqual(['b'])
  })
})
