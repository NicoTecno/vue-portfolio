import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useLoadable } from '@/shared/composables/useLoadable'
import { boardsApi } from '../api/boardsApi'
import type { BoardDraft, BoardSummary } from '../domain/types'

/**
 * Lista de tableros (la pantalla principal). El tablero abierto vive en `useBoardStore`.
 *
 * Estrategia de escritura:
 * - crear es PESIMISTA: el servidor genera el id y las columnas, así que se espera su respuesta;
 * - eliminar es OPTIMISTA: el tablero desaparece al instante y vuelve a su lugar si el servidor falla.
 */
export const useBoardsStore = defineStore('boards', () => {
  const boards = ref<BoardSummary[]>([])
  const loader = useLoadable()

  const isEmpty = computed(() => loader.status.value === 'success' && boards.value.length === 0)

  async function fetchBoards(): Promise<void> {
    const result = await loader.run((signal) => boardsApi.list(signal))
    if (result) boards.value = result
  }

  async function createBoard(draft: BoardDraft): Promise<BoardSummary> {
    const board = await boardsApi.create(draft)
    boards.value = [board, ...boards.value.filter((existing) => existing.id !== board.id)]
    return board
  }

  async function removeBoard(boardId: string): Promise<void> {
    const index = boards.value.findIndex((board) => board.id === boardId)
    const removed = boards.value[index]
    if (!removed) return

    boards.value = boards.value.filter((board) => board.id !== boardId)

    try {
      await boardsApi.remove(boardId)
    } catch (error) {
      // Operación inversa: devolver el tablero a su lugar (si nadie lo repuso mientras tanto).
      if (!boards.value.some((board) => board.id === boardId)) {
        boards.value = [...boards.value.slice(0, index), removed, ...boards.value.slice(index)]
      }
      throw error
    }
  }

  /** Olvida los datos (al cerrar sesión). */
  function clear(): void {
    loader.reset()
    boards.value = []
  }

  return {
    boards,
    status: loader.status,
    error: loader.error,
    isLoading: loader.isLoading,
    isEmpty,
    fetchBoards,
    createBoard,
    removeBoard,
    clear,
  }
})
