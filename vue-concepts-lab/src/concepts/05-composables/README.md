# 05 · Composables reutilizables

**Qué demuestra:** cómo extraer lógica con estado a funciones `use*` que aceptan argumentos reactivos, se limpian solas y se testean sin UI.

| Archivo                | Rol                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------- |
| `useToggle.ts`         | Lo mínimo: estado + acción, devuelve tupla                                                  |
| `useDebouncedValue.ts` | `MaybeRefOrGetter` + `toValue`, timer limpiado con `onScopeDispose`                         |
| `useEventListener.ts`  | Listener con auto-limpieza; acepta un template ref como target (`flush: 'post'`)            |
| `useAsyncData.ts`      | Cancelación con `AbortController` y descarte de respuestas obsoletas (race conditions)      |
| `useLocalStorage.ts`   | Persistencia con JSON tolerante a fallos y sync entre pestañas (compone `useEventListener`) |
| `fakeApi.ts`           | API simulada con latencia y `AbortSignal`                                                   |
| `composables.spec.ts`  | Todo testeado con `withSetup` (src/testing) y promesas controlables con `deferred()`        |

**Probalo:** escribí rápido en el buscador: el término "enviado" solo cambia cuando dejás de tipear, y nunca se muestra una respuesta vieja sobre una nueva.
