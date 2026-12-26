<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, ref, useTemplateRef } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/features/auth'
import { useTeamStore } from '@/features/team'
import { useToast } from '@/shared/toast'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseModal from '@/shared/ui/BaseModal.vue'
import BaseSkeleton from '@/shared/ui/BaseSkeleton.vue'
import EmptyState from '@/shared/ui/EmptyState.vue'
import { confirmAction } from '@/shared/utils/confirm'
import TaskForm from '../components/TaskForm.vue'
import { useBoardActions } from '../composables/useBoardActions'
import type { TaskPatch } from '../domain/types'
import { useBoardStore } from '../stores/useBoardStore'

/**
 * Detalle de una tarjeta como RUTA hija modal: `/boards/:boardId/tasks/:taskId`.
 * La URL es la fuente de verdad (se puede compartir, recargar y volver con «atrás»), y el tablero
 * sigue montado detrás porque esta vista se renderiza dentro del <RouterView> de BoardView.
 */
const { boardId, taskId } = defineProps<{
  boardId: string
  taskId: string
}>()

const route = useRoute()
const router = useRouter()
const toast = useToast()
const auth = useAuthStore()
const team = useTeamStore()
const store = useBoardStore()
const actions = useBoardActions()

const { status } = storeToRefs(store)
const { members } = storeToRefs(team)

const task = computed(() => store.getTask(taskId))
const canWrite = computed(() => auth.hasPermission('task:write'))
const saving = ref(false)

const form = useTemplateRef<InstanceType<typeof TaskForm>>('task-form')

/** Cerrar = volver al tablero conservando los filtros de la URL. */
function close() {
  return router.push({ name: 'board', params: { boardId }, query: route.query })
}

/**
 * `v-model:open` con un computed escribible: el modal PIDE cerrarse (Esc, clic afuera, ✕) y acá se
 * traduce a una navegación. Como cerrar es navegar, el guard de salida puede vetarlo.
 */
const open = computed({
  get: () => true,
  set: (value: boolean) => {
    if (!value) void close()
  },
})

// Salir con cambios sin guardar pide confirmación. Guardar y eliminar saltean el aviso.
let leavingOnPurpose = false

function confirmDiscard(): boolean {
  if (leavingOnPurpose || !form.value?.isDirty()) return true
  return confirmAction('Tenés cambios sin guardar. ¿Querés descartarlos?')
}

onBeforeRouteLeave(() => confirmDiscard())
onBeforeRouteUpdate(() => confirmDiscard())

async function save(patch: TaskPatch) {
  saving.value = true
  const ok = await actions.updateTask(taskId, patch)
  saving.value = false
  if (!ok) return // el aviso de error ya se mostró y el formulario conserva lo escrito

  toast.success('Cambios guardados.')
  leavingOnPurpose = true
  await close()
  leavingOnPurpose = false
}

async function remove() {
  if (!confirmAction('¿Eliminar esta tarjeta? No se puede deshacer.')) return

  // Se cierra primero: la eliminación es optimista y, si el servidor falla, la tarjeta vuelve sola.
  leavingOnPurpose = true
  await close()
  leavingOnPurpose = false

  const ok = await actions.deleteTask(taskId)
  if (ok) toast.success('Tarjeta eliminada.')
}
</script>

<template>
  <BaseModal v-model:open="open" :title="task?.title ?? 'Tarjeta'" size="md">
    <div v-if="!task && status === 'loading'" class="stack" aria-busy="true">
      <BaseSkeleton height="2.5rem" />
      <BaseSkeleton height="7rem" />
    </div>

    <EmptyState
      v-else-if="!task"
      icon="alert"
      title="Esta tarjeta no existe"
      description="Puede haberse eliminado, o el enlace no es correcto."
    >
      <template #actions>
        <BaseButton variant="primary" @click="close()">Volver al tablero</BaseButton>
      </template>
    </EmptyState>

    <TaskForm
      v-else
      ref="task-form"
      :key="task.id"
      :task="task"
      :members="members"
      :can-edit="canWrite"
      :saving="saving"
      @submit="save"
      @delete="remove"
      @cancel="close()"
    />
  </BaseModal>
</template>
