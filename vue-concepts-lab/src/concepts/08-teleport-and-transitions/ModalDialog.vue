<script setup lang="ts">
import { nextTick, useTemplateRef, watch } from 'vue'

defineProps<{ title: string }>()

const open = defineModel<boolean>({ required: true })

const dialogEl = useTemplateRef<HTMLElement>('dialog')
let previouslyFocused: HTMLElement | null = null

// Accesibilidad: al abrir enfocamos el diálogo; al cerrar devolvemos el foco a quien lo abrió.
watch(open, async (isOpen) => {
  if (isOpen) {
    previouslyFocused = document.activeElement as HTMLElement | null
    await nextTick()
    dialogEl.value?.focus()
  } else {
    previouslyFocused?.focus()
    previouslyFocused = null
  }
})

function close() {
  open.value = false
}
</script>

<template>
  <!-- El markup se renderiza en <body>, pero sigue siendo hijo lógico de este componente. -->
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="backdrop" @click.self="close" @keydown.esc="close">
        <div
          ref="dialog"
          class="dialog panel stack"
          role="dialog"
          aria-modal="true"
          :aria-label="title"
          tabindex="-1"
        >
          <header class="row dialog__header">
            <h2>{{ title }}</h2>
            <button type="button" class="btn" aria-label="Cerrar" @click="close">✕</button>
          </header>
          <slot />
          <footer class="row">
            <slot name="footer" :close="close" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  padding: 1rem;
  background: rgb(10 12 24 / 55%);
}

.dialog {
  width: min(28rem, 100%);
}

.dialog:focus {
  outline: none;
}

.dialog__header {
  justify-content: space-between;
}

.dialog__header h2 {
  margin: 0;
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-active .dialog,
.modal-leave-active .dialog {
  transition: transform 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .dialog,
.modal-leave-to .dialog {
  transform: translateY(12px) scale(0.98);
}
</style>
