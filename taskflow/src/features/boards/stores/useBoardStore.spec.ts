import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { createHttpClient, setHttpClient } from '@/core/http'
import { createTestBackend, type TestBackend } from '@/testing/backend'
import { deferred } from '@/testing/withSetup'
import { useBoardStore } from './useBoardStore'

const taskIdsIn = (store: ReturnType<typeof useBoardStore>, columnId: string) =>
  store.columns.find((column) => column.id === columnId)?.taskIds

let backend: TestBackend

beforeEach(async () => {
  setActivePinia(createPinia())
  backend = await createTestBackend() // Ada (admin), sin latencia
})

describe('useBoardStore · lectura', () => {
  it('carga el tablero con sus columnas y tarjetas en orden', async () => {
    const store = useBoardStore()

    await store.load('b_launch')

    expect(store.status).toBe('success')
    expect(store.board?.name).toBe('Lanzamiento v2')
    expect(store.columnsWithTasks.map(({ column }) => column.title)).toEqual([
      'Por hacer',
      'En curso',
      'En revisión',
      'Hecho',
    ])
    expect(store.columnsWithTasks[0]?.tasks.map((task) => task.id)).toEqual([
      't_launch_1',
      't_launch_2',
      't_launch_3',
    ])
  })

  it('un tablero inexistente queda en error y no deja visibles los datos del anterior', async () => {
    const store = useBoardStore()
    await store.load('b_launch')

    await store.load('b_no_existe')

    expect(store.status).toBe('error')
    expect(store.error).toBe('El tablero no existe.')
    expect(store.board).toBeNull()
    expect(store.columns).toEqual([])
  })

  it('si se piden dos tableros seguidos, gana el último', async () => {
    const store = useBoardStore()

    const first = store.load('b_launch')
    const second = store.load('b_roadmap')
    await Promise.all([first, second])

    expect(store.board?.id).toBe('b_roadmap')
  })
})

describe('useBoardStore · mover (optimista)', () => {
  it('aplica el cambio al instante y después lo confirma con el servidor', async () => {
    const store = useBoardStore()
    await store.load('b_launch')

    const pending = store.move('t_launch_1', { columnId: 'c_launch_doing', index: 0 })

    // Todavía no respondió el servidor y la interfaz ya cambió.
    expect(taskIdsIn(store, 'c_launch_todo')).toEqual(['t_launch_2', 't_launch_3'])
    expect(taskIdsIn(store, 'c_launch_doing')).toEqual(['t_launch_1', 't_launch_4', 't_launch_5'])
    expect(store.getTask('t_launch_1')?.columnId).toBe('c_launch_doing')
    expect(store.isSaving).toBe(true)

    await pending

    expect(store.isSaving).toBe(false)
    const saved = backend.api.db.columns.find((column) => column.id === 'c_launch_doing')
    expect(saved?.taskIds).toEqual(['t_launch_1', 't_launch_4', 't_launch_5'])
  })

  it('mover a donde ya está no envía nada', async () => {
    const store = useBoardStore()
    await store.load('b_launch')

    await store.move('t_launch_1', { columnId: 'c_launch_todo', index: 0 })

    expect(store.isSaving).toBe(false)
    expect(taskIdsIn(store, 'c_launch_todo')).toEqual(['t_launch_1', 't_launch_2', 't_launch_3'])
  })

  it('si el servidor falla, la tarjeta vuelve a su lugar y el error se propaga', async () => {
    const store = useBoardStore()
    await store.load('b_launch')
    backend.api.controls.update({ failWrites: true })

    await expect(
      store.move('t_launch_1', { columnId: 'c_launch_doing', index: 0 }),
    ).rejects.toMatchObject({ status: 500 })

    expect(taskIdsIn(store, 'c_launch_todo')).toEqual(['t_launch_1', 't_launch_2', 't_launch_3'])
    expect(taskIdsIn(store, 'c_launch_doing')).toEqual(['t_launch_4', 't_launch_5'])
    expect(store.getTask('t_launch_1')?.columnId).toBe('c_launch_todo')
    expect(store.isSaving).toBe(false)
  })

  it('un rollback NO deshace los cambios que ocurrieron mientras tanto (operación inversa, no foto)', async () => {
    const store = useBoardStore()
    await store.load('b_launch')

    // El movimiento de la tarjeta 1 queda «en vuelo» hasta que abramos la compuerta, y después falla.
    const gate = deferred<void>()
    setHttpClient(
      createHttpClient({
        baseUrl: '/api',
        getToken: () => backend.token,
        fetchImpl: async (input, init) => {
          if (String(input).includes('/tasks/t_launch_1/move')) {
            await gate.promise
            return new Response(JSON.stringify({ message: 'Falló', code: 'BOOM' }), {
              status: 500,
              headers: { 'Content-Type': 'application/json' },
            })
          }
          return backend.api.fetch(input, init)
        },
      }),
    )

    // `.catch` apenas se crea la promesa: el rechazo queda manejado aunque tarde en llegar.
    const failure = store
      .move('t_launch_1', { columnId: 'c_launch_doing', index: 0 })
      .catch((error: unknown) => error)

    // Mientras tanto, otra tarjeta se mueve (y esa SÍ se guarda).
    await store.move('t_launch_2', { columnId: 'c_launch_review', index: 0 })

    gate.resolve()
    expect(await failure).toMatchObject({ status: 500 })

    expect(taskIdsIn(store, 'c_launch_todo')).toEqual(['t_launch_1', 't_launch_3']) // la 1 volvió
    expect(taskIdsIn(store, 'c_launch_review')).toEqual(['t_launch_2', 't_launch_6']) // la 2 se queda
    expect(taskIdsIn(store, 'c_launch_doing')).toEqual(['t_launch_4', 't_launch_5'])
  })
})

