import { afterEach, describe, expect, it, vi } from 'vitest'
import { config } from '@/core/config'
import { HttpError, NetworkError, isAbortError } from '@/core/http'
import { createMemoryStorage } from '@/core/storage'
import type { Session, User } from '@/features/auth/domain/types'
import type { BoardDetail, BoardSummary, Task } from '@/features/boards/domain/types'
import { createTestBackend } from '@/testing/backend'
import { createMockApi } from './server'

/*
 * Tests de CONTRATO: fijan lo que el cliente puede esperar de la API (rutas, status, códigos de error,
 * permisos). Si mañana se reemplaza el simulador por un backend real, estos mismos escenarios
 * son la lista de comportamientos que ese backend tiene que respetar.
 */

/** Espera que la promesa falle y devuelve el HttpError para poder inspeccionarlo. */
async function failure(promise: Promise<unknown>): Promise<HttpError> {
  const error = await promise.then(
    () => null,
    (reason: unknown) => reason,
  )
  if (!(error instanceof HttpError))
    throw new Error(`Se esperaba un HttpError y llegó: ${String(error)}`)
  return error
}

afterEach(() => {
  vi.useRealTimers()
})

describe('autenticación', () => {
  it('login devuelve token y usuario, normaliza el email y nunca expone la contraseña', async () => {
    const { http } = await createTestBackend({ signedInAs: null })

    const session = await http.post<Session>('/auth/login', {
      email: 'ADA@taskflow.dev',
      password: 'demo1234',
    })

    expect(session.token).toMatch(/^tok_/)
    expect(session.user).toEqual({
      id: 'u_ada',
      name: 'Ada Lovelace',
      email: 'ada@taskflow.dev',
      role: 'admin',
    })
    expect(JSON.stringify(session)).not.toContain('demo1234')
  })

  it('rechaza credenciales incorrectas con 401 INVALID_CREDENTIALS', async () => {
    const { http } = await createTestBackend({ signedInAs: null })

    const error = await failure(
      http.post('/auth/login', { email: 'ada@taskflow.dev', password: 'mala' }),
    )

    expect(error).toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' })
  })

  it('valida los campos obligatorios con 422 y detalle por campo', async () => {
    const { http } = await createTestBackend({ signedInAs: null })

    const error = await failure(http.post('/auth/login', {}))

    expect(error).toMatchObject({ status: 422, code: 'VALIDATION' })
    expect(error.details).toEqual({ email: expect.any(String), password: expect.any(String) })
  })

  it('las rutas privadas exigen token y /auth/me devuelve a quien lo envía', async () => {
    const anonymous = await createTestBackend({ signedInAs: null })
    expect(await failure(anonymous.http.get('/auth/me'))).toMatchObject({
      status: 401,
      code: 'UNAUTHENTICATED',
    })

    const grace = await createTestBackend({ signedInAs: 'grace@taskflow.dev' })
    await expect(grace.http.get<User>('/auth/me')).resolves.toMatchObject({
      id: 'u_grace',
      role: 'member',
    })
  })

  it('logout invalida el token', async () => {
    const { http } = await createTestBackend()
    await expect(http.get('/auth/me')).resolves.toBeDefined()

    await http.post('/auth/logout')

    expect(await failure(http.get('/auth/me'))).toMatchObject({ status: 401 })
  })
})

