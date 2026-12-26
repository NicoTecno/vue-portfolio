import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createToast } from './createToast'

describe('createToast', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('agrega toasts con su tipo y los cierra solos pasado el tiempo', () => {
    const toast = createToast({ duration: 1000 })

    toast.success('Guardado')
    expect(toast.toasts).toEqual([
      expect.objectContaining({ kind: 'success', message: 'Guardado' }),
    ])

    vi.advanceTimersByTime(1000)

    expect(toast.toasts).toHaveLength(0)
  })

  it('los errores duran más que el resto por defecto', () => {
    const toast = createToast({ duration: 1000, errorDuration: 5000 })

    toast.error('Falló')
    vi.advanceTimersByTime(1000)
    expect(toast.toasts).toHaveLength(1)

    vi.advanceTimersByTime(4000)
    expect(toast.toasts).toHaveLength(0)
  })

  it('duration 0 lo deja hasta que el usuario lo cierre, y dismiss limpia el timer', () => {
    const toast = createToast()

    const sticky = toast.info('Quedate', { duration: 0 })
    vi.advanceTimersByTime(60_000)
    expect(toast.toasts).toHaveLength(1)

    const timed = toast.info('Temporal')
    expect(vi.getTimerCount()).toBe(1)
    toast.dismiss(timed)
    expect(vi.getTimerCount()).toBe(0)

    toast.dismiss(sticky)
    expect(toast.toasts).toHaveLength(0)
  })

  it('respeta el máximo visible descartando los más viejos (y sus timers)', () => {
    const toast = createToast({ maxVisible: 2 })

    toast.info('uno')
    toast.info('dos')
    toast.info('tres')

    expect(toast.toasts.map((item) => item.message)).toEqual(['dos', 'tres'])
    expect(vi.getTimerCount()).toBe(2)
  })

  it('clear elimina todo, incluidos los timers pendientes', () => {
    const toast = createToast()
    toast.info('a')
    toast.error('b')

    toast.clear()

    expect(toast.toasts).toHaveLength(0)
    expect(vi.getTimerCount()).toBe(0)
  })
})
