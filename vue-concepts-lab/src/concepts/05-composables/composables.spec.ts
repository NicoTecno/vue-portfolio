import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import { deferred, withSetup } from '@/testing/withSetup'
import { useAsyncData } from './useAsyncData'
import { useDebouncedValue } from './useDebouncedValue'
import { useEventListener } from './useEventListener'
import { useLocalStorage } from './useLocalStorage'
import { useToggle } from './useToggle'

describe('useToggle', () => {
  it('alterna y acepta un valor forzado', () => {
    const [state, toggle] = useToggle()

    toggle()
    expect(state.value).toBe(true)

    toggle(false)
    expect(state.value).toBe(false)
  })
})

describe('useDebouncedValue', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('publica el valor recién después del delay', async () => {
    const source = ref('a')
    const { result: debounced, app } = withSetup(() => useDebouncedValue(source, 300))

    source.value = 'ab'
    await nextTick()
    expect(debounced.value).toBe('a')

    await vi.advanceTimersByTimeAsync(300)
    expect(debounced.value).toBe('ab')

    app.unmount()
  })

  it('reinicia la espera con cada cambio: gana el último valor', async () => {
    const source = ref('')
    const { result: debounced, app } = withSetup(() => useDebouncedValue(source, 300))

    source.value = 'a'
    await nextTick()
    await vi.advanceTimersByTimeAsync(200)
    source.value = 'ab'
    await nextTick()
    await vi.advanceTimersByTimeAsync(200)
    expect(debounced.value).toBe('')

    await vi.advanceTimersByTimeAsync(100)
    expect(debounced.value).toBe('ab')

    app.unmount()
  })

  it('cancela el timer pendiente al destruir el scope', async () => {
    const source = ref('a')
    const { app } = withSetup(() => useDebouncedValue(source, 300))

    source.value = 'b'
    await nextTick()
    expect(vi.getTimerCount()).toBe(1)

    app.unmount()

    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('useEventListener', () => {
  it('registra el listener y lo remueve al destruir el scope', () => {
    const target = document.createElement('div')
    const handler = vi.fn()
    const { app } = withSetup(() => useEventListener(target, 'click', handler))

    target.dispatchEvent(new Event('click'))
    expect(handler).toHaveBeenCalledTimes(1)

    app.unmount()
    target.dispatchEvent(new Event('click'))
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('espera a que un ref de elemento tenga valor', async () => {
    const element = ref<HTMLElement | null>(null)
    const handler = vi.fn()
    const { app } = withSetup(() => useEventListener(element, 'click', handler))

    const target = document.createElement('button')
    element.value = target
    await nextTick()
    target.dispatchEvent(new Event('click'))

    expect(handler).toHaveBeenCalledTimes(1)
    app.unmount()
  })
})

describe('useAsyncData', () => {
  it('pasa de pending a success y expone los datos', async () => {
    const request = deferred<string>()
    const { result, app } = withSetup(() => useAsyncData(() => request.promise, 'x'))
    expect(result.status.value).toBe('pending')

    request.resolve('ok')
    await flushPromises()

    expect(result.data.value).toBe('ok')
    expect(result.status.value).toBe('success')
    app.unmount()
  })

  it('captura el error y pasa a error', async () => {
    const request = deferred<string>()
    const { result, app } = withSetup(() => useAsyncData(() => request.promise, 'x'))

    request.reject(new Error('fallo de red'))
    await flushPromises()

    expect(result.status.value).toBe('error')
    expect(result.error.value?.message).toBe('fallo de red')
    app.unmount()
  })

  it('descarta respuestas obsoletas cuando el argumento cambia', async () => {
    const first = deferred<string>()
    const second = deferred<string>()
    const queue = [first, second]
    const fetcher = vi.fn(() => queue.shift()!.promise)
    const term = ref('a')
    const { result, app } = withSetup(() => useAsyncData(fetcher, term))

    term.value = 'b'
    await nextTick()
    expect(fetcher).toHaveBeenCalledTimes(2)

    second.resolve('B')
    await flushPromises()
    first.resolve('A') // llega tarde: no debe pisar a "B"
    await flushPromises()

    expect(result.data.value).toBe('B')
    app.unmount()
  })

  it('con immediate: false no carga hasta llamar a refresh()', async () => {
    const fetcher = vi.fn(() => Promise.resolve('listo'))
    const { result, app } = withSetup(() => useAsyncData(fetcher, 'x', { immediate: false }))

    expect(fetcher).not.toHaveBeenCalled()
    expect(result.status.value).toBe('idle')

    await result.refresh()

    expect(result.data.value).toBe('listo')
    app.unmount()
  })
})

describe('useLocalStorage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('lee el valor guardado y persiste los cambios profundos', async () => {
    localStorage.setItem('k', JSON.stringify({ count: 1 }))
    const { result: state, app } = withSetup(() => useLocalStorage('k', { count: 0 }))
    expect(state.value).toEqual({ count: 1 })

    state.value.count = 2
    await nextTick()

    expect(JSON.parse(localStorage.getItem('k') ?? 'null')).toEqual({ count: 2 })
    app.unmount()
  })

  it('usa el valor por defecto si el JSON guardado está corrupto', () => {
    localStorage.setItem('k', '{no-es-json')
    const { result: state, app } = withSetup(() => useLocalStorage('k', 'por-defecto'))

    expect(state.value).toBe('por-defecto')
    app.unmount()
  })

  it('se sincroniza con otras pestañas mediante el evento storage', () => {
    const { result: state, app } = withSetup(() => useLocalStorage('k', 'a'))

    localStorage.setItem('k', JSON.stringify('b'))
    window.dispatchEvent(new StorageEvent('storage', { key: 'k', storageArea: localStorage }))

    expect(state.value).toBe('b')
    app.unmount()
  })
})
