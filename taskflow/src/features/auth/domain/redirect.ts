/**
 * Acepta únicamente rutas internas de la app (`/boards/1?q=x`).
 * Evita el «open redirect»: `?redirect=//sitio-malo.com`, `https://…` o `javascript:…`
 * no deben poder llevar al usuario fuera de TaskFlow después de iniciar sesión.
 */
export function safeRedirectPath(value: unknown, fallback = '/boards'): string {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string') return fallback

  const isInternalPath = /^\/(?![/\\])/.test(raw)
  const hasControlCharacters = /\p{Cc}/u.test(raw)

  return isInternalPath && !hasControlCharacters ? raw : fallback
}
