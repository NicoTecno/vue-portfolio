/** La API respondió con un status de error (4xx / 5xx). */
export class HttpError extends Error {
  readonly status: number
  readonly code: string | undefined
  readonly details: unknown

  constructor(status: number, message: string, options: { code?: string; details?: unknown } = {}) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.code = options.code
    this.details = options.details
  }
}

/** No hubo respuesta: sin conexión, DNS, CORS, servidor caído. */
export class NetworkError extends Error {
  constructor(message = 'No se pudo conectar con el servidor', options?: { cause?: unknown }) {
    super(message, options)
    this.name = 'NetworkError'
  }
}

export const isHttpError = (error: unknown): error is HttpError => error instanceof HttpError

/** Una request cancelada a propósito (AbortController) no es un error para el usuario. */
export function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError'
  )
}

/** Mensaje legible para mostrar en la UI, sin filtrar detalles internos. */
export function getErrorMessage(error: unknown, fallback = 'Ocurrió un error inesperado'): string {
  if (error instanceof HttpError || error instanceof NetworkError) return error.message
  return fallback
}
