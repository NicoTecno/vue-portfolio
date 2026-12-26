import type { HttpClient } from './client'

export { createHttpClient } from './client'
export type { HttpClient, HttpClientOptions, RequestOptions } from './client'
export { getErrorMessage, HttpError, isAbortError, isHttpError, NetworkError } from './errors'

/*
 * Cliente HTTP compartido. Las APIs de cada feature lo piden con `getHttpClient()`.
 * Se configura una única vez al arrancar (app/createApp.ts) y los tests lo reemplazan
 * con `setHttpClient()`. Trade-off documentado en docs/decisions.md (ADR-004).
 */
let current: HttpClient | undefined

export function setHttpClient(client: HttpClient | undefined): void {
  current = client
}

export function getHttpClient(): HttpClient {
  if (!current) {
    throw new Error('HttpClient no configurado: llamá a setHttpClient() al iniciar la app.')
  }
  return current
}
