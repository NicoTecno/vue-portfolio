<script setup lang="ts">
import { useSimulation } from '@/core/simulation'
import { useToast } from '@/shared/toast'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCheckbox from '@/shared/ui/BaseCheckbox.vue'
import BaseSelect from '@/shared/ui/BaseSelect.vue'
import { confirmAction } from '@/shared/utils/confirm'

// Los controles los provee la app solo cuando usa el backend simulado (inversión de dependencias:
// esta feature no sabe que existe `src/mocks`, solo el contrato de `core/simulation`).
const simulation = useSimulation()
const toast = useToast()

const LATENCY_OPTIONS = [
  { value: 0, label: 'Sin retardo' },
  { value: 400, label: 'Normal (0,4 s)' },
  { value: 1500, label: 'Lenta (1,5 s)' },
  { value: 4000, label: 'Muy lenta (4 s)' },
]

function resetData() {
  if (!simulation) return
  if (
    !confirmAction('Se restauran los tableros de ejemplo y se pierden tus cambios. ¿Continuar?')
  ) {
    return
  }
  simulation.resetData()
  toast.success('Datos de ejemplo restaurados.')
}

function expireSessions() {
  simulation?.expireSessions()
  toast.info('Sesiones invalidadas: la próxima acción te va a pedir iniciar sesión de nuevo.')
}
</script>

<template>
  <section class="panel" aria-labelledby="simulation-title">
    <h2 id="simulation-title" class="panel__title">Backend simulado</h2>

    <template v-if="simulation">
      <p class="panel__hint">
        La app habla con un servidor falso que vive en tu navegador. Rompelo a propósito para ver
        cómo se comporta la interfaz: estados de carga, errores y reversión de cambios optimistas.
      </p>

      <div class="controls">
        <BaseSelect
          label="Latencia de la red"
          :model-value="simulation.state.latencyMs"
          :options="LATENCY_OPTIONS"
          @update:model-value="simulation.update({ latencyMs: $event })"
        />

        <BaseCheckbox
          label="Las escrituras fallan"
          hint="Crear, editar o mover falla con un error 500: mirá cómo la tarjeta vuelve a su lugar."
          :model-value="simulation.state.failWrites"
          @update:model-value="simulation.update({ failWrites: $event })"
        />

        <BaseCheckbox
          label="Sin conexión"
          hint="Todas las requests fallan como si no hubiera red."
          :model-value="simulation.state.offline"
          @update:model-value="simulation.update({ offline: $event })"
        />

        <div class="actions">
          <BaseButton @click="expireSessions">Vencer la sesión</BaseButton>
          <BaseButton variant="danger" @click="resetData">Restaurar datos de ejemplo</BaseButton>
        </div>
      </div>
    </template>

    <p v-else class="panel__hint">
      La app está conectada a una API real, así que no hay nada para simular.
    </p>
  </section>
</template>

<style scoped>
.controls {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}
</style>
