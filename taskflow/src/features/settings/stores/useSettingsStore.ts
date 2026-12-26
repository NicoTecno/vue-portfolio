import { defineStore } from 'pinia'
import { ref } from 'vue'
import { config } from '@/core/config'
import type { ThemePreference } from '../domain/theme'

/**
 * Preferencias de la interfaz. Se persisten con el plugin de la app (opción `persist`),
 * así el tema elegido sobrevive a un reload.
 */
export const useSettingsStore = defineStore(
  'settings',
  () => {
    const theme = ref<ThemePreference>('system')

    function setTheme(value: ThemePreference): void {
      theme.value = value
    }

    return { theme, setTheme }
  },
  { persist: { key: config.storageKeys.ui, pick: ['theme'] } },
)
