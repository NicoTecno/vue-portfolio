<script setup lang="ts">
import { useId } from 'vue'

const { label, hint } = defineProps<{
  label: string
  hint?: string
}>()

defineOptions({ inheritAttrs: false })

const model = defineModel<boolean>({ required: true })

const id = useId()
const hintId = `${id}-hint`
</script>

<template>
  <div class="check">
    <input
      :id="id"
      v-model="model"
      class="check__input"
      type="checkbox"
      :aria-describedby="hint ? hintId : undefined"
      v-bind="$attrs"
    />
    <label :for="id" class="check__label">{{ label }}</label>
    <p v-if="hint" :id="hintId" class="check__hint">{{ hint }}</p>
  </div>
</template>

<style scoped>
.check {
  display: grid;
  grid-template-columns: auto 1fr;
  column-gap: var(--space-3);
  align-items: start;
}

.check__input {
  width: 1.1rem;
  height: 1.1rem;
  margin: 0.15rem 0 0;
  accent-color: var(--color-primary);
}

.check__input:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.check__label {
  font-weight: 600;
}

.check__hint {
  grid-column: 2;
  margin: 0;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}
</style>
