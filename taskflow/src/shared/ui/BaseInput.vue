<script setup lang="ts">
import { computed, useId, useTemplateRef } from 'vue'

const {
  label,
  type = 'text',
  error,
  hint,
  multiline = false,
  rows = 3,
  hideLabel = false,
} = defineProps<{
  label: string
  type?: string
  error?: string
  hint?: string
  multiline?: boolean
  rows?: number
  hideLabel?: boolean
}>()

// Los atributos nativos (placeholder, autocomplete, maxlength, disabled…) van al control, no al <div>.
defineOptions({ inheritAttrs: false })

const model = defineModel<string>({ required: true })

// useId (3.5): ids estables y únicos, también en SSR, para enlazar label / control / ayuda / error.
const id = useId()
const hintId = `${id}-hint`
const errorId = `${id}-error`

const describedBy = computed(() => {
  const ids = [hint && !error ? hintId : null, error ? errorId : null].filter(Boolean)
  return ids.length > 0 ? ids.join(' ') : undefined
})

const control = useTemplateRef<HTMLInputElement | HTMLTextAreaElement>('control-element')

// API imperativa mínima: un formulario puede enfocar el primer campo inválido.
defineExpose({ focus: () => control.value?.focus() })
</script>

<template>
  <div class="field">
    <label :for="id" class="field__label" :class="{ 'visually-hidden': hideLabel }">{{
      label
    }}</label>

    <textarea
      v-if="multiline"
      :id="id"
      ref="control-element"
      v-model="model"
      class="field__control"
      :rows="rows"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy"
      v-bind="$attrs"
    />
    <input
      v-else
      :id="id"
      ref="control-element"
      v-model="model"
      class="field__control"
      :type="type"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy"
      v-bind="$attrs"
    />

    <p v-if="hint && !error" :id="hintId" class="field__hint">{{ hint }}</p>
    <p v-if="error" :id="errorId" class="field__error" role="alert">{{ error }}</p>
  </div>
</template>
