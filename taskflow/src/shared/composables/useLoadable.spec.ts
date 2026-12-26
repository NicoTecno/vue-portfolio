import { describe, expect, it } from 'vitest'
import { HttpError } from '@/core/http'
import { deferred } from '@/testing/withSetup'
import { useLoadable } from './useLoadable'

describe('useLoadable', () => {
  it('pasa por loading → success y devuelve el resultado', async () => {
    const loadable = useLoadable()
    const pending = deferred<string>()

    const run = loadable.run(() => pending.promise)
    expect(loadable.status.value).toBe('loading')
    expect(loadable.isLoading.value).toBe(true)

    pending.resolve('listo')

    await expect(run).resolves.toBe('listo')
    expect(loadable.status.value).toBe('success')
    expect(loadable.error.value).toBeNull()
  })

  it('un error deja status "error", el mensaje legible y el error original', async () => {
    const loadable = useLoadable()
    const failure = new HttpError(500, 'El servidor explotó')

    const result = await loadable.run(() => Promise.reject(failure))

    expect(result).toBeUndefined()
    expect(loadable.status.value).toBe('error')
    expect(loadable.error.value).toBe('El servidor explotó')
    expect(loadable.failure.value).toBe(failure)
  })

  it('una carga nueva cancela la anterior y la respuesta vieja se descarta', async () => {
    const loadable = useLoadable()
    const slow = deferred<string>()
    let firstSignal!: AbortSignal

    const first = loadable.run((signal) => {
      firstSignal = signal
      return slow.promise
    })
    const second = loadable.run(() => Promise.resolve('nueva'))

    expect(firstSignal.aborted).toBe(true)
    await expect(second).resolves.toBe('nueva')

    slow.resolve('vieja') // llega tarde
    await expect(first).resolves.toBeUndefined()
    expect(loadable.status.value).toBe('success')
  })

  it('cancelar vuelve a "idle" y no cuenta como error', async () => {
    const loadable = useLoadable()
    const pending = deferred<string>()

    const run = loadable.run(() => pending.promise)
    loadable.cancel()
    pending.resolve('ignorada')

    await expect(run).resolves.toBeUndefined()
    expect(loadable.status.value).toBe('idle')
    expect(loadable.error.value).toBeNull()
  })

  it('un AbortError que no vino de nosotros tampoco es un error para el usuario', async () => {
    const loadable = useLoadable()

    await loadable.run(() => Promise.reject(new DOMException('cancelada', 'AbortError')))

    expect(loadable.status.value).toBe('idle')
    expect(loadable.error.value).toBeNull()
  })

  it('reset limpia el error anterior', async () => {
    const loadable = useLoadable()
    await loadable.run(() => Promise.reject(new HttpError(404, 'No existe')))
    expect(loadable.error.value).toBe('No existe')

    loadable.reset()

    expect(loadable.status.value).toBe('idle')
    expect(loadable.error.value).toBeNull()
  })
})
