# Ruta de estudio

Cómo leer TaskFlow para **aprender Vue de verdad** y poder explicarlo en una entrevista. No se lee de arriba hacia abajo: se lee **en capas**, de lo que no depende de nada a lo que lo integra todo. Tiempo estimado: 8–10 horas en 5 o 6 sesiones, con los ejercicios.

## Antes de empezar

1. Recorré el [laboratorio](../../vue-concepts-lab), al menos los conceptos 01 a 06. TaskFlow da por sabido lo básico.
2. Corré TaskFlow y usalo diez minutos (README → «Probalo en un minuto»). Es mucho más fácil leer código de algo que ya viste funcionar.
3. Dejá abierto el diagrama de capas de [`architecture.md`](architecture.md#2-capas-y-regla-de-dependencias). En cada archivo que leas, preguntate: _¿en qué capa está y de quién depende?_

Rutas relativas a `src/`.

## Las sesiones

### 1. La estructura (1 h)

Leé: `main.ts` → `app/createApp.ts` → `app/router/routes.ts` y `guards.ts` → `eslint.config.js` → `features/boards/index.ts`.

> **Respondé:** ¿qué pasa, en orden, desde que carga la página hasta que se ve el login (sin sesión) o los tableros (con una sesión guardada)?
> _Pista:_ `loadBackend()` → `createTaskFlowApp()` → navegación inicial con el guard y `ensureSession()` → `router.isReady()` → `mount`.

### 2. El dominio puro y sus tests (1 h)

Leé: `features/boards/domain/columns.ts` y `columns.spec.ts`; `taskPatch.ts` y su spec; `filters.ts`; `features/auth/domain/permissions.ts` y `redirect.ts`.

Qué buscar: funciones sin Vue; **inmutabilidad**; devolver **la misma referencia** cuando no hay nada que hacer; tests que no necesitan montar nada.

> **Respondé:** ¿por qué `moveTask` recibe un índice «sin contar la tarjeta que se mueve»? ¿Qué problema evita al arrastrar hacia abajo en la misma columna?

### 3. Datos: HTTP, stores y optimismo (1,5 h)

Leé, en este orden: `core/http/client.ts` y `errors.ts` → `features/*/api/*.ts` → `shared/composables/useLoadable.ts` → `features/auth/stores/useAuthStore.ts` → `features/boards/stores/useBoardsStore.ts` → `useBoardStore.ts` y `useBoardStore.spec.ts` → por arriba, `mocks/server.ts` y `mocks/server.spec.ts`.

> **Respondé:** dibujá, sin mirar, el diagrama de secuencia de una tarjeta que se mueve y el servidor responde 500. Después compará con [`architecture.md` §6](architecture.md#6-escrituras-optimistas).

### 4. Composables y UI compartida (1,5 h)

Leé: `shared/composables/*` → `shared/ui/BaseInput.vue`, `BaseModal.vue`, `DataTable.vue`, `ErrorBoundary.vue`, `ToastHost.vue`, `BaseIcon.ts` → `shared/directives/index.ts`.

> **Respondé:** ¿qué diferencia hay entre el `defineModel` de `BaseInput.vue` y el `computed` escribible de `features/boards/views/TaskModalView.vue` para `v-model:open`? ¿Por qué el segundo no podría ser un `defineModel`?

### 5. Las pantallas (1,5 h)

Leé: `features/boards/views/BoardView.vue` → `components/BoardColumn.vue`, `TaskCard.vue`, `QuickAddTask.vue` → `composables/useBoardDnd.ts`, `useBoardFilters.ts`, `useBoardActions.ts` → `views/TaskModalView.vue` y `BoardsListView.vue` → `app/layouts/AppLayout.vue`.

> **Respondé:** si la persona escribe en el buscador, ¿cuántas navegaciones se producen? ¿Qué pasa si aprieta «atrás» después de visitar otra pantalla con filtros activos?

### 6. Los tests (1 h)

Leé: `testing/backend.ts`, `testing/app.ts`, `testing/dom.ts` → tres tests completos de `app/app.spec.ts` → `shared/ui/BaseModal.spec.ts`.

> **Respondé:** ¿cómo se simula «recargar la página» en un test? ¿Por qué se espera con `eventually` y no con `setTimeout`?

## Rompelo para entender

Cada ejercicio cambia algo a propósito y te pide **predecir** qué va a pasar antes de correrlo. Hacelos en una rama.

1. **Rompé una frontera.** En `features/team/views/TeamView.vue` importá `@/features/boards/stores/useBoardStore`. Corré `npm run lint:check`: ¿qué dice el mensaje y por qué existe esa regla?
2. **Que el compilador te guíe.** Sumá `'urgent'` a `TASK_PRIORITIES` (`features/boards/domain/types.ts`) y corré `npm run type-check`. ¿Qué lugares te obliga a completar? ¿Y la regla del servidor simulado que valida la prioridad?
3. **Mutá un `shallowRef`.** En `useBoardStore.move`, en lugar de reemplazar `columns.value`, intentá mutar un array por dentro (TypeScript te frena antes: son `readonly`; saltealo con un cast). ¿Qué ve la interfaz y por qué? Después cambiá `shallowRef` por `ref` y repetí.
4. **Sacale el seguro al rollback.** En `useBoardStore.move`, hacé que el `catch` revierta siempre, sin verificar `stillThere`. Corré `npm test`: ¿qué escenarios fallan? ¿Qué bug de producto describe cada nombre de test?
5. **Seguí un 401.** En _Ajustes_ usá «Vencer la sesión» y hacé una acción. Recorré el camino en el código: `core/http/client.ts` → `onUnauthorized` en `app/createApp.ts` → `router.replace` con `redirect` → `LoginView` → `safeRedirectPath`. ¿Dónde se olvidan los datos de la persona?
6. **Sumá un permiso** (`task:delete`) siguiendo [`architecture.md` §14](architecture.md#14-cómo-extender). ¿Cuántos archivos tocás y cuáles te obliga a tocar el compilador?
7. **Reemplazá `window.confirm`** (`shared/utils/confirm.ts`) por un diálogo propio con `BaseModal`. Desafío: un guard (`onBeforeRouteLeave`) puede devolver una promesa; ¿cómo hacés que espere la respuesta de tu diálogo?
8. **Sumá i18n** con el plugin del concepto 07 del laboratorio (`vue-concepts-lab/src/concepts/07-directives-and-plugins/i18n.ts`): ¿dónde lo instalarías para que las features no dependan de `app`?
9. **Conectá un backend real.** Levantá un servidor mínimo (Express, Fastify o Hono) con tres endpoints de la tabla del [README](../README.md#conectar-una-api-real) (`/auth/login`, `/auth/me`, `/boards`) y apuntá la app con `VITE_ENABLE_MOCKS=false`. ¿Qué falla primero y qué te dice eso sobre el contrato?
10. **Escribí el test que falta.** Elegí un flujo sin test de integración (revisá `app/app.spec.ts` primero; por ejemplo, eliminar una tarjeta desde su modal) y escribilo con `bootApp` y `signIn`.

## Preguntas de entrevista (con dónde está la respuesta en el código)

1. **¿Cómo organizaste el proyecto y cómo evitás que se desordene?** Features cerradas con API pública (`index.ts`) y capas que apuntan hacia adentro; las fronteras las verifica ESLint (`no-restricted-imports`), así que romperlas falla el CI. → `eslint.config.js`, ADR-001.
2. **¿Por qué `shallowRef` y estado inmutable en el store del tablero?** Cada cambio reemplaza la referencia; Vue no proxifica cientos de tarjetas y detecta el cambio por identidad. Las funciones de dominio clonan solo lo que cambia. → `useBoardStore.ts`, `domain/columns.ts`.
3. **Explicá cómo manejás una actualización optimista que falla.** Se aplica al instante, se envía y, si falla, se aplica la operación **inversa sobre el estado actual** (no una foto vieja), verificando que el estado siga siendo el optimista. El store revierte y relanza; la interfaz avisa. → ADR-003, `useBoardStore.move`, `taskPatch.ts`.
4. **¿Cómo evitás que una respuesta vieja pise a una nueva?** Cada `run()` cancela el anterior con `AbortController` y descarta el resultado de cargas reemplazadas. → `useLoadable.ts` y su spec.
5. **¿Cómo protegés las rutas? ¿Alcanza con ocultar el enlace?** No alcanza. `meta` + guard global en el router, y el servidor valida el mismo permiso (403) con la misma función `can()`. → `app/router/guards.ts`, `features/auth/domain/permissions.ts`.
6. **¿Por qué el modal de una tarjeta es una ruta?** URL compartible, «atrás» y recarga funcionan; el tablero queda montado detrás (ruta hija en el `<RouterView>` de `BoardView`); `onBeforeRouteLeave` protege los cambios sin guardar. → `features/boards/routes.ts`, `TaskModalView.vue`.
7. **¿Cómo hacés accesible el arrastrar y soltar?** El arrastre es solo una alternativa de mouse; los botones de mover usan la misma lógica pura, devuelven el foco al botón y anuncian la nueva posición en una región `aria-live`. → `useBoardDnd.ts`, `TaskCard.vue`, `BoardView.vue`, ADR-007.
8. **¿Cuándo una directiva, cuándo un composable y cuándo un componente?** Directiva: tocar el DOM de un elemento concreto (`v-click-outside`). Composable: lógica reutilizable con estado. Componente: algo con plantilla propia. → `shared/directives/index.ts`.
9. **¿Qué es la desestructuración reactiva de props de Vue 3.5 y cuál es su trampa?** `const { boardId } = defineProps<…>()` sigue siendo reactivo porque el compilador lo reescribe a `props.boardId`; pero no se puede pasar `boardId` directamente a `watch`/`toRef`: hay que pasar un getter. → `BoardView.vue` (`watch(() => boardId, …)`).
10. **¿Para qué sirve `storeToRefs`?** Desestructurar un store pierde la reactividad del estado y los _getters_; `storeToRefs` los convierte en refs (las acciones se desestructuran directo). → `BoardView.vue`.
11. **¿Cómo testeás sin un backend real?** Un servidor simulado detrás de la interfaz de `fetch`, con tests de contrato, y un backend hermético para los tests (storage en memoria, latencia 0). El cliente HTTP real corre igual en la demo, en los tests y contra una API. → `mocks/server.ts`, `testing/backend.ts`, ADR-008.
12. **¿Cómo evitás el parpadeo del tema oscuro?** Un script en línea en `index.html` aplica `data-theme` antes del primer pintado; después `useThemeSync` lo mantiene y sigue las preferencias del sistema. → `index.html`, `useThemeSync.ts`, ADR-011.
13. **¿Cómo se mantiene la sesión y qué pasa si el token venció?** El plugin de persistencia guarda `token` y `user`; `ensureSession()` los valida una vez por carga; ante un 401 el cliente dispara `onUnauthorized`, que limpia la sesión, avisa y redirige al login recordando la ruta; un watcher global olvida los datos de la persona. → `useAuthStore.ts`, `createApp.ts`, `app/session.ts`.
14. **¿Qué mejorarías?** Versionado (`ETag`/`If-Match`) para escrituras concurrentes, cookie `HttpOnly` para la sesión, E2E con Playwright, una auditoría de accesibilidad con herramientas automáticas y lectores de pantalla reales, y medir antes de virtualizar. → [Límites conocidos](decisions.md#límites-conocidos).

## Pitch de 30 segundos

> «TaskFlow es un tablero Kanban en Vue 3 y TypeScript que armé para mostrar cómo se estructura una aplicación real: features cerradas con fronteras que impone ESLint, estado en Pinia, rutas con guards y el detalle de la tarjeta como ruta, y actualizaciones optimistas con _rollback_. Corre sin backend porque trae un servidor simulado detrás de `fetch`, con tests de contrato, y eso permitió más de 240 tests, incluidos de integración sobre la app completa. Cuidé la accesibilidad —alternativa por teclado al arrastre, foco y anuncios— y documenté cada decisión como un ADR, incluidos los límites que conozco.»

## Antes de presentarlo

Un proyecto de portfolio vale por lo que **podés explicar y modificar en vivo**, no por lo que contiene. Antes de mostrarlo:

- Explicá cada sesión de arriba con tus palabras, sin mirar el código. Lo que no puedas explicar es lo que te falta estudiar.
- Hacé al menos tres de los ejercicios de «Rompelo para entender» y quedate con la historia de uno.
- Si te preguntan cómo lo construiste, contá la verdad: qué hiciste vos, qué herramientas usaste y qué entendés de cada parte. Una respuesta honesta y bien fundamentada se sostiene mejor que una exagerada.
