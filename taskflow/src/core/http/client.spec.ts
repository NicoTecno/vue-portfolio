import { describe, expect, it, vi } from 'vitest'
import { createHttpClient } from './client'
import { HttpError, NetworkError, getErrorMessage, isAbortError } from './errors'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

function setup(handler: (url: string, init: RequestInit) => Response | Promise<Response>) {
  const fetchImpl = vi.fn((input: RequestInfo | URL, init?: RequestInit) =>
    Promise.resolve(handler(String(input), init ?? {})),
  )
  const onUnauthorized = vi.fn()
  const client = createHttpClient({
    baseUrl: 'https://api.test/v1/',
    fetchImpl: fetchImpl as unknown as typeof fetch,
    getToken: () => 'tok_123',
    onUnauthorized,
  })
  return { client, fetchImpl, onUnauthorized }
}

describe('createHttpClient', () => {
  it('arma la URL (sin barras duplicadas) y agrega la query ignorando undefined', async () => {
    const { client, fetchImpl } = setup(() => json([]))

    await client.get('/boards', { query: { q: 'vue', page: 2, empty: undefined, nada: null } })

    expect(fetchImpl.mock.calls[0]?.[0]).toBe('https://api.test/v1/boards?q=vue&page=2')
  })

  it('envía el token y serializa el body como JSON', async () => {
    const { client, fetchImpl } = setup((_url, init) => json({ received: init.body }))

    await client.post('tasks', { title: 'Hola' })

    const init = fetchImpl.mock.calls[0]?.[1]
    expect(init?.method).toBe('POST')
    expect(init?.body).toBe('{"title":"Hola"}')
    expect(init?.headers).toMatchObject({
      Authorization: 'Bearer tok_123',
      'Content-Type': 'application/json',
    })
  })

  it('no manda Content-Type cuando no hay body', async () => {
    const { client, fetchImpl } = setup(() => json({}))

    await client.get('/me')

    expect(fetchImpl.mock.calls[0]?.[1]?.headers).not.toHaveProperty('Content-Type')
  })

  it('devuelve undefined ante un 204 sin contenido', async () => {
    const { client } = setup(() => new Response(null, { status: 204 }))

    await expect(client.delete('/tasks/1')).resolves.toBeUndefined()
  })

  it('convierte las respuestas de error en HttpError con code y details', async () => {
    const { client } = setup(() =>
      json({ message: 'Título obligatorio', code: 'VALIDATION', details: { title: 'vacío' } }, 422),
    )

    const error = await client.post('/tasks', {}).catch((reason: unknown) => reason)

    expect(error).toBeInstanceOf(HttpError)
    expect(error).toMatchObject({
      status: 422,
      code: 'VALIDATION',
      message: 'Título obligatorio',
      details: { title: 'vacío' },
    })
  })

  it('tolera un error que no es JSON', async () => {
    const { client } = setup(
      () => new Response('boom', { status: 500, statusText: 'Server Error' }),
    )

    await expect(client.get('/x')).rejects.toMatchObject({ status: 500, message: 'Server Error' })
  })

  it('avisa a onUnauthorized solo ante un 401', async () => {
    const { client, onUnauthorized } = setup((url) =>
      url.endsWith('/secret')
        ? json({ message: 'No autorizado' }, 401)
        : json({ message: 'Prohibido' }, 403),
    )

    await client.get('/secret').catch(() => undefined)
    await client.get('/forbidden').catch(() => undefined)

    expect(onUnauthorized).toHaveBeenCalledTimes(1)
  })

  it('traduce un fallo de red a NetworkError', async () => {
    const client = createHttpClient({
      baseUrl: '/api',
      fetchImpl: (() =>
        Promise.reject(new TypeError('Failed to fetch'))) as unknown as typeof fetch,
    })

    await expect(client.get('/boards')).rejects.toBeInstanceOf(NetworkError)
  })

  it('deja pasar los AbortError tal cual (no son errores de red)', async () => {
    const abort = new DOMException('cancelada', 'AbortError')
    const client = createHttpClient({
      baseUrl: '/api',
      fetchImpl: (() => Promise.reject(abort)) as unknown as typeof fetch,
    })

    const error = await client.get('/boards').catch((reason: unknown) => reason)

    expect(error).toBe(abort)
    expect(isAbortError(error)).toBe(true)
  })
})

describe('getErrorMessage', () => {
  it('muestra el mensaje de errores conocidos y un fallback para el resto', () => {
    expect(getErrorMessage(new HttpError(500, 'Falló el servidor'))).toBe('Falló el servidor')
    expect(getErrorMessage(new NetworkError())).toMatch(/conectar/)
    expect(getErrorMessage(new TypeError('detalle interno'))).toBe('Ocurrió un error inesperado')
    expect(getErrorMessage('x', 'Fallback propio')).toBe('Fallback propio')
  })
})
