<script setup lang="ts">
import { ref } from 'vue'
import CollapsiblePanel from './CollapsiblePanel.vue'
import QuantityStepper from './QuantityStepper.vue'

const adults = ref(2)
const rooms = ref(1)
const detailsOpen = ref(false)
const limits = ref<string[]>([])

function onLimit(edge: 'min' | 'max') {
  limits.value.unshift(`Adultos llegó al ${edge === 'min' ? 'mínimo' : 'máximo'}`)
}
</script>

<template>
  <div class="stack">
    <QuantityStepper v-model="adults" label="Adultos (1 a 6)" :min="1" :max="6" @limit="onLimit" />
    <QuantityStepper
      v-model.wrap="rooms"
      label="Habitaciones con .wrap (1 a 3)"
      :min="1"
      :max="3"
    />

    <p class="muted">
      Estado en el padre → adultos: <strong>{{ adults }}</strong> · habitaciones:
      <strong>{{ rooms }}</strong>
    </p>
    <pre class="log">{{
      limits.join('\n') || 'Evento limit: llevá adultos a 1 o a 6 y seguí pulsando.'
    }}</pre>

    <CollapsiblePanel v-model:open="detailsOpen" title="Detalles del modelo con nombre">
      <p>
        Este panel usa <code>defineModel&lt;boolean&gt;('open')</code>. El padre lo ve como
        <code>v-model:open</code>: ahora mismo vale <strong>{{ detailsOpen }}</strong>.
      </p>
    </CollapsiblePanel>
  </div>
</template>
