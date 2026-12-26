# Decisiones de arquitectura (ADR)

Un registro corto de las decisiones que más condicionan el proyecto: **qué problema había, qué se eligió, qué alternativas se descartaron y qué cuesta**. Si algo del código te parece raro, probablemente esté acá.

Formato: _Contexto → Decisión → Consecuencias → Alternativas_. Estado de todas: **aceptada**.

| ADR                                                                     | Decisión                                                   |
| ----------------------------------------------------------------------- | ---------------------------------------------------------- |
| [001](#adr-001-organizar-por-features-con-fronteras-en-eslint)          | Features cerradas con fronteras verificadas por ESLint     |
| [002](#adr-002-stores-de-pinia-estilo-setup)                            | Stores de Pinia estilo _setup_                             |
| [003](#adr-003-actualizaciones-optimistas-con-operación-inversa)        | Actualizaciones optimistas con operación inversa           |
| [004](#adr-004-cliente-http-singleton-con-fetch-inyectable)             | Cliente HTTP singleton con `fetch` inyectable              |
| [005](#adr-005-rutas-declaradas-por-cada-feature)                       | Rutas declaradas por cada feature                          |
| [006](#adr-006-filtros-del-tablero-en-la-url)                           | Filtros del tablero en la URL                              |
| [007](#adr-007-arrastrar-y-soltar-nativo--botones-accesibles)           | Arrastrar y soltar nativo + botones accesibles             |
| [008](#adr-008-servidor-simulado-detrás-de-fetch-con-tests-de-contrato) | Servidor simulado detrás de `fetch`, con tests de contrato |
| [009](#adr-009-sin-v-memo-ni-virtualización)                            | Sin `v-memo` ni virtualización                             |
| [010](#adr-010-nombres-de-usetemplateref)                               | Nombres de `useTemplateRef` distintos de las variables     |
| [011](#adr-011-tema-con-tokens-css-data-theme-y-script-anti-parpadeo)   | Tema con tokens CSS, `data-theme` y script anti-parpadeo   |
| [012](#adr-012-sesión-en-localstorage)                                  | Sesión en `localStorage`                                   |
| [013](#adr-013-persistencia-declarativa-con-un-plugin-de-pinia)         | Persistencia declarativa con un plugin de Pinia            |
| [014](#adr-014-un-único-composition-root)                               | Un único _composition root_                                |
| [015](#adr-015-tests-de-integración-sobre-la-app-real)                  | Tests de integración sobre la app real                     |

---

## ADR-001: Organizar por features, con fronteras en ESLint

**Contexto.** Con carpetas por tipo (`components/`, `stores/`, `views/`…) tocar una funcionalidad obliga a saltar entre seis carpetas, y nada impide que cualquier archivo importe a cualquier otro: el acoplamiento crece sin que nadie lo decida.

**Decisión.** `features/<nombre>/` agrupa todo lo de una funcionalidad y expone una API pública (`index.ts`). Capas: `app → features → shared → core`. Las reglas de dependencia las impone ESLint (`no-restricted-imports`): `core` y `shared` no importan features, `app` ni `mocks`; una feature no importa `app`, `mocks` ni las entrañas de otra feature (solo `@/features/<nombre>`).

**Consecuencias.** (+) Los cambios son locales; las dependencias entre features son explícitas y visibles en los `index.ts`; una feature se puede extraer a un paquete. (−) Lo transversal (olvidar los datos al cerrar sesión) necesita un hogar en la capa que conoce a todas: `app/session.ts`. (−) La regla ve imports con alias `@/`, no relativos entre features (ver [architecture.md](architecture.md#2-capas-y-regla-de-dependencias)).

**Alternativas.** Carpetas por tipo (no escala). Monorepo con un paquete por feature (más rígido y con mucho más _tooling_ del que justifica este tamaño).

## ADR-002: Stores de Pinia estilo _setup_

**Contexto.** Pinia permite stores de _opciones_ (`state/getters/actions`) y de _setup_ (una función).

**Decisión.** Todos los stores son _setup_: `ref` = estado, `computed` = _getters_, `function` = acciones. Exponen solo lo necesario. Como los stores _setup_ no tienen `$reset`, cada uno que guarda datos de la persona expone `clear()`.

**Consecuencias.** (+) Se pueden usar composables dentro del store (`useLoadable`), `shallowRef`, `watch`; el tipado se infiere. (+) Es el mismo modelo mental que un composable. (−) Hay que **devolver** todo el estado que se quiere exponer (lo que no se devuelve no es estado del store para devtools ni para los plugins).

**Alternativas.** Stores de opciones (más declarativos, pero sin composables ni `shallowRef`).

## ADR-003: Actualizaciones optimistas con operación inversa

**Contexto.** Mover una tarjeta y esperar 400 ms a que responda el servidor se siente roto; recargar el tablero tras cada escritura, peor.

**Decisión.** Mover, editar y eliminar son **optimistas**: se aplican al instante, se envían, y si fallan se deshacen con la **operación inversa aplicada al estado actual** (no restaurando una foto del estado anterior). Editar es optimista **por campo** (`revertPatch` / `confirmPatch` en `domain/taskPatch.ts` solo tocan campos que aún tienen el valor optimista). Crear es **pesimista**: el servidor asigna el id. Cada _rollback_ verifica que el estado siga siendo el optimista. El store no muestra avisos: revierte y relanza; la interfaz (`useBoardActions`) decide qué decir.

**Consecuencias.** (+) Interfaz inmediata; un fallo no borra lo que la persona hizo mientras tanto. (+) La parte difícil es pura y se testea sin red (`taskPatch.spec.ts`, `columns.spec.ts`). (−) Más código que «guardar y esperar». (−) Límite: ver «Límites conocidos».

**Alternativas.** _Snapshot_ + restaurar (pierde cambios intermedios). Recargar tras cada escritura (lento y parpadea). Una librería de _queries_ con mutaciones optimistas (válida en producción; acá se escribe a mano para que se vea el mecanismo).

## ADR-004: Cliente HTTP singleton con `fetch` inyectable

**Contexto.** Las funciones de `api/` necesitan un cliente HTTP configurado (URL base, token, manejo de 401). Pasarlo como parámetro por todas las capas ensucia cada firma; los tests y el servidor simulado necesitan poder reemplazarlo.

**Decisión.** `createHttpClient({ baseUrl, fetchImpl, getToken, onUnauthorized })` es una fábrica pura. El composition root crea **una** instancia y la registra con `setHttpClient()`; las funciones de `api/` la obtienen con `getHttpClient()`. El `fetch` que usa es inyectable: en producción el real; en la demo y en los tests, el servidor simulado.

**Consecuencias.** (+) Las funciones de `api/` son finas y sin estado; cambiar de backend no toca ninguna feature. (+) `getHttpClient()` falla con un mensaje claro si nadie lo configuró. (−) Es estado global de módulo: cada test debe instalar su cliente (lo hace `createTestBackend`) y los tests no pueden correr con clientes distintos en paralelo **dentro de un mismo archivo**.

**Alternativas.** Pasar el cliente por parámetro o por `provide/inject` hasta las APIs (más puro, mucho más ruido; fuera de componentes `inject` ni siquiera está disponible). Una librería (axios, ofetch): innecesaria para este alcance.

## ADR-005: Rutas declaradas por cada feature

**Contexto.** Un único archivo de rutas con todo crece sin límite y obliga a que `app` conozca las vistas de cada feature.

**Decisión.** Cada feature exporta sus `RouteRecordRaw[]` (con vistas en carga diferida y `meta` tipado) en `routes.ts`; `app/router/routes.ts` las compone y decide los _layouts_. `route.meta` se declara una vez (`route-meta.d.ts`) y se **hereda**: `requiresAuth` está solo en la ruta `/`.

**Consecuencias.** (+) Cada feature es dueña de sus URLs; los valores de `meta` están tipados (`permission` solo acepta un `Permission` válido y `to.meta.permission` es `Permission | undefined`). (−) Para ver el mapa completo hay que mirar `routes.ts` y los de cada feature. (−) vue-router deja `meta` abierto a claves arbitrarias, así que un nombre de clave mal escrito (`requireAuth`) no lo detecta el compilador: se chequean los valores, no los nombres.

## ADR-006: Filtros del tablero en la URL

**Contexto.** Los filtros (`q`, `priority`, `assignee`) son estado que la persona quiere compartir, recargar y no perder.

**Decisión.** Viven en `route.query` (`useRouteQuery`, un `computed` con setter que usa `router.replace` para no llenar el historial y quita de la URL los valores vacíos o por defecto). El texto de búsqueda es el caso delicado: escribir directo en la URL sería una navegación por tecla, así que el input usa un `ref` local con _debounce_ que se vuelca a la URL; lo que llega desde la URL vuelve al input, con una guarda (`lastWritten`) contra el eco. `clear()` quita los tres filtros con **un solo** `replace` (varios seguidos leerían la misma URL vieja y se pisarían).

**Consecuencias.** (+) Compartible, recargable, sin estado duplicado. (−) La URL es entrada del usuario: se normaliza (`parsePriorityFilter` convierte lo desconocido en «todas»). (−) Hay más lógica de sincronización que con un `ref`; está cubierta por `useBoardFilters.spec.ts`.

**Alternativas.** Un `ref` o un store (no sobrevive a un reload ni se comparte).

## ADR-007: Arrastrar y soltar nativo + botones accesibles

**Contexto.** Un Kanban necesita mover tarjetas; las librerías de _drag & drop_ suman dependencias y su accesibilidad hay que revisarla de todos modos.

**Decisión.** API nativa de HTML5 (`dragstart/dragover/drop`) encapsulada en `createBoardDnd` (solo usa `ref`, se testea sin componentes). La **alternativa accesible** son los botones de mover de cada tarjeta, que usan la misma lógica pura (`resolveMove`, `moveTask`), devuelven el foco al botón y anuncian la nueva posición en una región `aria-live`. Con filtros activos o sin permiso de escritura, el arrastre se desactiva.

**Consecuencias.** (+) Cero dependencias; el camino por teclado es de primera clase. (−) HTML5 DnD casi no funciona en pantallas táctiles (se usan los botones). (−) jsdom no tiene `DragEvent`: los tests usan `MouseEvent` y objetos falsos.

**Alternativas.** SortableJS / `vuedraggable` (más pulido para táctil; dependencia extra). Un _drag_ propio con _pointer events_ (más control, bastante más código).

## ADR-008: Servidor simulado detrás de `fetch`, con tests de contrato

**Contexto.** El proyecto tiene que funcionar como demo sin backend, pero sin que la app «sepa» que está simulada; y los tests necesitan un backend determinista.

**Decisión.** Un servidor en memoria (`src/mocks/server.ts`) que expone la **interfaz de `fetch`** y se inyecta en el cliente HTTP. Simula autenticación, permisos, validación, persistencia, latencia, fallos y sesiones vencidas. Sus controles (`core/simulation.ts`) llegan a la interfaz por `provide/inject`. `mocks/server.spec.ts` fija el contrato.

**Consecuencias.** (+) El código real del cliente (headers, errores, 401, cancelación) se ejecuta igual en la demo, en los tests y contra una API real. (+) La demo permite _romper el backend a propósito_. (+) Un backend real tiene una especificación ejecutable. (−) Hay que mantener el simulador al día con el contrato. (−) Reutiliza el dominio puro de las features por ruta profunda (permitido: `mocks` está fuera de las capas).

**Alternativas.** MSW (excelente y estándar; agrega dependencia y _service worker_, y brilla cuando se necesita interceptar `fetch` sin tocar el cliente). `json-server` (requiere un proceso aparte). Datos de ejemplo dentro de los stores (no ejercita la capa HTTP).

## ADR-009: Sin `v-memo` ni virtualización

**Contexto.** Son optimizaciones conocidas para listas grandes.

**Decisión.** No se usan. Un tablero tiene decenas de tarjetas; el estado inmutable en `shallowRef` y las claves estables ya evitan trabajo innecesario. Optimizar sin medir agrega complejidad (y `v-memo` agrega una lista de dependencias que mantener a mano).

**Consecuencias.** (+) Código más simple. (−) Si un tablero llegara a miles de tarjetas habría que medir y aplicar lo que enseña el concepto 14 del laboratorio (`useVirtualList`, `v-memo`).

## ADR-010: Nombres de `useTemplateRef`

**Contexto.** En `<script setup>`, un `ref="title"` en la plantilla y una variable `title` en el _setup_ pueden confundir al compilador entre el mecanismo anterior de refs (enlazar a la variable) y `useTemplateRef`.

**Decisión.** El string del `ref` **nunca** coincide con el nombre de una variable del _setup_: `useTemplateRef('title-input')` guardado en `titleInput`.

**Consecuencias.** (+) Comportamiento inequívoco, sin depender de cómo resuelva el compilador la ambigüedad. (−) Es una convención que se aprende; queda anotada en los componentes que usan refs.

## ADR-011: Tema con tokens CSS, `data-theme` y script anti-parpadeo

**Contexto.** El modo oscuro sin cuidado produce un destello del tema equivocado hasta que carga el JavaScript.

**Decisión.** Todos los colores son variables CSS (`app/styles/tokens.css`) bajo `:root` y `:root[data-theme='dark']`. `useThemeSync` mantiene `data-theme` y `color-scheme` en el `<html>` y sigue los cambios del sistema en modo «automático». Un **script en línea** en `index.html` aplica el tema guardado antes del primer pintado.

**Consecuencias.** (+) Sin CSS-in-JS ni recálculo en tiempo de ejecución; un solo punto para cambiar la paleta. (−) La regla «resolver el tema» y la clave de `localStorage` (`taskflow:ui`) están duplicadas en `index.html`, que no puede importar módulos; está anotado en el archivo. (−) Una `Content-Security-Policy` estricta necesita un _hash_ o _nonce_ para ese script.

## ADR-012: Sesión en `localStorage`

**Contexto.** La sesión debe sobrevivir a un reload.

**Decisión.** El token y el usuario se persisten en `localStorage` (con el plugin de persistencia) y se **validan una sola vez** por carga de página (`ensureSession`) contra `/auth/me`: un 401 limpia la sesión; un error de red o un 500 la conservan para reintentar luego, en lugar de expulsar a la persona por un corte.

**Consecuencias.** (+) Simple y suficiente para la demo con backend simulado. (−) Un XSS podría leer el token. En producción corresponde una cookie `HttpOnly` + `SameSite` administrada por el servidor, con la validación de sesión intacta.

## ADR-013: Persistencia declarativa con un plugin de Pinia

**Contexto.** Dos stores (sesión y preferencias) deben persistirse; hacerlo a mano en cada uno duplica código y se olvida.

**Decisión.** Un plugin (`app/plugins/persist.ts`) agrega la opción `persist: { key, pick }` a `defineStore`. Hidrata con `$patch` justo después del _setup_ del store y guarda con `$subscribe({ detached: true })`. La opción está **tipada** con una aumentación de `DefineStoreOptionsBase`: `pick` solo acepta nombres que existen en el state.

**Consecuencias.** (+) Persistir es una línea; el formato guardado es solo lo elegido. (+) Tolera JSON corrupto o con otra forma (se ignora). (−) Los plugins de Pinia solo se aplican si se registran **antes** de que se creen los stores y se instala `pinia` en la app (el orden está fijado en `createApp.ts`). (−) Valida la _forma_ del objeto guardado, no cada valor.

**Alternativas.** `pinia-plugin-persistedstate` (válida; una dependencia más). Un `watch` manual por store.

## ADR-014: Un único _composition root_

**Contexto.** Arrancar la app involucra Pinia, plugins, router, cliente HTTP, simulación y un watcher global, con un orden que importa.

**Decisión.** `createTaskFlowApp(options)` (`app/createApp.ts`) es el **único** lugar que arma las piezas y las conecta, y es una **función** (no un módulo con efectos). Acepta `backend`, `history` y `storage` inyectables. El orden está documentado en la función: pinia → toasts → router → cliente HTTP → simulación → router instalado (que inicia la navegación inicial, que ya necesita el cliente HTTP).

**Consecuencias.** (+) Cada test puede crear una app limpia y aislada. (+) Las features no saben de quién las monta. (−) El orden es una restricción implícita; está comentado y cubierto por los tests de integración.

## ADR-015: Tests de integración sobre la app real

**Contexto.** Los tests unitarios no detectan problemas de cableado: un guard mal ordenado, un store que no se limpia al cerrar sesión, un `provide` que falta.

**Decisión.** Un conjunto acotado de tests (`app/app.spec.ts`) arranca la app **real** con un backend hermético, historial en memoria y un `storage` compartido que simula la recarga de la página, y recorre flujos completos de usuario (login con redirección, permisos, sesión vencida, mover con _rollback_, filtros en la URL, modal-ruta…).

**Consecuencias.** (+) Prueban lo que la persona vive. (−) Son más lentos y más sensibles a cambios de interfaz que los unitarios: por eso son pocos, buscan por texto/rol y esperan por condiciones (`eventually`), no por tiempo. (−) jsdom no tiene _layout_ ni _drag & drop_ real: lo que depende de eso se prueba con fakes en el nivel de composable.

---

## Límites conocidos

Lo que el proyecto **no** resuelve (todavía), dicho con claridad. Conocerlos es parte del diseño.

1. **«Gana la última» entre escrituras concurrentes al mismo campo.** Si dos escrituras sobre el mismo campo de una tarjeta están en vuelo a la vez, el resultado depende del orden en que responda el servidor; y si una segunda edición escribe _el mismo valor_ que la primera, es indistinguible de ella para el _rollback_. Recargar el tablero siempre reconcilia con el servidor. Una solución completa pediría versiones (`ETag`/`If-Match`) o resolución de conflictos en el backend.
2. **Sin cola de reintentos ni modo sin conexión.** Si falla una escritura, se revierte y se avisa; no se guarda para reintentar. El banner de «sin conexión» informa, no almacena.
3. **Táctil.** El arrastre es de _mouse_ (HTML5 DnD); en pantallas táctiles se usan los botones de mover.
4. **Con filtros activos no se reordena**: los índices de la lista visible no son los del tablero.
5. **Sin paginación**: los endpoints de listado devuelven todo (suficiente para el tamaño esperado).
6. **Sin i18n**: textos en español incrustados en los componentes.
7. **Sin E2E en navegador real.** La integración corre en jsdom. Un siguiente paso natural es Playwright (`vitest.config.ts` ya excluye una carpeta `e2e/`).
8. **Seguridad de demo**: token en `localStorage` y simulador con contraseñas en texto plano (ADR-012, [architecture.md](architecture.md#13-seguridad)).
9. **Sin tiempo real**: si otra persona cambia el tablero, no se entera hasta recargar (la lista de tableros se revalida al volver a ella).
