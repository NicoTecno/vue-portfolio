# 01 · Sistema de reactividad

**Qué demuestra:** el modelo mental de Vue 3 — dependencias rastreadas con Proxies, `computed` cacheados, watchers agrupados y DOM actualizado de forma asíncrona.

| Archivo              | Rol                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------- |
| `cart.ts`            | Lógica pura (`reactive` + `toRefs` + `computed`) separada de la UI, así se testea sin montar nada |
| `Demo.vue`           | Cuatro mini-experimentos interactivos                                                             |
| `reactivity.spec.ts` | Cacheo de computed, desestructuración, batching, `watchEffect`, `onWatcherCleanup`                |

**Probalo:** en la demo, hacé clic en "Leer subtotal 3 veces" sin cambiar nada (0 ejecuciones) y después cambiando una cantidad (1 ejecución).

**Para profundizar:** `effectScope`, `shallowRef` (ver concepto 14) y `flush: 'post'` (ver `useEventListener` en el concepto 05).
