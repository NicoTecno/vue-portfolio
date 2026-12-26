<script setup lang="ts">
import { computed, provide, useId, useTemplateRef } from 'vue'
import { tabsKey } from './tabsContext'

// El estado vive acá y se expone al padre con v-model.
const activeId = defineModel<string>({ required: true })
const baseId = useId()
const listEl = useTemplateRef<HTMLElement>('tablist')

provide(tabsKey, {
  activeId: computed(() => activeId.value),
  select: (id) => {
    activeId.value = id
  },
  baseId,
})

// Navegación por teclado del patrón WAI-ARIA "Tabs": ← → Home End.
function onKeydown(event: KeyboardEvent) {
  const tabs = Array.from(listEl.value?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])
  const current = tabs.findIndex((tab) => tab === document.activeElement)
  if (current === -1) return

  let nextIndex: number | null = null
  if (event.key === 'ArrowRight') nextIndex = (current + 1) % tabs.length
  if (event.key === 'ArrowLeft') nextIndex = (current - 1 + tabs.length) % tabs.length
  if (event.key === 'Home') nextIndex = 0
  if (event.key === 'End') nextIndex = tabs.length - 1
  if (nextIndex === null) return

  event.preventDefault()
  const next = tabs[nextIndex]
  next?.focus()
  next?.click()
}
</script>

<template>
  <div>
    <div ref="tablist" class="tabs__list" role="tablist" @keydown="onKeydown">
      <slot name="tabs" />
    </div>
    <slot />
  </div>
</template>

<style scoped>
.tabs__list {
  display: flex;
  gap: 0.25rem;
  margin-bottom: 0.75rem;
  border-bottom: 1px solid var(--border);
}
</style>
