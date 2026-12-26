import type { Permission } from '@/features/auth'

/*
 * Tipado de `route.meta`: contrato único de la app. Los campos declarados tienen tipo propio:
 * `permission` solo acepta un `Permission` válido y `to.meta.permission` es `Permission | undefined`,
 * no un `unknown`. Ojo: vue-router deja `meta` abierto a claves arbitrarias, así que un nombre de
 * clave mal escrito (`requireAuth`) NO es un error de compilación; lo que se chequea son los valores.
 * Las features declaran sus rutas con este mismo contrato; los guards (guards.ts) lo interpretan.
 */
declare module 'vue-router' {
  interface RouteMeta {
    /** Título de la pantalla: va a `document.title` y se anuncia a lectores de pantalla. */
    title?: string
    /** Hace falta una sesión iniciada (se hereda de la ruta padre a las hijas). */
    requiresAuth?: boolean
    /** Solo para quien NO inició sesión (la pantalla de login). */
    guestOnly?: boolean
    /** Permiso necesario para entrar; sin él se muestra «sin acceso». */
    permission?: Permission
  }
}

export {}