describe('permisos por rol', () => {
  it('un visor puede leer pero no crear tableros ni tarjetas', async () => {
    const { http } = await createTestBackend({ signedInAs: 'alan@taskflow.dev' })

    await expect(http.get<BoardSummary[]>('/boards')).resolves.toHaveLength(2)
    expect(await failure(http.post('/boards', { name: 'Nuevo tablero' }))).toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
    })
    expect(
      await failure(http.post('/boards/b_launch/tasks', { columnId: 'c_launch_todo', title: 'X' })),
    ).toMatchObject({ status: 403 })
  })

  it('un miembro crea tableros pero no puede borrarlos', async () => {
    const { http } = await createTestBackend({ signedInAs: 'grace@taskflow.dev' })

    const board = await http.post<BoardSummary>('/boards', { name: 'Marketing' })
    expect(board.taskCount).toBe(0)

    expect(await failure(http.delete(`/boards/${board.id}`))).toMatchObject({ status: 403 })
  })

  it('solo el admin cambia roles, y no el propio', async () => {
    const admin = await createTestBackend()
    const updated = await admin.http.patch<User>('/users/u_grace', { role: 'viewer' })
    expect(updated.role).toBe('viewer')

    expect(await failure(admin.http.patch('/users/u_ada', { role: 'member' }))).toMatchObject({
      status: 409,
      code: 'SELF_ROLE_CHANGE',
    })
    expect(await failure(admin.http.patch('/users/u_grace', { role: 'dios' }))).toMatchObject({
      status: 422,
    })

    const member = await createTestBackend({ signedInAs: 'grace@taskflow.dev' })
    expect(await failure(member.http.patch('/users/u_alan', { role: 'admin' }))).toMatchObject({
      status: 403,
    })
  })

  it('la lista de usuarios no incluye contraseñas', async () => {
    const { http } = await createTestBackend()

    const users = await http.get<User[]>('/users')

    expect(users).toHaveLength(3)
    expect(JSON.stringify(users)).not.toMatch(/password|demo1234/)
  })
})

describe('tableros', () => {
  it('lista los más nuevos primero e incluye la cantidad de tarjetas', async () => {
    const { http } = await createTestBackend()

    const boards = await http.get<BoardSummary[]>('/boards')

    expect(boards.map((board) => [board.id, board.taskCount])).toEqual([
      ['b_launch', 8],
      ['b_roadmap', 4],
    ])
  })

  it('el detalle trae columnas ordenadas y las tarjetas del tablero', async () => {
    const { http } = await createTestBackend()

    const detail = await http.get<BoardDetail>('/boards/b_launch')

    expect(detail.columns.map((column) => column.title)).toEqual([
      'Por hacer',
      'En curso',
      'En revisión',
      'Hecho',
    ])
    expect(detail.columns[0]?.taskIds).toEqual(['t_launch_1', 't_launch_2', 't_launch_3'])
    expect(detail.tasks).toHaveLength(8)
  })

  it('un tablero inexistente responde 404', async () => {
    const { http } = await createTestBackend()

    expect(await failure(http.get('/boards/nope'))).toMatchObject({
      status: 404,
      code: 'NOT_FOUND',
    })
  })

  it('crear un tablero genera sus tres columnas por defecto y valida el nombre', async () => {
    const { http } = await createTestBackend()

    const board = await http.post<BoardSummary>('/boards', { name: '  Marketing Q4  ' })
    const detail = await http.get<BoardDetail>(`/boards/${board.id}`)

    expect(board.name).toBe('Marketing Q4')
    expect(detail.columns.map((column) => column.title)).toEqual(['Por hacer', 'En curso', 'Hecho'])

    const error = await failure(http.post('/boards', { name: 'ab' }))
    expect(error).toMatchObject({ status: 422 })
    expect(error.details).toHaveProperty('name')
  })

  it('borrar un tablero elimina también sus columnas y tarjetas', async () => {
    const { api, http } = await createTestBackend()

    await http.delete('/boards/b_roadmap')

    expect(await failure(http.get('/boards/b_roadmap'))).toMatchObject({ status: 404 })
    expect(api.db.tasks.some((task) => task.boardId === 'b_roadmap')).toBe(false)
    expect(api.db.columns.some((column) => column.boardId === 'b_roadmap')).toBe(false)
  })
})

