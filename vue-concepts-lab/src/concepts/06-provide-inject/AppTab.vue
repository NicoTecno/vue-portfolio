<script setup lang="ts">
import { computed } from 'vue'
import { panelDomId, tabDomId, useTabsContext } from './tabsContext'

const { id } = defineProps<{ id: string }>()

const tabs = useTabsContext('AppTab')
const selected = computed(() => tabs.activeId.value === id)
</script>

<template>
  <button
    :id="tabDomId(tabs.baseId, id)"
    type="button"
    role="tab"
    class="tab"
    :class="{ 'is-active': selected }"
    :aria-selected="selected"
    :aria-controls="panelDomId(tabs.baseId, id)"
    :tabindex="selected ? 0 : -1"
    @click="tabs.select(id)"
  >
    <slot />
  </button>
</template>

<style scoped>
.tab {
  padding: 0.5rem 0.9rem;
  font: inherit;
  color: var(--muted);
  cursor: pointer;
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
}

.tab.is-active {
  color: var(--text);
  border-bottom-color: var(--primary);
}

.tab:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: -2px;
}
</style>
