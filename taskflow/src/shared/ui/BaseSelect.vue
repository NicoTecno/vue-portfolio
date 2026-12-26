<script setup lang="ts" generic="T extends string | number">
import { useId } from 'vue'

/**
 * Select genérico: el tipo del valor (`T`) se infiere de las `options` y de `v-model`.
 * `<BaseSelect v-model="priority" :options="[{ value: 'low', label: 'Baja' }, …]">`
 * con `priority: Ref<'low' | 'medium' | 'high'>` queda tipado de punta a punta.
 */
const {
  label,
  options,
  hideLabel = false,
  disabled = false,
} = defineProps<{
  label: string
  options: readonly { value: T; label: string }[]
  hideLabel?: boolean
  disabled?: boolean
}>()

defineOptions({ inheritAttrs: false })

const model = defineModel<T>({ required: true })

const id = useId()
</script>

<template>
  <div class="field">
    <label :for="id" class="field__label" :class="{ 'visually-hidden': hideLabel }">{{
      label
    }}</label>
    <select :id="id" v-model="model" class="field__control" :disabled="disabled" v-bind="$attrs">
      <option v-for="option in options" :key="option.value" :value="option.value">
        {{ option.label }}
      </option>
    </select>
  </div>
</template>
