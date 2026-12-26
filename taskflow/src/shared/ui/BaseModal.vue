<script setup lang="ts">
import { useId, useTemplateRef, watchEffect } from 'vue'
import { useFocusTrap } from '../composables/useFocusTrap'
import BaseIcon from './BaseIcon'

const {
  title,
  size = 'md',
  closeLabel = 'Cerrar',
} = defineProps<{
  title: string
  size?: 'sm' | 'md' | 'lg'
  closeLabel?: string
}>()

/**
 * `v-model:open`. Cerrar (Esc, clic afuera, ✕) solo PIDE el cierre escribiendo `false`;
 * quien lo usa decide si corresponde. Así un modal manejado por una ruta puede vetar
 * el cierre (p. ej. cambios sin guardar) usando un computed con `set`.
 */
const open = defineModel<boolean>('open', { default: false })

defineSlots<{
  default(): unknown
  footer?(): unknown
}>()

const titleId = useId()
const dialog = useTemplateRef<HTMLElement>('dialog-element')
const trap = useFocusTrap(dialog, open)

function close() {
  open.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.stopPropagation()
    close()
    return
  }
  trap.onKeydown(event)
}

// Bloquea el scroll del fondo mientras está abierto. El cleanup de watchEffect restaura el valor
// al cerrar y también si el componente se destruye con el modal abierto.
watchEffect((onCleanup) => {
  if (!open.value) return
  const previous = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  onCleanup(() => {
    document.body.style.overflow = previous
  })
})
</script>

<template>
  <!-- El markup se renderiza en <body>, pero sigue siendo hijo lógico de este componente. -->
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="modal-backdrop" @mousedown.self="close">
        <div
          ref="dialog-element"
          class="modal"
          :class="`modal--${size}`"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          tabindex="-1"
          @keydown="onKeydown"
        >
          <header class="modal__header">
            <h2 :id="titleId" class="modal__title">{{ title }}</h2>
            <button type="button" class="modal__close" :aria-label="closeLabel" @click="close">
              <BaseIcon name="x" />
            </button>
          </header>

          <div class="modal__body">
            <slot />
          </div>

          <footer v-if="$slots.footer" class="modal__footer">
            <slot name="footer" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  display: grid;
  place-items: center;
  padding: var(--space-4);
  overflow-y: auto;
  background: var(--color-overlay);
}

.modal {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-height: min(90vh, 52rem);
  background: var(--color-surface);
  color: var(--color-text);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
}

.modal:focus {
  outline: none;
}

.modal--sm {
  max-width: 26rem;
}

.modal--md {
  max-width: 36rem;
}

.modal--lg {
  max-width: 52rem;
}

.modal__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-5) var(--space-3);
}

.modal__title {
  margin: 0;
  font-size: 1.15rem;
}

.modal__close {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  color: var(--color-text-muted);
  background: transparent;
  border: 0;
  border-radius: var(--radius-sm);
  cursor: pointer;
}

.modal__close:hover {
  color: var(--color-text);
  background: var(--color-surface-muted);
}

.modal__close:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.modal__body {
  padding: 0 var(--space-5) var(--space-4);
  overflow-y: auto;
}

.modal__footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-5) var(--space-4);
  border-top: 1px solid var(--color-border);
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.18s ease;
}

.modal-enter-active .modal,
.modal-leave-active .modal {
  transition: transform 0.18s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .modal,
.modal-leave-to .modal {
  transform: translateY(10px) scale(0.98);
}
</style>
