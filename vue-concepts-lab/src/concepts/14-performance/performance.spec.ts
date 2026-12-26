import { describe, expect, it } from 'vitest'
import { isRef, nextTick, ref, shallowRef, triggerRef, watch } from 'vue'
import { useVirtualList } from './useVirtualList'
import { computeWindow } from './virtualWindow'

describe('computeWindow (lógica pura)', () => {
  const base = { total: 1000, itemHeight: 10, containerHeight: 100, overscan: 2 }

  it('al inicio renderiza las visibles más el overscan inferior', () => {
    const result = computeWindow({ ...base, scrollTop: 0 })

    expect(result).toEqual({ start: 0, end: 12, offsetTop: 0, totalHeight: 10_000 })
  })

  it('en el medio agrega overscan arriba y abajo y desplaza el bloque', () => {
    const result = computeWindow({ ...base, scrollTop: 500 })

    expect(result.start).toBe(48)
    expect(result.end).toBe(62)
    expect(result.offsetTop).toBe(480)
  })

  it('al final no se pasa del total', () => {
    const result = computeWindow({ ...base, scrollTop: 999_999 })

    expect(result.end).toBe(1000)
    expect(result.start).toBeLessThan(result.end)
  })

  it('tolera una lista vacía o más corta que el contenedor', () => {
    expect(computeWindow({ ...base, total: 0, scrollTop: 0 })).toEqual({
      start: 0,
      end: 0,
      offsetTop: 0,
      totalHeight: 0,
    })
    expect(computeWindow({ ...base, total: 3, scrollTop: 50 }).end).toBe(3)
  })

  it('la cantidad de filas renderizadas es acotada sin importar el total', () => {
    const small = computeWindow({ ...base, total: 100, scrollTop: 200 })
    const huge = computeWindow({ ...base, total: 10_000_000, scrollTop: 200 })

    expect(huge.end - huge.start).toBe(small.end - small.start)
  })
})

describe('useVirtualList', () => {
  const items = Array.from({ length: 500 }, (_, index) => ({ id: index }))

  it('expone solo el tramo visible con su índice real', () => {
    const { visible, range } = useVirtualList(items, {
      itemHeight: 10,
      containerHeight: 50,
      overscan: 1,
    })

    expect(visible.value.length).toBe(range.value.end - range.value.start)
    expect(visible.value[0]).toEqual({ item: { id: 0 }, index: 0 })
  })

  it('al scrollear, la ventana avanza', () => {
    const { visible, onScroll } = useVirtualList(items, {
      itemHeight: 10,
      containerHeight: 50,
      overscan: 0,
    })

    onScroll({ target: { scrollTop: 100 } } as unknown as Event)

    expect(visible.value[0]?.index).toBe(10)
  })

  it('acepta un ref como fuente y reacciona a cambios de longitud', () => {
    const source = ref([{ id: 1 }])
    const { range } = useVirtualList(source, { itemHeight: 10, containerHeight: 50 })
    expect(range.value.totalHeight).toBe(10)

    source.value = [{ id: 1 }, { id: 2 }, { id: 3 }]

    expect(range.value.totalHeight).toBe(30)
  })
})

describe('shallowRef', () => {
  it('no dispara por mutaciones internas; sí al reemplazar el valor o con triggerRef', async () => {
    const list = shallowRef<number[]>([])
    let runs = 0
    watch(list, () => runs++)

    list.value.push(1) // mutación interna: nadie se entera
    await nextTick()
    expect(runs).toBe(0)

    triggerRef(list) // aviso manual
    await nextTick()
    expect(runs).toBe(1)

    list.value = [...list.value, 2] // reemplazo: reactivo
    await nextTick()
    expect(runs).toBe(2)
  })

  it('un ref profundo SÍ rastrea las mutaciones internas', async () => {
    const list = ref<number[]>([])
    let runs = 0
    watch(list, () => runs++, { deep: true })

    list.value.push(1)
    await nextTick()

    expect(isRef(list)).toBe(true)
    expect(runs).toBe(1)
  })
})
