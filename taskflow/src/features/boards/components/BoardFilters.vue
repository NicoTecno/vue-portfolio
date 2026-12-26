<script setup lang="ts">
import { computed } from 'vue'
import type { User } from '@/features/auth'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseInput from '@/shared/ui/BaseInput.vue'
import BaseSelect from '@/shared/ui/BaseSelect.vue'
import { PRIORITY_LABELS, TASK_PRIORITIES, type TaskPriority } from '../domain/types'

/**
 * Tres `defineModel` con nombre: el padre usa `v-model:search`, `v-model:priority` y
 * `v-model:assignee`. Este componente no sabe dónde viven los filtros (la URL, en nuestro caso).
 */
const search = defineModel<string>('search', { required: true })
const priority = defineModel<TaskPriority | 'all'>('priority', { required: true })
const assignee = defineModel<string>('assignee', { required: true })

const { members, active = false } = defineProps<{
  members: readonly User[]
  /** Hay algún filtro aplicado: se ofrece el botón «Quitar filtros». */
  active?: boolean
}>()

const emit = defineEmits<{
  clear: []
}>()

const priorityOptions: { value: TaskPriority | 'all'; label: string }[] = [
  { value: 'all', label: 'Todas las prioridades' },
  ...TASK_PRIORITIES.map((value) => ({ value, label: PRIORITY_LABELS[value] })),
]

const assigneeOptions = computed(() => [
  { value: 'all', label: 'Todas las personas' },
  { value: 'none', label: 'Sin asignar' },
  ...members.map((member) => ({ value: member.id, label: member.name })),
])
</script>

<template>
  <form class="filters" role="search" aria-label="Filtrar tarjetas" @submit.prevent>
    <div class="filters__search">
      <BaseInput
        v-model="search"
        type="search"
        label="Buscar tarjetas"
        hide-label
        placeholder="Buscar por título o descripción…"
        autocomplete="off"
      />
    </div>
    <BaseSelect v-model="priority" label="Prioridad" hide-label :options="priorityOptions" />
    <BaseSelect v-model="assignee" label="Responsable" hide-label :options="assigneeOptions" />
    <BaseButton v-if="active" variant="ghost" @click="emit('clear')">Quitar filtros</BaseButton>
  </form>
</template>

<style scoped>
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  align-items: center;
}

.filters__search {
  flex: 1 1 14rem;
  max-width: 24rem;
}
</style>
