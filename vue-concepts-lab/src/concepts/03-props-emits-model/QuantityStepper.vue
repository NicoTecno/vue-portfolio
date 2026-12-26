<script setup lang="ts">
interface Props {
  label: string
  min?: number
  max?: number
  step?: number
}

// Vue 3.5: la desestructuración de props sigue siendo reactiva y admite defaults de JavaScript.
const { label, min = 0, max = 99, step = 1 } = defineProps<Props>()

// v-model con un modificador propio: <QuantityStepper v-model.wrap="n" />
const [quantity, modifiers] = defineModel<number, 'wrap'>({
  required: true,
  set(value) {
    if (modifiers.wrap) {
      if (value > max) return min
      if (value < min) return max
    }
    return Math.min(max, Math.max(min, value))
  },
})

const emit = defineEmits<{ limit: [edge: 'min' | 'max'] }>()

function change(direction: 1 | -1) {
  const next = quantity.value + direction * step
  if (!modifiers.wrap) {
    if (next > max) emit('limit', 'max')
    if (next < min) emit('limit', 'min')
  }
  quantity.value = next
}
</script>

<template>
  <div class="row stepper" role="group" :aria-label="label">
    <span class="stepper__label">{{ label }}</span>
    <button type="button" class="btn" data-test="dec" aria-label="Restar" @click="change(-1)">
      −
    </button>
    <output class="stepper__value" data-test="value">{{ quantity }}</output>
    <button type="button" class="btn" data-test="inc" aria-label="Sumar" @click="change(1)">
      +
    </button>
  </div>
</template>

<style scoped>
.stepper__label {
  min-width: 12rem;
}

.stepper__value {
  min-width: 2rem;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
</style>
