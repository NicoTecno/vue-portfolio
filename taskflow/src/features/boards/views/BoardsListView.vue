<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getErrorMessage } from '@/core/http'
import { useAuthStore } from '@/features/auth'
import { useRefreshOnActivated } from '@/shared/composables/useRefreshOnActivated'
import { useToast } from '@/shared/toast'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseIcon from '@/shared/ui/BaseIcon'
import BaseSkeleton from '@/shared/ui/BaseSkeleton.vue'
import EmptyState from '@/shared/ui/EmptyState.vue'
import { confirmAction } from '@/shared/utils/confirm'
import BoardCard from '../components/BoardCard.vue'
import CreateBoardModal from '../components/CreateBoardModal.vue'
import type { BoardSummary } from '../domain/types'
import { useBoardsStore } from '../stores/useBoardsStore'

const store = useBoardsStore()
const auth = useAuthStore()
const router = useRouter()
const toast = useToast()
const { boards, status, error, isEmpty } = storeToRefs(store)

const canCreate = computed(() => auth.hasPermission('board:create'))
const canDelete = computed(() => auth.hasPermission('board:delete'))
const showCreate = ref(false)

onMounted(() => {
  void store.fetchBoards()
})

// La lista vive dentro de <KeepAlive> (ver AppLayout): al volver de un tablero se muestra al instante
// lo que había y se actualiza en segundo plano.
useRefreshOnActivated(() => {
  void store.fetchBoards()
})

async function removeBoard(board: BoardSummary) {
  const message = `¿Eliminar el tablero «${board.name}» y sus ${board.taskCount} tarjetas? No se puede deshacer.`
  if (!confirmAction(message)) return

  try {
    await store.removeBoard(board.id)
    toast.success(`Tablero «${board.name}» eliminado.`)
  } catch (failure) {
    toast.error(getErrorMessage(failure, 'No pudimos eliminar el tablero.'))
  }
}

function onCreated(board: BoardSummary) {
  toast.success(`Tablero «${board.name}» creado.`)
  void router.push({ name: 'board', params: { boardId: board.id } })
}
</script>

<template>
  <section class="page" aria-labelledby="boards-title">
    <header class="page__header">
      <div>
        <h1 id="boards-title" class="page__title">Tableros</h1>
        <p class="page__subtitle">Elegí un tablero para ver y mover sus tarjetas.</p>
      </div>
      <BaseButton v-if="canCreate" variant="primary" @click="showCreate = true">
        <BaseIcon name="plus" :size="16" />
        Nuevo tablero
      </BaseButton>
    </header>

    <p v-if="status === 'error' && boards.length > 0" class="notice" role="alert">
      No pudimos actualizar la lista: estás viendo lo último que se cargó.
      <BaseButton size="sm" variant="ghost" @click="store.fetchBoards()">Reintentar</BaseButton>
    </p>

    <ul
      v-if="status === 'loading' && boards.length === 0"
      class="grid"
      aria-busy="true"
      aria-label="Cargando tableros"
    >
      <li v-for="n in 3" :key="n"><BaseSkeleton height="9rem" /></li>
    </ul>

    <EmptyState
      v-else-if="status === 'error' && boards.length === 0"
      icon="alert"
      title="No pudimos cargar los tableros"
      :description="error ?? undefined"
    >
      <template #actions>
        <BaseButton variant="primary" @click="store.fetchBoards()">Reintentar</BaseButton>
      </template>
    </EmptyState>

    <EmptyState
      v-else-if="isEmpty"
      title="Todavía no hay tableros"
      :description="
        canCreate
          ? 'Creá el primero para empezar a organizar el trabajo.'
          : 'Cuando alguien cree uno, lo vas a ver acá.'
      "
    >
      <template v-if="canCreate" #actions>
        <BaseButton variant="primary" @click="showCreate = true">Crear un tablero</BaseButton>
      </template>
    </EmptyState>

    <ul v-else class="grid">
      <li v-for="board in boards" :key="board.id">
        <BoardCard :board="board" :can-delete="canDelete" @remove="removeBoard" />
      </li>
    </ul>

    <CreateBoardModal v-model:open="showCreate" @created="onCreated" />
  </section>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
  gap: var(--space-4);
  padding: 0;
  margin: 0;
  list-style: none;
}

.notice {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  align-items: center;
  padding: var(--space-3) var(--space-4);
  margin: 0;
  color: var(--color-warning);
  background: var(--color-warning-soft);
  border-radius: var(--radius-md);
}
</style>
