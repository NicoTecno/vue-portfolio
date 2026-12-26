import { nextTick, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { withSetup } from '@/testing/withSetup'
import { useDebouncedValue } from './useDebouncedValue'

beforeEach(() => {
  // Solo los timers: el scheduler de Vue usa promesas y tiene que seguir funcionando normal.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('useDebouncedValue', () => {
  it('empieza con el valor actual de la fuente', () => {
    const { result, app } = withSetup(() => useDebouncedValue(ref('a'), 300))

    expect(result.value).toBe('a')
    app.unmount()
  })

  it('publica el último valor solo después de `delay` ms sin cambios', async () => {
    const source = ref('a')
    const { result: debounced, app } = withSetup(() => useDebouncedValue(source, 300))

    source.value = 'ab'
    await nextTick()
    vi.advanceTimersByTime(299)
    expect(debounced.value).toBe('a')

    source.value = 'abc' // otro cambio antes de que venza: el reloj arranca de nuevo
    await nextTick()
    vi.advanceTimersByTime(299)
    expect(debounced.value).toBe('a')

    vi.advanceTimersByTime(1)
    expect(debounced.value).toBe('abc')
    app.unmount()
  })

  it('acepta un getter como fuente', async () => {
    const source = ref(1)
    const { result: debounced, app } = withSetup(() =>
      useDebouncedValue(() => source.value * 2, 100),
    )

    source.value = 5
    await nextTick()
    vi.advanceTimersByTime(100)

    expect(debounced.value).toBe(10)
    app.unmount()
  })

  it('al destruirse el componente cancela el timer pendiente', async () => {
    const source = ref('a')
    const { result: debounced, app } = withSetup(() => useDebouncedValue(source, 300))

    source.value = 'b'
    await nextTick()
    app.unmount()
    vi.advanceTimersByTime(1000)

    expect(debounced.value).toBe('a')
  })
})
