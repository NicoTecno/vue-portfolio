import { describe, expect, it, vi } from 'vitest'
import { createToast, useToast } from '@/shared/toast'
import { withSetup } from '@/testing/withSetup'
import { toastPlugin } from './toast'

describe('toastPlugin', () => {
  it('deja la instancia disponible para useToast() en cualquier componente', () => {
    const toast = createToast()

    const { result, app } = withSetup(
      () => useToast(),
      (app) => {
        app.use(toastPlugin, toast)
      },
    )

    expect(result).toBe(toast)
    app.unmount()
  })

  it('sin el plugin, useToast() falla con un mensaje que dice qué falta', () => {
    // Vue también avisa de que el componente quedó sin render: es ruido, no lo que se prueba.
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const onError = vi.fn()

    const { app } = withSetup(
      () => useToast(),
      (app) => {
        app.config.errorHandler = onError
      },
    )

    expect(onError).toHaveBeenCalledTimes(1)
    expect(String(onError.mock.calls[0]?.[0])).toContain('useToast() necesita un proveedor')
    app.unmount()
  })
})