describe('useBoardStore · crear, editar y eliminar', () => {
  it('crear espera al servidor (pesimista) y deja la tarjeta al final de la columna', async () => {
    const store = useBoardStore()
    await store.load('b_launch')

    const task = await store.createTask({ columnId: 'c_launch_doing', title: '  Nueva tarjeta  ' })

    expect(task.title).toBe('Nueva tarjeta') // el servidor recorta los espacios
    expect(taskIdsIn(store, 'c_launch_doing')).toEqual(['t_launch_4', 't_launch_5', task.id])
    expect(store.getTask(task.id)).toEqual(task)
  })

  it('crear sin un tablero abierto es un error de programación explícito', async () => {
    const store = useBoardStore()

    await expect(store.createTask({ columnId: 'c_x', title: 'Hola' })).rejects.toThrow(
      'No hay un tablero abierto.',
    )
  })

  it('editar aplica el cambio al instante y después adopta lo que guardó el servidor', async () => {
    const store = useBoardStore()
    await store.load('b_launch')

    const pending = store.updateTask('t_launch_2', { title: '  Notas v2  ', priority: 'high' })

    expect(store.getTask('t_launch_2')).toMatchObject({ title: '  Notas v2  ', priority: 'high' })

    await pending

    expect(store.getTask('t_launch_2')?.title).toBe('Notas v2')
  })

  it('si editar falla, solo se revierten los campos del parche', async () => {
    const store = useBoardStore()
    await store.load('b_launch')
    backend.api.controls.update({ failWrites: true })

    await expect(
      store.updateTask('t_launch_2', { title: 'Otro título', priority: 'high' }),
    ).rejects.toThrow()

    expect(store.getTask('t_launch_2')).toMatchObject({
      title: 'Redactar las notas de la versión',
      priority: 'medium',
    })
  })

  it('eliminar quita la tarjeta al instante y, si falla, la devuelve a su posición', async () => {
    const store = useBoardStore()
    await store.load('b_launch')
    backend.api.controls.update({ failWrites: true })

    const pending = store.deleteTask('t_launch_2')

    expect(store.getTask('t_launch_2')).toBeUndefined()
    expect(taskIdsIn(store, 'c_launch_todo')).toEqual(['t_launch_1', 't_launch_3'])

    await expect(pending).rejects.toThrow()

    expect(store.getTask('t_launch_2')).toBeDefined()
    expect(taskIdsIn(store, 'c_launch_todo')).toEqual(['t_launch_1', 't_launch_2', 't_launch_3'])
  })

  it('eliminar con éxito también lo borra del servidor', async () => {
    const store = useBoardStore()
    await store.load('b_launch')

    await store.deleteTask('t_launch_2')

    expect(backend.api.db.tasks.some((task) => task.id === 't_launch_2')).toBe(false)
    expect(store.isSaving).toBe(false)
  })
})

describe('useBoardStore · permisos', () => {
  it('el visor puede leer pero el servidor rechaza sus escrituras y la UI revierte', async () => {
    const store = useBoardStore()
    await backend.loginAs('alan@taskflow.dev') // solo lectura
    await store.load('b_launch')

    await expect(
      store.move('t_launch_1', { columnId: 'c_launch_doing', index: 0 }),
    ).rejects.toMatchObject({ status: 403 })

    expect(taskIdsIn(store, 'c_launch_todo')).toEqual(['t_launch_1', 't_launch_2', 't_launch_3'])
  })
})

describe('useBoardStore · clear', () => {
  it('olvida el tablero y vuelve a estado inicial', async () => {
    const store = useBoardStore()
    await store.load('b_launch')

    store.clear()

    expect(store.board).toBeNull()
    expect(store.columns).toEqual([])
    expect(store.status).toBe('idle')
  })
})
