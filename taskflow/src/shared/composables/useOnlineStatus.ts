import { computed, ref, type ComputedRef } from 'vue'
import { useEventListener } from './useEventListener'

/** `true` mientras el navegador reporta conexión. Reacciona a los eventos `online` / `offline`. */
export function useOnlineStatus(): ComputedRef<boolean> {
  const online = ref(typeof navigator === 'undefined' ? true : navigator.onLine)
  const target = typeof window === 'undefined' ? undefined : window

  useEventListener(target, 'online', () => {
    online.value = true
  })
  useEventListener(target, 'offline', () => {
    online.value = false
  })

  return computed(() => online.value)
}
