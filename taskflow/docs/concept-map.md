# Mapa de conceptos

Cada uno de los 14 conceptos del [Vue Concepts Lab](../../vue-concepts-lab) aparece acá aplicado en una aplicación real. Sirve en los dos sentidos: _«ya entendí el concepto, ¿dónde se usa de verdad?»_ y _«estoy mirando este archivo, ¿qué concepto es?»_.

Las rutas son relativas a `src/`. Al final: lo que TaskFlow suma **más allá del laboratorio** y lo que **no usa a propósito** (saber cuándo _no_ usar algo también es parte de entender un framework).

| #   | Concepto                                                          | Dónde verlo primero                                    |
| --- | ----------------------------------------------------------------- | ------------------------------------------------------ |
| 01  | [Reactividad](#01-reactividad)                                    | `features/boards/stores/useBoardStore.ts`              |
| 02  | [Ciclo de vida y limpieza](#02-ciclo-de-vida-y-limpieza)          | `shared/composables/useRefreshOnActivated.ts`          |
| 03  | [Props, eventos y v-model](#03-props-eventos-y-v-model)           | `shared/ui/BaseInput.vue`                              |
| 04  | [Slots y genéricos](#04-slots-con-scope-y-genéricos)              | `shared/ui/DataTable.vue`                              |
| 05  | [Composables](#05-composables)                                    | `shared/composables/useLoadable.ts`                    |
| 06  | [Provide / inject](#06-provide--inject)                           | `shared/composables/injectStrict.ts`                   |
| 07  | [Directivas y plugins](#07-directivas-y-plugins)                  | `shared/directives/index.ts`, `app/plugins/persist.ts` |
| 08  | [Teleport y transiciones](#08-teleport-y-transiciones)            | `shared/ui/BaseModal.vue`                              |
| 09  | [Async y error boundaries](#09-async-suspense-y-error-boundaries) | `shared/ui/ErrorBoundary.vue`                          |
| 10  | [Pinia](#10-pinia)                                                | `features/boards/stores/`                              |
| 11  | [Router: la URL como estado](#11-vue-router-la-url-como-estado)   | `features/boards/composables/useBoardFilters.ts`       |
| 12  | [Formularios y validación](#12-formularios-y-validación)          | `shared/composables/useForm.ts`                        |
| 13  | [Render functions](#13-render-functions)                          | `shared/ui/BaseIcon.ts`                                |
| 14  | [Performance](#14-performance)                                    | `features/boards/domain/columns.ts`                    |

## 01 Reactividad

- **`computed` como estado derivado**: `features/boards/stores/useBoardStore.ts` (`columnsWithTasks`, `isSaving`), `features/boards/views/BoardView.vue` (`visibleColumns`, `canReorder`, `notFound`), `features/auth/stores/useAuthStore.ts` (`isAuthenticated`, `role`). Lo derivado no se guarda: se calcula y Vue lo cachea.
- **`computed` con setter** (un `v-model` sobre la URL): `shared/composables/useRouteQuery.ts` y la prioridad en `features/boards/composables/useBoardFilters.ts`.
- **`watch` sobre un getter de prop, con `immediate`**: `features/boards/views/BoardView.vue` (`watch(() => boardId, …)`). Con _reactive props destructure_ (Vue 3.5) `boardId` es una variable normal en el código fuente: hay que pasar el **getter**, no el identificador, o el `watch` no se entera de los cambios.
- **`watchEffect`**: `features/settings/composables/useThemeSync.ts` (aplica el tema al `<html>`), `shared/ui/BaseModal.vue` (bloqueo del scroll).
- **`effectScope`**: `app/createApp.ts`. Un watcher de nivel aplicación (olvidar los datos al terminar la sesión) con su propio ciclo de vida: se crea fuera de cualquier componente y se detiene con `app.onUnmount`.

## 02 Ciclo de vida y limpieza

- **`onMounted` para las cargas iniciales**: `features/boards/views/BoardsListView.vue`, `features/boards/views/BoardView.vue`, `features/team/views/TeamView.vue`.
- **`onActivated` + `KeepAlive`**: `shared/composables/useRefreshOnActivated.ts` revalida al volver a mostrar el componente y **omite la primera activación** (`onActivated` también corre en el primer montaje, cuando ya se está cargando). Se usa en `BoardsListView.vue`; el `<KeepAlive include="BoardsListView">` está en `app/layouts/AppLayout.vue`.
- **`useTemplateRef`** para foco y mediciones: `shared/ui/BaseInput.vue`, `shared/ui/BaseModal.vue`, `app/layouts/AppLayout.vue` (foco a `<main>`), `features/boards/components/QuickAddTask.vue`, `features/boards/components/TaskForm.vue`, `features/boards/views/BoardView.vue` (devolver el foco al botón de mover).
- **Limpieza**: `onScopeDispose` en `useDebouncedValue`, `useEventListener`, `useLoadable` y `useFocusTrap` (todos en `shared/composables/`); funciona dentro de un componente y dentro de cualquier `effectScope`. `app.onUnmount` en `app/createApp.ts`.

## 03 Props, eventos y v-model

- **Props con _reactive destructure_**: `features/boards/views/BoardView.vue` y `features/boards/components/QuickAddTask.vue` (`const { boardId } = defineProps<…>()`).
- **`defineEmits` con sintaxis de tuplas** (nombre y tipo de cada argumento): `features/boards/components/TaskCard.vue` (`move: [direction: MoveDirection]`).
- **`defineModel`**: `shared/ui/BaseInput.vue`, `BaseSelect.vue`, `BaseCheckbox.vue`, `BaseModal.vue` (`v-model:open`), `features/boards/components/BoardFilters.vue`, `CreateBoardModal.vue`.
- **`v-model:open` con un `computed` escribible**: `features/boards/views/TaskModalView.vue`. El modal _pide_ cerrarse (Esc, clic afuera, ✕) y la vista decide, así una ruta puede **vetar** el cierre si hay cambios sin guardar.
- **`inheritAttrs: false` + `v-bind="$attrs"` + `defineOptions`**: `BaseInput.vue`, `BaseSelect.vue`, `BaseCheckbox.vue`. Los atributos (`placeholder`, `maxlength`, `autocomplete`…) van al `<input>`, no al contenedor.
- **`defineExpose`**: `BaseInput.vue` (`focus()`) y `features/boards/components/TaskForm.vue` (`isDirty()`, que consulta `TaskModalView.vue`).

## 04 Slots con scope y genéricos

- **Componentes genéricos con `generic=`**: `shared/ui/DataTable.vue` (`T extends { id: string }`; el slot `cell` recibe `row: T` correctamente tipado; lo usa `features/team/views/TeamView.vue`) y `shared/ui/BaseSelect.vue` (`T extends string | number`: el `v-model` y las `options` comparten el tipo).
- **`defineSlots`**: `shared/ui/EmptyState.vue`, `ErrorBoundary.vue` (slot con scope `fallback`: recibe `error` y `reset`), `BaseModal.vue`, `DataTable.vue`.

## 05 Composables

- **En `shared/composables/`**: `useLoadable` (carga asíncrona con cancelación), `useForm`/`useField`, `useDebouncedValue`, `useEventListener`, `useFocusTrap`, `useOnlineStatus`, `useRouteQuery`, `useRefreshOnActivated`, `injectStrict`.
- **De una feature** (conocen su dominio): `features/boards/composables/useBoardFilters.ts`, `useBoardActions.ts`, `useBoardDnd.ts`; `features/settings/composables/useThemeSync.ts`.
- **Técnicas**: `toValue` / `MaybeRefOrGetter` para aceptar valor, ref o getter (`useDebouncedValue`, `useEventListener`, `useFocusTrap`, `useBoardDnd`); `onScopeDispose` para limpiar; `AbortController` en `useLoadable`.
- **Núcleo sin Vue + envoltorio fino**: `createBoardDnd` (solo usa `ref`, se testea sin montar nada) y `provideBoardDnd` / `useBoardDnd` (lo conectan a provide/inject).
- **Cómo se testean**: `testing/withSetup.ts` monta un componente anfitrión mínimo; ver `shared/composables/*.spec.ts`.

## 06 Provide / inject

- **`injectStrict` + `InjectionKey`**: `shared/composables/injectStrict.ts` falla con un mensaje claro si falta el proveedor, en lugar de devolver `undefined` y romper lejos del problema.
- **Toasts**: la clave `ToastKey` (`shared/toast/createToast.ts`) la provee el plugin `app/plugins/toast.ts`.
- **Inversión de dependencias**: `SimulationKey` (`core/simulation.ts`) se provee en `app/createApp.ts` solo con backend simulado; la feature `settings` lo consume con `useSimulation()` sin conocer `mocks`.
- **Contexto de arrastre**: `provideBoardDnd` en `features/boards/views/BoardView.vue`; `useBoardDnd` en columnas y tarjetas.

## 07 Directivas y plugins

- **Directiva con ciclo de vida**: `shared/directives/index.ts` → `vClickOutside` (estado por elemento en un `WeakMap`; `updated` conserva siempre el handler más reciente; `unmounted` limpia el listener). Se usa en `features/boards/components/QuickAddTask.vue`: tocar fuera con el campo vacío cierra el formulario.
- **Cuándo directiva y cuándo composable**: la directiva es para tocar el DOM de un elemento concreto; si hace falta lógica reutilizable con estado, es un composable (comentario al inicio del archivo).
- **Plugins**: `app/plugins/toast.ts` (`app.use(toastPlugin, toast)` → `provide`) y `app/plugins/persist.ts` (**plugin de Pinia**: persistencia declarativa con `persist: { key, pick }`).
- **Aumentación de tipos**: `app/router/route-meta.d.ts` (`RouteMeta`) y `app/plugins/pinia-persist.d.ts` (`DefineStoreOptionsBase`): `permission` en `meta` solo acepta un `Permission` válido y un nombre inexistente en `pick` es un error de compilación.

## 08 Teleport y transiciones

- **`shared/ui/BaseModal.vue`**: `<Teleport to="body">` (escapa de `overflow`/`z-index` de los padres) + `<Transition>`; `role="dialog"`, `aria-modal`, trampa de foco (`useFocusTrap`), devolución del foco, `Escape`, bloqueo del scroll.
- **`shared/ui/ToastHost.vue`**: `<Teleport>` + `<TransitionGroup>` sobre una región `aria-live="polite"`.
- **Movimiento reducido**: `@media (prefers-reduced-motion)` en `app/styles/base.css`.

## 09 Async, Suspense y error boundaries

- **Error boundary**: `shared/ui/ErrorBoundary.vue` (`onErrorCaptured` que devuelve `false` para cortar la propagación; slot `fallback` con `reset`; se reinicia solo cuando cambia `reset-key`). Envuelve el `<RouterView>` en `app/layouts/AppLayout.vue`: un error de render en una pantalla no tumba el menú.
- **Carga diferida**: todas las vistas son `() => import(…)` (`features/*/routes.ts`, `app/router/routes.ts`), y `main.ts` importa el servidor simulado con `import()` dinámico. Es el equivalente, a nivel de ruta, de `defineAsyncComponent`.
- **Estados de carga explícitos** con `useLoadable` + `BaseSkeleton` (esqueletos), en vez de `<Suspense>` (ver más abajo).

## 10 Pinia

- **Stores estilo _setup_**: `useAuthStore`, `useBoardsStore`, `useBoardStore`, `useTeamStore`, `useSettingsStore` (en `features/*/stores/`).
- **`storeToRefs`** al desestructurar estado y _getters_ en las vistas (las acciones se desestructuran directo).
- **Plugin de persistencia** (`app/plugins/persist.ts`): hidrata con `$patch` y guarda con `$subscribe({ detached: true })`, para que la suscripción no muera con el componente que casualmente creó el store.
- **Sin `$reset`** (no existe en stores _setup_): cada store expone `clear()`, y `app/session.ts` los limpia a todos cuando termina la sesión.
- **`shallowRef` + estado inmutable** para el tablero abierto (concepto 14).
- **Tests con Pinia real** y backend hermético: `features/*/stores/*.spec.ts`.

## 11 Vue Router: la URL como estado

- **Estado en la query**: `shared/composables/useRouteQuery.ts` + `features/boards/composables/useBoardFilters.ts` (`?q=&priority=&assignee=`, con `replace` para no llenar el historial, _debounce_ y guarda contra el eco).
- **Guards de componente**: `onBeforeRouteLeave` y `onBeforeRouteUpdate` en `features/boards/views/TaskModalView.vue` (cambios sin guardar).
- **Guards globales** con `meta` tipado: `app/router/guards.ts`.
- **Ruta hija como modal**: `features/boards/routes.ts` (`board-task`), renderizada en el `<RouterView>` de `BoardView`.
- **Rutas por feature**, `props: true`, `scrollBehavior` y títulos de página: `features/*/routes.ts`, `app/router/routes.ts`, `app/router/index.ts`.

## 12 Formularios y validación

- **`useField` / `useForm`**: `shared/composables/useForm.ts` (el error solo se muestra tras interactuar con el campo; `dirty`, `reset`, validación del formulario completo).
- **Validadores puros y componibles**: `shared/utils/validators.ts` (`required`, `minLength`, `maxLength`, `emailFormat`, `runValidators`).
- **Formularios reales**: `features/auth/components/LoginForm.vue`, `features/boards/components/TaskForm.vue`, `features/boards/components/CreateBoardModal.vue`.
- **Campos accesibles**: `shared/ui/BaseInput.vue` (`useId` para la etiqueta, `aria-invalid`, `aria-describedby`, error con `role="alert"`).
- **Cliente y servidor**: las reglas del cliente ayudan, las del servidor deciden (`mocks/server.ts` responde 422 con los errores por campo). Nunca se confía solo en la validación del navegador.

## 13 Render functions

- **`shared/ui/BaseIcon.ts`**: componente **funcional** escrito con `h()`: dado un nombre, dibuja un `<svg>` con un único `path`. Es la herramienta justa cuando un componente es «una función de sus props» y no necesita estado ni plantilla.
- Es el único caso real en la app, a propósito: una render function que podría ser una plantilla es complejidad gratis. Los tests también usan `h()` para armar árboles de prueba (`shared/directives/directives.spec.ts`, `shared/ui/BaseModal.spec.ts`).

## 14 Performance

- **`shallowRef` + estado inmutable**: `features/boards/stores/useBoardStore.ts` (`columns`, `tasksById`) y las funciones puras de `features/boards/domain/columns.ts`, que clonan solo las columnas que cambian y devuelven **la misma referencia** cuando no hay nada que hacer.
- **División del bundle**: vistas diferidas, chunk de librerías (`manualChunks` en `vite.config.ts`) y servidor simulado aparte.
- **_Debounce_** de la búsqueda: `shared/composables/useDebouncedValue.ts`.
- **`KeepAlive`** para no rehacer ni volver a pintar la lista de tableros.
- **No usado a propósito**: `v-memo` y virtualización (ADR-009).

## Más allá del laboratorio

Cosas que el laboratorio no tiene y que hacen la diferencia en una aplicación real:

- **Actualizaciones optimistas con _rollback_** por operación inversa, a nivel de campo (`features/boards/domain/taskPatch.ts`, `features/boards/stores/useBoardStore.ts`).
- **Cliente HTTP** con errores tipados, cancelación, token y manejo global de 401 (`core/http/`) y **backend simulado detrás de `fetch`** con tests de contrato (`mocks/`).
- **Arquitectura por capas y por features** con fronteras verificadas por ESLint (`eslint.config.js`) y un **composition root** (`app/createApp.ts`).
- **Autenticación y autorización**: sesión persistida y validada una vez, guards con `meta` tipado, permisos por rol con una única fuente de verdad (`features/auth/domain/permissions.ts`) validados también en el servidor.
- **Accesibilidad de una SPA**: foco y anuncio al cambiar de pantalla, regiones `aria-live`, alternativa por teclado al arrastre, foco devuelto tras mover.
- **Temas** con tokens CSS y un script anti-parpadeo (`index.html`, `app/styles/tokens.css`, `features/settings/`).
- **Tests de integración** que levantan la app real (`app/app.spec.ts`, `testing/app.ts`) y un **CI** (`.github/workflows/ci.yml`, en la raíz del repositorio).

## Lo que no se usa, y por qué

| Característica               | Por qué no está en TaskFlow                                                                                                                                                                                                                                                   |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<Suspense>` / `async setup` | La documentación de Vue 3.5 lo marca como _experimental_, y solo cubre la **primera** carga: no recargas, ni reintentos, ni estados de error por pantalla. Los stores con `useLoadable` dan los cuatro estados (`idle/loading/success/error`) de forma explícita y testeable. |
| `defineAsyncComponent`       | La carga diferida por ruta cubre el caso de uso. Se justificaría para un componente pesado que no es una pantalla (un editor de texto, un gráfico).                                                                                                                           |
| `v-memo`                     | Las listas son de decenas de elementos; medir primero (ADR-009). Está demostrado en el concepto 14 del laboratorio.                                                                                                                                                           |
| Lista virtual                | Mismo motivo: un tablero no tiene miles de tarjetas por columna. Está en el laboratorio (`useVirtualList`).                                                                                                                                                                   |
| `onWatcherCleanup`           | La cancelación de requests ya la resuelve `AbortController` dentro de `useLoadable`, un único lugar para todos los casos.                                                                                                                                                     |
| Capa de i18n                 | La app está en un solo idioma. El plugin del concepto 07 muestra cómo se haría.                                                                                                                                                                                               |
