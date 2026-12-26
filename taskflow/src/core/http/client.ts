import { HttpError, isAbortError, NetworkError } from './errors'

export interface HttpClientOptions {
  baseUrl: string
  /** Inyectable: en producción es `fetch`; en la demo y en los tests, el servidor simulado. */
  fetchImpl?: typeof fetch
  getToken?: () => string | null | undefined
  /** Se invoca ante cualquier 401 (sesión vencida o inválida). */
  onUnauthorized?: (error: HttpError) => void
}

type QueryValue = string | number | boolean | null | undefined

export interface RequestOptions {
  signal?: AbortSignal
  query?: Record<string, QueryValue>
}

export interface HttpClient {
  get<T>(path: string, options?: RequestOptions): Promise<T>
  post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T>
  patch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T>
  delete<T = void>(path: string, options?: RequestOptions): Promise<T>
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE'

export function createHttpClient(options: HttpClientOptions): HttpClient {
  const { baseUrl, getToken, onUnauthorized } = options
  const doFetch: typeof fetch =
    options.fetchImpl ?? ((input, init) => globalThis.fetch(input, init))

  function buildUrl(path: string, query?: Record<string, QueryValue>): string {
    const base = baseUrl.replace(/\/+$/, '')
    const normalizedPath = path.startsWith('/') ? path : `/${path}`
    const search = new URLSearchParams()
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined && value !== null) search.set(key, String(value))
    }
    const queryString = search.toString()
    return `${base}${normalizedPath}${queryString ? `?${queryString}` : ''}`
  }

  async function toHttpError(response: Response): Promise<HttpError> {
    let payload: { message?: string; code?: string; details?: unknown } = {}
    try {
      payload = (await response.json()) as typeof payload
    } catch {
      // El cuerpo no era JSON: se usa el texto de estado.
    }
    return new HttpError(
      response.status,
      payload.message ?? (response.statusText || 'Error de red'),
      {
        code: payload.code,
        details: payload.details,
      },
    )
  }

  async function request<T>(
    method: Method,
    path: string,
    body: unknown,
    requestOptions?: RequestOptions,
  ): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    const token = getToken?.()
    if (token) headers.Authorization = `Bearer ${token}`

    let response: Response
    try {
      response = await doFetch(buildUrl(path, requestOptions?.query), {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: requestOptions?.signal,
      })
    } catch (cause) {
      if (isAbortError(cause)) throw cause
      throw new NetworkError(undefined, { cause })
    }

    if (!response.ok) {
      const error = await toHttpError(response)
      if (response.status === 401) onUnauthorized?.(error)
      throw error
    }

    if (response.status === 204) return undefined as T
    return (await response.json()) as T
  }

  return {
    get: (path, opts) => request('GET', path, undefined, opts),
    post: (path, body, opts) => request('POST', path, body, opts),
    patch: (path, body, opts) => request('PATCH', path, body, opts),
    delete: (path, opts) => request('DELETE', path, undefined, opts),
  }
}
