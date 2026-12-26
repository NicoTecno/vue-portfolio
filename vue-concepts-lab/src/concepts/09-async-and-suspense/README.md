# 09 · Componentes asíncronos, Suspense y error boundaries

**Qué demuestra:** los estados _cargando_ y _falló_ como parte de la UI, no como excepciones.

| Archivo                                  | Rol                                                                                  |
| ---------------------------------------- | ------------------------------------------------------------------------------------ |
| `asyncWidget.ts` + `statusComponents.ts` | `defineAsyncComponent` con `loadingComponent`, `errorComponent`, `delay` y `timeout` |
| `SlowWidget.vue`                         | El componente que se descarga en su propio chunk                                     |
| `UserCard.vue`                           | `await` en `<script setup>`: dependencia asíncrona que resuelve `<Suspense>`         |
| `ErrorBoundary.vue`                      | `onErrorCaptured` + `return false`, slot `#fallback` con `{ error, reset }`          |
| `fakeApi.ts`                             | Latencia y fallos simulados                                                          |
| `async-and-suspense.spec.ts`             | Timers falsos, Suspense con `h()` y errores lanzados desde `setup()`                 |

**Probalo:** tildá «Forzar error»: el fallo queda dentro del boundary y el resto de la página sigue interactiva.
