import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { createTestBackend, type TestBackend } from '@/testing/backend'
import { buildUser } from '@/testing/factories'
import { useAuthStore } from './useAuthStore'

let backend: TestBackend

beforeEach(async () => {
  setActivePinia(createPinia())
  const auth = useAuthStore()
  backend = await createTestBackend({ signedInAs: null, tokenSource: () => auth.token })
})

describe('useAuthStore', () => {
  it('login guarda la sesión y expone el rol y los permisos', async () => {
    const auth = useAuthStore()

    await auth.login({ email: 'grace@taskflow.dev', password: 'demo1234' })

    expect(auth.isAuthenticated).toBe(true)
    expect(auth.user?.name).toBe('Grace Hopper')
    expect(auth.role).toBe('member')
    expect(auth.hasPermission('task:write')).toBe(true)
    expect(auth.hasPermission('team:manage')).toBe(false)
  })

  it('credenciales incorrectas fallan con 401 y no dejan sesión', async () => {
    const auth = useAuthStore()

    await expect(
      auth.login({ email: 'grace@taskflow.dev', password: 'mala' }),
    ).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_CREDENTIALS',
    })

    expect(auth.isAuthenticated).toBe(false)
    expect(auth.token).toBeNull()
  })

  it('logout cierra la sesión también en el servidor', async () => {
    const auth = useAuthStore()
    await auth.login({ email: 'ada@taskflow.dev', password: 'demo1234' })
    const token = auth.token ?? ''

    await auth.logout()

    expect(auth.isAuthenticated).toBe(false)
    expect(backend.api.db.sessions[token]).toBeUndefined()
  })

  it('logout cierra la sesión local aunque el servidor no responda', async () => {
    const auth = useAuthStore()
    await auth.login({ email: 'ada@taskflow.dev', password: 'demo1234' })
    backend.api.controls.update({ offline: true })

    await auth.logout()

    expect(auth.isAuthenticated).toBe(false)
  })
})

describe('useAuthStore · ensureSession (token guardado de una visita anterior)', () => {
  it('con un token válido conserva la sesión y refresca los datos del usuario', async () => {
    const auth = useAuthStore()
    const session = await backend.loginAs('ada@taskflow.dev')
    auth.$patch({ token: session.token, user: { ...session.user, name: 'Nombre viejo' } })

    await auth.ensureSession()

    expect(auth.isAuthenticated).toBe(true)
    expect(auth.user?.name).toBe('Ada Lovelace')
  })

  it('con un token que el servidor ya no reconoce (401), cierra la sesión', async () => {
    const auth = useAuthStore()
    auth.$patch({ token: 'tok_vencido', user: buildUser({ role: 'admin' }) })

    await auth.ensureSession()

    expect(auth.isAuthenticated).toBe(false)
    expect(auth.token).toBeNull()
  })

  it('si no hay conexión NO expulsa al usuario: conserva la sesión guardada', async () => {
    const auth = useAuthStore()
    const session = await backend.loginAs('ada@taskflow.dev')
    auth.$patch({ token: session.token, user: session.user })
    backend.api.controls.update({ offline: true })

    await auth.ensureSession()

    expect(auth.isAuthenticated).toBe(true)
  })

  it('sin token no hace ninguna request', async () => {
    const auth = useAuthStore()
    backend.api.controls.update({ offline: true }) // si pidiera algo, fallaría y lo notaríamos

    await expect(auth.ensureSession()).resolves.toBeUndefined()
    expect(auth.isAuthenticated).toBe(false)
  })
})