describe('tarjetas', () => {
  it('crear agrega la tarjeta al final de la columna y normaliza los textos', async () => {
    const { http } = await createTestBackend()

    const task = await http.post<Task>('/boards/b_launch/tasks', {
      columnId: 'c_launch_doing',
      title: '  Nueva tarjeta  ',
      priority: 'high',
      assigneeId: 'u_ada',
      dueDate: '2026-12-31',
    })
    const detail = await http.get<BoardDetail>('/boards/b_launch')

    expect(task).toMatchObject({
      title: 'Nueva tarjeta',
      priority: 'high',
      columnId: 'c_launch_doing',
    })
    expect(detail.columns[1]?.taskIds.at(-1)).toBe(task.id)
  })

  it('valida todos los campos a la vez y devuelve el detalle por campo', async () => {
    const { http } = await createTestBackend()

    const error = await failure(
      http.post('/boards/b_launch/tasks', {
        columnId: 'c_launch_todo',
        title: '',
        priority: 'urgente',
        assigneeId: 'nadie',
        dueDate: '31/12',
      }),
    )

    expect(error).toMatchObject({ status: 422, code: 'VALIDATION' })
    expect(Object.keys(error.details as object).sort()).toEqual([
      'assigneeId',
      'dueDate',
      'priority',
      'title',
    ])
  })

  it('no acepta columnas de otro tablero', async () => {
    const { http } = await createTestBackend()

    const error = await failure(
      http.post('/boards/b_launch/tasks', { columnId: 'c_roadmap_ideas', title: 'X' }),
    )

    expect(error).toMatchObject({ status: 422 })
    expect(error.details).toHaveProperty('columnId')
  })

  it('actualizar cambia solo los campos enviados', async () => {
    const { http } = await createTestBackend()

    const task = await http.patch<Task>('/tasks/t_launch_1', {
      title: 'Otro título',
      assigneeId: null,
    })

    expect(task).toMatchObject({ title: 'Otro título', assigneeId: null, priority: 'high' })
    expect(await failure(http.patch('/tasks/nope', { title: 'x' }))).toMatchObject({ status: 404 })
  })

  it('mover reordena las columnas y actualiza la columna de la tarjeta', async () => {
    const { http } = await createTestBackend()

    const moved = await http.post<Task>('/tasks/t_launch_1/move', {
      columnId: 'c_launch_doing',
      index: 1,
    })
    const detail = await http.get<BoardDetail>('/boards/b_launch')

    expect(moved.columnId).toBe('c_launch_doing')
    expect(detail.columns[0]?.taskIds).toEqual(['t_launch_2', 't_launch_3'])
    expect(detail.columns[1]?.taskIds).toEqual(['t_launch_4', 't_launch_1', 't_launch_5'])
  })

  it('mover valida la columna y que la posición sea un entero >= 0', async () => {
    const { http } = await createTestBackend()

    const badIndex = await failure(
      http.post('/tasks/t_launch_1/move', { columnId: 'c_launch_doing', index: 1.5 }),
    )
    const badColumn = await failure(
      http.post('/tasks/t_launch_1/move', { columnId: 'c_roadmap_done', index: 0 }),
    )

    expect(badIndex.details).toHaveProperty('index')
    expect(badColumn.details).toHaveProperty('columnId')
  })

  it('borrar la quita de su columna y del tablero', async () => {
    const { http } = await createTestBackend()

    await expect(http.delete('/tasks/t_launch_3')).resolves.toBeUndefined()
    const detail = await http.get<BoardDetail>('/boards/b_launch')

    expect(detail.columns[0]?.taskIds).toEqual(['t_launch_1', 't_launch_2'])
    expect(detail.tasks).toHaveLength(7)
  })
})

