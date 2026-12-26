<script setup lang="ts">
import {
  onActivated,
  onBeforeMount,
  onBeforeUnmount,
  onBeforeUpdate,
  onDeactivated,
  onMounted,
  onUnmounted,
  onUpdated,
  ref,
  useTemplateRef,
} from 'vue'

defineProps<{ label: string }>()
const emit = defineEmits<{ log: [message: string] }>()

const ticks = ref(0)
const note = ref('')
const inputEl = useTemplateRef<HTMLInputElement>('note-input')
let timer: ReturnType<typeof setInterval> | undefined

onBeforeMount(() => emit('log', 'onBeforeMount · todavía no hay DOM'))

onMounted(() => {
  emit('log', `onMounted · DOM listo, template ref ${inputEl.value ? 'resuelto' : 'ausente'}`)
  inputEl.value?.focus()
  timer = setInterval(() => ticks.value++, 1000)
})

onBeforeUpdate(() => emit('log', 'onBeforeUpdate'))
onUpdated(() => emit('log', 'onUpdated'))

onBeforeUnmount(() => emit('log', 'onBeforeUnmount'))
onUnmounted(() => {
  clearInterval(timer)
  emit('log', 'onUnmounted · interval limpiado')
})

// Solo se disparan dentro de <KeepAlive>.
onActivated(() => emit('log', 'onActivated'))
onDeactivated(() => emit('log', 'onDeactivated'))
</script>

<template>
  <div class="panel stack">
    <p>
      <strong>{{ label }}</strong> · ticks: <span data-test="ticks">{{ ticks }}</span>
    </p>
    <input
      ref="note-input"
      v-model="note"
      class="input"
      placeholder="Escribí algo para disparar onUpdated"
      aria-label="Nota"
    />
  </div>
</template>
