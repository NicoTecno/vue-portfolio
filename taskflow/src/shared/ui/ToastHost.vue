<script setup lang="ts">
import { useToast } from '../toast'
import BaseIcon, { type IconName } from './BaseIcon'

const toast = useToast()

const ICON_BY_KIND: Record<'info' | 'success' | 'error', IconName> = {
  info: 'alert',
  success: 'check',
  error: 'alert',
}
</script>

<template>
  <Teleport to="body">
    <!-- Región "live" persistente: los lectores de pantalla anuncian cada toast que se agrega. -->
    <div class="toast-host" role="status" aria-live="polite">
      <TransitionGroup name="toast" tag="ul" class="toast-list">
        <li
          v-for="item in toast.toasts"
          :key="item.id"
          class="toast"
          :class="`toast--${item.kind}`"
        >
          <BaseIcon :name="ICON_BY_KIND[item.kind]" />
          <p class="toast__message">{{ item.message }}</p>
          <button
            type="button"
            class="toast__close"
            aria-label="Cerrar notificación"
            @click="toast.dismiss(item.id)"
          >
            <BaseIcon name="x" :size="16" />
          </button>
        </li>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-host {
  position: fixed;
  right: var(--space-4);
  bottom: var(--space-4);
  z-index: var(--z-toast);
  width: min(24rem, calc(100vw - 2rem));
  pointer-events: none;
}

.toast-list {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: 0;
  margin: 0;
  list-style: none;
}

.toast {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-3) var(--space-3) var(--space-4);
  pointer-events: auto;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-left-width: 4px;
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
}

.toast--info {
  border-left-color: var(--color-info);
}

.toast--success {
  border-left-color: var(--color-success);
}

.toast--error {
  border-left-color: var(--color-danger);
}

.toast__message {
  flex: 1;
  margin: 0;
  overflow-wrap: anywhere;
}

.toast__close {
  display: grid;
  place-items: center;
  padding: 0.15rem;
  color: var(--color-text-muted);
  background: transparent;
  border: 0;
  border-radius: var(--radius-sm);
  cursor: pointer;
}

.toast__close:hover {
  color: var(--color-text);
}

.toast__close:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.toast-leave-active {
  position: absolute;
  width: 100%;
}

.toast-move {
  transition: transform 0.2s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>
