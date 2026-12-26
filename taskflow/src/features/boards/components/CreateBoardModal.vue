<script setup lang="ts">
import { ref, watch } from 'vue'
import { getErrorMessage } from '@/core/http'
import { useField, useForm } from '@/shared/composables/useForm'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseInput from '@/shared/ui/BaseInput.vue'
import BaseModal from '@/shared/ui/BaseModal.vue'
import { maxLength, minLength, required } from '@/shared/utils/validators'
import type { BoardSummary } from '../domain/types'
import { useBoardsStore } from '../stores/useBoardsStore'

const open = defineModel<boolean>('open', { default: false })

const emit = defineEmits<{
  created: [board: BoardSummary]
}>()

const store = useBoardsStore()

const name = useField('', [
  required('Poné un nombre.'),
  minLength(3, 'El nombre necesita al menos 3 caracteres.'),
  maxLength(60, 'El nombre admite hasta 60 caracteres.'),
])
const description = useField('', [maxLength(300, 'La descripción admite hasta 300 caracteres.')])
const form = useForm({ name, description })

const saving = ref(false)
const errorMessage = ref<string>()

// Cada vez que se abre, el formulario arranca limpio.
watch(open, (isOpen) => {
  if (!isOpen) return
  form.reset()
  errorMessage.value = undefined
})

async function submit() {
  form.touchAll()
  if (!form.isValid.value || saving.value) return

  saving.value = true
  errorMessage.value = undefined

  try {
    const board = await store.createBoard({
      name: name.value.trim(),
      description: description.value.trim(),
    })
    open.value = false
    emit('created', board)
  } catch (error) {
    errorMessage.value = getErrorMessage(error, 'No pudimos crear el tablero. Probá de nuevo.')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <BaseModal v-model:open="open" title="Nuevo tablero" size="sm">
    <form id="create-board-form" class="form" novalidate @submit.prevent="submit">
      <BaseInput
        v-model="name.value"
        label="Nombre"
        maxlength="60"
        autocomplete="off"
        data-autofocus
        :error="name.visibleError"
        @blur="name.blur()"
      />
      <BaseInput
        v-model="description.value"
        label="Descripción (opcional)"
        multiline
        :rows="3"
        :error="description.visibleError"
        @blur="description.blur()"
      />
      <p v-if="errorMessage" class="form__error" role="alert">{{ errorMessage }}</p>
    </form>

    <template #footer>
      <BaseButton variant="ghost" @click="open = false">Cancelar</BaseButton>
      <BaseButton type="submit" form="create-board-form" variant="primary" :loading="saving">
        Crear tablero
      </BaseButton>
    </template>
  </BaseModal>
</template>

<style scoped>
.form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.form__error {
  padding: var(--space-3);
  margin: 0;
  color: var(--color-danger);
  background: var(--color-danger-soft);
  border-radius: var(--radius-md);
}
</style>
