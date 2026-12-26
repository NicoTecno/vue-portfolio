import { createPinia, setActivePinia, storeToRefs } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCartStore, useCatalogStore } from './stores'

// Cada test arranca con un Pinia nuevo: ningún estado se filtra entre tests.
beforeEach(() => {
  setActivePinia(createPinia())
})

describe('cart store (setup)', () => {
  it('acumula cantidades y calcula líneas, total y contador', () => {
    const cart = useCartStore()

    cart.add('kb')
    cart.add('kb')
    cart.add('ms')

    expect(cart.count).toBe(3)
    expect(cart.total).toBe(2 * 120 + 45)
    expect(cart.lines.map((line) => line.product.id)).toEqual(['kb', 'ms'])
  })

  it('remove baja la cantidad y elimina la línea al llegar a cero', () => {
    const cart = useCartStore()
    cart.add('kb')
    cart.add('kb')

    cart.remove('kb')
    expect(cart.quantities).toEqual({ kb: 1 })

    cart.remove('kb')
    expect(cart.quantities).toEqual({})
  })

  it('clear() reinicia el estado (los setup stores no tienen $reset)', () => {
    const cart = useCartStore()
    cart.add('kb')

    cart.clear()

    expect(cart.count).toBe(0)
  })

  it('reacciona a cambios de OTRO store (composición)', () => {
    const catalog = useCatalogStore()
    const cart = useCartStore()
    cart.add('kb')
    cart.add('kb')
    expect(cart.total).toBe(240)

    catalog.applyDiscount(50)

    expect(cart.total).toBe(120)
  })
})

describe('catalog store (options)', () => {
  it('$reset() restaura el estado inicial', () => {
    const catalog = useCatalogStore()
    const original = catalog.byId('kb')?.price

    catalog.applyDiscount(50)
    expect(catalog.byId('kb')?.price).toBe(60)

    catalog.$reset()
    expect(catalog.byId('kb')?.price).toBe(original)
  })
})

describe('observación y desestructuración', () => {
  it('$onAction informa el nombre y los argumentos de cada acción', () => {
    const cart = useCartStore()
    const seen: string[] = []
    cart.$onAction(({ name, args }) => seen.push(`${name}:${args.join(',')}`))

    cart.add('kb')
    cart.remove('kb')

    expect(seen).toEqual(['add:kb', 'remove:kb'])
  })

  it('$subscribe notifica las mutaciones del estado', () => {
    const cart = useCartStore()
    const listener = vi.fn()
    cart.$subscribe(listener, { flush: 'sync' })

    cart.add('kb')

    expect(listener).toHaveBeenCalled()
  })

  it('storeToRefs mantiene la reactividad; desestructurar el store, no', () => {
    const cart = useCartStore()
    const { total: copied } = cart // copia de un número: queda congelada
    const { total: connected } = storeToRefs(cart)

    cart.add('kb')

    expect(copied).toBe(0)
    expect(connected.value).toBe(120)
  })
})
