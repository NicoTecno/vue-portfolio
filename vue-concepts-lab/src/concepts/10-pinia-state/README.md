# 10 · Estado global con Pinia

**Qué demuestra:** cuándo y cómo mover estado fuera de los componentes, y las dos formas de definir un store.

| Archivo               | Rol                                                                          |
| --------------------- | ---------------------------------------------------------------------------- |
| `stores.ts`           | `useCatalogStore` (options) y `useCartStore` (setup) que depende del primero |
| `Demo.vue`            | `storeToRefs`, `$onAction` (con `after`/`onError`) y `$subscribe`            |
| `pinia-state.spec.ts` | Tests sin componentes: `setActivePinia(createPinia())` en cada test          |

Pinia se instala una sola vez en `src/main.ts` (`app.use(createPinia())`).

**Probalo:** aplicá el descuento al catálogo con productos en el carrito: el total cambia solo.

**Regla práctica:** estado local → `ref` en el componente; compartido por un subárbol → provide/inject (concepto 06); compartido por la app o persistente → store.
