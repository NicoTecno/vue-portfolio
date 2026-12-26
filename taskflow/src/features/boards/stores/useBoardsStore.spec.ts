import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { createTestBackend, type TestBackend } from '@/testing/backend'
import { useBoardsStore } from './useBoardsStore'

let backend: TestBackend

beforeEach(async () => {
  setActivePinia(createPinia())
  backend = await createTestBackend()
})

describe('useBoardsStore', () => {
  it('lista los tableros, el más nuevo primero, con su cantidad de tarjetas', async () => {
    const store = useBoardsStore()

    await store.fetchBoards()

    expect(store.status).toBe('success')
    expect(store.boards.map((board) => board.id)).toEqual(['b_launch', 'b_roadmap'])
    expect(store.boards[0]?.taskCount).toBe(8)
  })

  it('crear espera al servidor, recorta el nombre y deja el tablero nuevo primero', async () => {
    const store = useBoardsStore()
    await store.fetchBoards()

    const board = await store.createBoard({ name: '  Ventas  ' })

    expect(board.name).toBe('Ventas')
    expect(store.boards[0]?.id).toBe(board.id)
    expect(backend.api.db.columns.filter((column) => column.boardId === board.id)).toHaveLength(3)
  })

  it('un nombre inválido lo rechaza el servidor y no se agrega nada a la lista', async () => {
    const store = useBoardsStore()
    await store.fetchBoards()

    await expect(store.createBoard({ name: 'ab' })).rejects.toMatchObject({ status: 422 })

    expect(store.boards).toHaveLength(2)
  })

  it('eliminar es optimista: desaparece al instante y se borra del servidor', async () => {
    const store = useBoardsStore()
    await store.fetchBoards()

    const pending = store.removeBoard('b_roadmap')
    expect(store.boards.map((board) => board.id)).toEqual(['b_launch'])

    await pending

    expect(backend.api.db.boards.some((board) => board.id === 'b_roadmap')).toBe(false)
  })

  it('si el servidor falla, el tablero vuelve a su posición original', async () => {
    const store = useBoardsStore()
    await store.fetchBoards()
    backend.api.controls.update({ failWrites: true })

    const pending = store.removeBoard('b_launch')
    expect(store.boards.map((board) => board.id)).toEqual(['b_roadmap'])

    await expect(pending).rejects.toMatchObject({ status: 500 })
    expect(store.boards.map((board) => board.id)).toEqual(['b_launch', 'b_roadmap'])
  })

  it('el servidor valida permisos: un miembro no puede eliminar y la lista se restaura', async () => {
    const store = useBoardsStore()
    await backend.loginAs('grace@taskflow.dev') // miembro: puede crear, no eliminar
    await store.fetchBoards()

    await expect(store.removeBoard('b_launch')).rejects.toMatchObject({ status: 403 })

    expect(store.boards.map((board) => board.id)).toEqual(['b_launch', 'b_roadmap'])
  })

  it('isEmpty solo es verdadero cuando cargó y no hay nada', async () => {
    const store = useBoardsStore()
    expect(store.isEmpty).toBe(false) // todavía no cargó

    await store.fetchBoards()
    expect(store.isEmpty).toBe(false)

    await store.removeBoard('b_launch')
    await store.removeBoard('b_roadmap')
    expect(store.isEmpty).toBe(true)
  })
})