describe('simulación de fallos', () => {
  it('failWrites hace fallar las escrituras con 500 sin tocar los datos, pero no las lecturas ni el login', async () => {
    const { api, http } = await createTestBackend({ signedInAs: null, failWrites: true })
    await http.post('/auth/login', { email: 'ada@taskflow.dev', password: 'demo1234' }) // el login no se ve afectado

    const error = await failure(http.patch('/tasks/t_launch_1', { title: 'No debería guardarse' }))

    expect(error).toMatchObject({ status: 500, code: 'SIMULATED_FAILURE' })
    expect(api.db.tasks.find((task) => task.id === 't_launch_1')?.title).toBe(
      'Definir el alcance del lanzamiento',
    )
  })

  it('offline hace que toda request falle como un error de red', async () => {
    const { api, http } = await createTestBackend()
    api.controls.update({ offline: true })

    await expect(http.get('/boards')).rejects.toBeInstanceOf(NetworkError)
  })

  it('expireSessions invalida los tokens y la siguiente request recibe 401', async () => {
    const { api, http } = await createTestBackend()
    api.controls.expireSessions()

    expect(await failure(http.get('/boards'))).toMatchObject({
      status: 401,
      code: 'UNAUTHENTICATED',
    })
  })

  it('resetData restaura los datos iniciales sin cerrar la sesión', async () => {
    const { api, http } = await createTestBackend()
    await http.delete('/boards/b_roadmap')

    api.controls.resetData()

    await expect(http.get<BoardSummary[]>('/boards')).resolves.toHaveLength(2)
  })
})

describe('latencia y cancelación', () => {
  it('respeta la latencia configurada', async () => {
    const { api, http } = await createTestBackend()
    api.controls.update({ latencyMs: 100 })
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })

    let settled = false
    const pending = http.get('/boards').then(() => {
      settled = true
    })

    await vi.advanceTimersByTimeAsync(99)
    expect(settled).toBe(false)

    await vi.advanceTimersByTimeAsync(1)
    await pending
    expect(settled).toBe(true)
  })

  it('con latencia 0 no usa timers', async () => {
    const { http } = await createTestBackend()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })

    await expect(http.get('/boards')).resolves.toBeDefined()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('una request cancelada mientras espera falla con AbortError y no deja timers', async () => {
    const { api, http } = await createTestBackend()
    api.controls.update({ latencyMs: 10_000 })
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })

    const controller = new AbortController()
    const pending = http.get('/boards', { signal: controller.signal })
    expect(vi.getTimerCount()).toBe(1)

    controller.abort()
    const error = await pending.catch((reason: unknown) => reason)

    expect(isAbortError(error)).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('una señal ya cancelada ni siquiera llega al servidor', async () => {
    const { http } = await createTestBackend()
    const controller = new AbortController()
    controller.abort()

    const error = await http
      .get('/boards', { signal: controller.signal })
      .catch((reason: unknown) => reason)

    expect(isAbortError(error)).toBe(true)
  })
})

describe('persistencia y robustez', () => {
  it('la base se guarda en el storage: otra instancia ve los mismos datos', async () => {
    const storage = createMemoryStorage()
    const first = await createTestBackend({ storage })

    await first.http.patch('/tasks/t_launch_1', { title: 'Persistida' })

    const second = createMockApi({ storage, latencyMs: 0 })
    expect(second.db.tasks.find((task) => task.id === 't_launch_1')?.title).toBe('Persistida')
  })

  it.each([
    ['JSON corrupto', '{no es json'],
    ['una versión de esquema distinta', JSON.stringify({ version: 999 })],
  ])('si el storage tiene %s, se vuelve a sembrar', (_label, raw) => {
    const storage = createMemoryStorage()
    storage.setItem(config.storageKeys.mockDb, raw)

    const api = createMockApi({ storage, latencyMs: 0 })

    expect(api.db.boards).toHaveLength(2)
  })

  it('una ruta inexistente responde 404 y un body que no es JSON responde 400', async () => {
    const backend = await createTestBackend()

    expect(await failure(backend.http.get('/nada'))).toMatchObject({
      status: 404,
      code: 'NOT_FOUND',
    })

    const response = await backend.api.fetch('/api/boards', {
      method: 'POST',
      body: '{roto',
      headers: { Authorization: `Bearer ${backend.token}` },
    })
    expect(response.status).toBe(400)
  })

  it('funciona con una base URL absoluta', async () => {
    const api = createMockApi({
      storage: createMemoryStorage(),
      latencyMs: 0,
      baseUrl: 'https://api.example.com/v1',
    })

    const response = await api.fetch('https://api.example.com/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'ada@taskflow.dev', password: 'demo1234' }),
    })

    expect(response.status).toBe(200)
  })
})
