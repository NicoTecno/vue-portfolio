import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAuthStore } from '@/features/auth'
import { createTestBackend, type TestBackend } from '@/testing/backend'
import { useTeamStore } from './useTeamStore'

let backend: TestBackend

beforeEach(async () => {
  setActivePinia(createPinia())
  const auth = useAuthStore()
  backend = await createTestBackend({ tokenSource: () => auth.token })
  // Ada (admin) inicia sesión de verdad a través del store.
  await auth.login({ email: 'ada@taskflow.dev', password: 'demo1234' })
})

describe('useTeamStore', () => {
  it('carga las personas del equipo', async () => {
    const team = useTeamStore()

    await team.fetchMembers()

    expect(team.members.map((member) => member.name)).toEqual([
      'Ada Lovelace',
      'Grace Hopper',
      'Alan Turing',
    ])
    expect(team.find('u_grace')?.role).toBe('member')
    expect(team.find(null)).toBeUndefined()
  })

  it('ensureLoaded carga una sola vez: las siguientes llamadas reutilizan la lista', async () => {
    const team = useTeamStore()

    await team.ensureLoaded()
    const loaded = team.members
    await team.ensureLoaded()

    expect(team.members).toBe(loaded)
  })

  it('cambiar un rol es optimista y queda guardado en el servidor', async () => {
    const team = useTeamStore()
    await team.fetchMembers()

    const pending = team.changeRole('u_grace', 'viewer')

    expect(team.find('u_grace')?.role).toBe('viewer') // al instante
    expect(team.isUpdating('u_grace')).toBe(true)

    await pending

    expect(team.isUpdating('u_grace')).toBe(false)
    expect(backend.api.db.users.find((user) => user.id === 'u_grace')?.role).toBe('viewer')
  })

  it('si el servidor rechaza el cambio, el rol vuelve al anterior', async () => {
    const team = useTeamStore()
    await team.fetchMembers()
    backend.api.controls.update({ failWrites: true })

    await expect(team.changeRole('u_grace', 'admin')).rejects.toMatchObject({ status: 500 })

    expect(team.find('u_grace')?.role).toBe('member')
    expect(team.isUpdating('u_grace')).toBe(false)
  })

  it('nadie puede cambiarse el propio rol: el servidor responde 409 y se revierte', async () => {
    const team = useTeamStore()
    await team.fetchMembers()

    await expect(team.changeRole('u_ada', 'viewer')).rejects.toMatchObject({
      status: 409,
      code: 'SELF_ROLE_CHANGE',
    })

    expect(team.find('u_ada')?.role).toBe('admin')
  })
})
