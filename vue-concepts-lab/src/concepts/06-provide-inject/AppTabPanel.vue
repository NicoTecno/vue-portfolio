<script setup lang="ts">
import { computed } from 'vue'
import { panelDomId, tabDomId, useTabsContext } from './tabsContext'

const { id } = defineProps<{ id: string }>()

const tabs = useTabsContext('AppTabPanel')
const selected = computed(() => tabs.activeId.value === id)
</script>

<template>
  <!-- v-show conserva el estado interno del panel al cambiar de pestaña; con v-if se reiniciaría. -->
  <div
    v-show="selected"
    :id="panelDomId(tabs.baseId, id)"
    role="tabpanel"
    tabindex="0"
    :aria-labelledby="tabDomId(tabs.baseId, id)"
  >
    <slot />
  </div>
</template>
