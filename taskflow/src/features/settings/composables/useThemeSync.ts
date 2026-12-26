import { computed, ref, watchEffect } from 'vue'
import { useEventListener } from '@/shared/composables/useEventListener'
import { resolveTheme } from '../domain/theme'
import { useSettingsStore } from '../stores/useSettingsStore'

const DARK_QUERY = '(prefers-color-scheme: dark)'

/**
 * Aplica el tema elegido al documento: `<html data-theme="dark" style="color-scheme: dark">`.
 * Con «Automático» sigue al sistema operativo en vivo (si lo cambiás, la app se actualiza sola).
 *
 * Se llama una sola vez, desde el componente raíz. El `root` es inyectable para poder testearlo.
 */
export function useThemeSync(root: HTMLElement = document.documentElement) {
  const settings = useSettingsStore()

  // jsdom (y algunos entornos viejos) no tienen `matchMedia`: ahí «automático» equivale a claro.
  const media = typeof window.matchMedia === 'function' ? window.matchMedia(DARK_QUERY) : null
  const systemPrefersDark = ref(media?.matches ?? false)

  useEventListener<MediaQueryListEvent>(media, 'change', (event) => {
    systemPrefersDark.value = event.matches
  })

  const resolved = computed(() => resolveTheme(settings.theme, systemPrefersDark.value))

  watchEffect(() => {
    root.dataset.theme = resolved.value
    root.style.colorScheme = resolved.value
  })

  return { resolved }
}
