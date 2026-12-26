<script setup lang="ts">
import { useId, useTemplateRef } from 'vue'

const {
  label,
  type = 'text',
  error,
} = defineProps<{
  label: string
  type?: string
  error?: string
}>()

const model = defineModel<string>({ required: true })

// useId (3.5): ids estables y únicos, también en SSR, para enlazar label / input / error.
const id = useId()
const inputEl = useTemplateRef<HTMLInputElement>('input')

// API imperativa mínima: el formulario puede enfocar el primer campo inválido.
defineExpose({ focus: () => inputEl.value?.focus() })
</script>

<template>
  <div class="field">
    <label :for="id">{{ label }}</label>
    <input
      :id="id"
      ref="input"
      v-model="model"
      class="input"
      :type="type"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="error ? `${id}-error` : undefined"
    />
    <p v-if="error" :id="`${id}-error`" class="field__error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.field__error {
  margin: 0;
  font-size: 0.85rem;
  color: var(--danger);
}

.input[aria-invalid='true'] {
  border-color: var(--danger);
}
</style>
