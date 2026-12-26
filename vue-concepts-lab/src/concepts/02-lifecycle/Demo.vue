<script setup lang="ts">
import { ref } from 'vue'
import LifecycleProbe from './LifecycleProbe.vue'

const visible = ref(true)
const keepAlive = ref(false)
const entries = ref<string[]>([])
let counter = 0

function append(message: string) {
  counter++
  entries.value.unshift(`${String(counter).padStart(2, '0')} · ${message}`)
}

function clearLog() {
  entries.value = []
  counter = 0
}
</script>

<template>
  <div class="stack">
    <div class="row">
      <button type="button" class="btn btn-primary" @click="visible = !visible">
        {{ visible ? 'Desmontar' : 'Montar' }} el hijo
      </button>
      <label class="row">
        <input v-model="keepAlive" type="checkbox" />
        Envolver en <code>&lt;KeepAlive&gt;</code>
      </label>
      <button type="button" class="btn" @click="clearLog">Limpiar log</button>
    </div>

    <KeepAlive v-if="keepAlive">
      <LifecycleProbe v-if="visible" label="Con KeepAlive" @log="append" />
    </KeepAlive>
    <LifecycleProbe v-else-if="visible" label="Sin KeepAlive" @log="append" />

    <pre class="log" aria-live="polite">{{
      entries.join('\n') || 'Montá el hijo para ver los hooks (el más reciente arriba).'
    }}</pre>
  </div>
</template>
