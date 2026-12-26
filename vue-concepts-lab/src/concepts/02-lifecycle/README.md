# 02 · Ciclo de vida y limpieza

**Qué demuestra:** qué hook usar para cada momento, cómo se resuelven los template refs y por qué cada recurso abierto en `onMounted` se cierra en `onUnmounted`.

| Archivo              | Rol                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------- |
| `LifecycleProbe.vue` | Registra cada hook como un evento tipado (`defineEmits`), abre un `setInterval` y lo limpia       |
| `Demo.vue`           | Monta/desmonta el hijo, con o sin `<KeepAlive>`                                                   |
| `lifecycle.spec.ts`  | Orden de hooks, template ref resuelto, timers con `vi.useFakeTimers()` y verificación de limpieza |

**Probalo:** activá `KeepAlive`, desmontá y volvé a montar: el contador conserva su valor y verás `onDeactivated` / `onActivated` en vez de unmount.
