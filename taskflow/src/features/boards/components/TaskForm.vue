<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import type { User } from '@/features/auth'
import { useField, useForm } from '@/shared/composables/useForm'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseInput from '@/shared/ui/BaseInput.vue'
import BaseSelect from '@/shared/ui/BaseSelect.vue'
import { maxLength, required } from '@/shared/utils/validators'
import {
  PRIORITY_LABELS,
  TASK_PRIORITIES,
  type Task,
  type TaskPatch,
  type TaskPriority,
} from '../domain/types'

const {
  task,
  members,
  canEdit = true,
  saving = false,
} = defineProps<{
  task: Task
  members: readonly User[]
  /** Sin permiso de escritura el formulario es de solo lectura. */
  canEdit?: boolean
  saving?: boolean
}>()

const emit = defineEmits<{
  /** Solo trae los campos que cambiaron. */
  submit: [patch: TaskPatch]
  delete: []
  cancel: []
}>()

// Valores iniciales: se leen UNA vez. Mientras se edita, el formulario es dueño de su estado
// (si los leyera siempre de la tarjeta, una actualización del servidor pisaría lo que se está tipeando).
const title = useField(task.title, [
  required('El título es obligatorio.'),
  maxLength(120, 'El título admite hasta 120 caracteres.'),
])
const description = useField(task.description, [
  maxLength(2000, 'La descripción admite hasta 2000 caracteres.'),
])
const priority = useField<TaskPriority>(task.priority)
const assignee = useField(task.assigneeId ?? '') // '' = sin asignar
const dueDate = useField(task.dueDate ?? '') // '' = sin fecha
const form = useForm({ title, description, priority, assignee, dueDate })

const titleInput = useTemplateRef<InstanceType<typeof BaseInput>>('title-input')

const priorityOptions = TASK_PRIORITIES.map((value) => ({ value, label: PRIORITY_LABELS[value] }))

const assigneeOptions = computed(() => {
  const options = [
    { value: '', label: 'Sin asignar' },
    ...members.map((member) => ({ value: member.id, label: member.name })),
  ]
  // La persona asignada puede no estar en la lista todavía (el equipo se carga aparte).
  const current = task.assigneeId
  if (current && !members.some((member) => member.id === current)) {
    options.push({ value: current, label: 'Persona asignada' })
  }
  return options
})

function onSubmit() {
  if (!canEdit) return

  form.touchAll()
  if (!form.isValid.value) {
    titleInput.value?.focus()
    return
  }

  const patch: TaskPatch = {}
  if (title.dirty) patch.title = title.value.trim()
  if (description.dirty) patch.description = description.value.trim()
  if (priority.dirty) patch.priority = priority.value
  if (assignee.dirty) patch.assigneeId = assignee.value === '' ? null : assignee.value
  if (dueDate.dirty) patch.dueDate = dueDate.value === '' ? null : dueDate.value

  // Sin cambios no hay nada que enviar: se cierra.
  if (Object.keys(patch).length === 0) emit('cancel')
  else emit('submit', patch)
}

// El padre (la ruta modal) necesita saber si hay cambios sin guardar para pedir confirmación al salir.
defineExpose({ isDirty: () => form.isDirty.value })
</script>

<template>
  <form class="task-form" novalidate @submit.prevent="onSubmit">
    <BaseInput
      ref="title-input"
      v-model="title.value"
      label="Título"
      maxlength="120"
      data-autofocus
      :readonly="!canEdit"
      :error="title.visibleError"
      @blur="title.blur()"
    />
    <BaseInput
      v-model="description.value"
      label="Descripción"
      multiline
      :rows="5"
      :readonly="!canEdit"
      :error="description.visibleError"
      @blur="description.blur()"
    />

    <div class="task-form__row">
      <BaseSelect
        v-model="priority.value"
        label="Prioridad"
        :options="priorityOptions"
        :disabled="!canEdit"
      />
      <BaseSelect
        v-model="assignee.value"
        label="Responsable"
        :options="assigneeOptions"
        :disabled="!canEdit"
      />
    </div>

    <BaseInput v-model="dueDate.value" type="date" label="Fecha límite" :readonly="!canEdit" />

    <footer class="task-form__footer">
      <BaseButton v-if="canEdit" variant="danger" @click="emit('delete')">Eliminar</BaseButton>
      <span class="task-form__spacer"></span>
      <BaseButton variant="ghost" @click="emit('cancel')">
        {{ canEdit ? 'Cancelar' : 'Cerrar' }}
      </BaseButton>
      <BaseButton v-if="canEdit" type="submit" variant="primary" :loading="saving">
        Guardar
      </BaseButton>
    </footer>
  </form>
</template>

<style scoped>
.task-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.task-form__row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
  gap: var(--space-4);
}

.task-form__footer {
  display: flex;
  gap: var(--space-3);
  align-items: center;
  padding-top: var(--space-2);
}

.task-form__spacer {
  flex: 1;
}
</style>
