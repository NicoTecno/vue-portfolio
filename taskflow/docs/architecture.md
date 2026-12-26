# Arquitectura

Este documento explica cómo está organizado TaskFlow y, sobre todo, **por qué**. Las decisiones puntuales (con sus alternativas y consecuencias) están en [`decisions.md`](decisions.md); acá se ve el cuadro completo.

Índice: [1. Principios](#1-principios) · [2. Capas](#2-capas-y-regla-de-dependencias) · [3. Una feature](#3-anatomía-de-una-feature) · [4. Flujo de datos](#4-flujo-de-datos) · [5. Estado](#5-dónde-vive-cada-estado) · [6. Escrituras optimistas](#6-escrituras-optimistas) · [7. Router](#7-router) · [8. Errores](#8-manejo-de-errores) · [9. Backend simulado](#9-backend-simulado) · [10. Tests](#10-estrategia-de-tests) · [11. Accesibilidad](#11-accesibilidad) · [12. Rendimiento](#12-rendimiento) · [13. Seguridad](#13-seguridad) · [14. Cómo extender](#14-cómo-extender)

## 1. Principios

1. **Las dependencias apuntan hacia adentro.** Lo específico (la app, una feature) conoce a lo genérico (componentes compartidos, infraestructura); nunca al revés.
2. **Una feature es un módulo cerrado.** Se usa por su API pública (`index.ts`); sus entrañas no se tocan desde afuera.
3. **La lógica de negocio es función pura.** Reordenar columnas, filtrar tarjetas o aplicar un parche son funciones sin Vue, sin red y sin reloj: se testean en milisegundos. Stores y composables solo las orquestan.
4. **El estado vive en un solo lugar, y en el más barato que alcance**: variable local → provide/inject → URL → store → persistencia (sección 5).
5. **Lo que puede decidir una herramienta no se deja a una convención.** Valores de `route.meta` tipados, `persist.pick` tipado contra el state del store, permisos e íconos como uniones literales, fronteras de arquitectura con ESLint.
6. **Los estados intermedios son parte del diseño**: cada pantalla contempla carga, vacío, error y éxito, y cada escritura contempla qué pasa si falla.

## 2. Capas y regla de dependencias

```mermaid
flowchart TB
    main["main.ts<br/>punto de entrada"]
    app["app<br/>composition root · router · layouts · plugins"]
    features["features<br/>auth · boards · team · settings"]
    shared["shared<br/>ui · composables · directives · toast · utils"]
    core["core<br/>config · http · storage · simulation"]
    mocks["mocks<br/>servidor simulado"]

    main --> app
    main -.->|"import dinámico, solo con mocks"| mocks
    app --> features
    app --> shared
    app --> core
    features --> shared
    features --> core
    shared --> core
    mocks -.->|"implementa el contrato de"| core
    mocks -.->|"reutiliza el dominio puro de"| features
```

| Capa       | Qué contiene                                                                                     | Puede importar de                                           | Lo hace cumplir                                                                    |
| ---------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `app`      | Composition root, router, layouts, plugins, estilos globales, vistas 403/404                     | features (por `index.ts`), shared, core                     | Convención (es la capa de arriba)                                                  |
| `features` | `auth`, `boards`, `team`, `settings`: cada una con su dominio, API, stores, componentes y vistas | shared, core, y **otras features solo por su `index.ts`**   | ESLint: no `@/app`, no `@/mocks`, no `@/features/<x>/<y>`                          |
| `shared`   | Componentes `Base*`, composables, directivas, toasts y utilidades **sin lógica de negocio**      | core                                                        | ESLint: no `@/features/*`, `@/app/*`, `@/mocks/*`                                  |
| `core`     | Configuración, cliente HTTP, storage y el contrato de la simulación (`SimulationKey`)            | Nada del proyecto (solo Vue)                                | ESLint: no `@/features/*`, `@/app/*`, `@/mocks/*`; por convención tampoco `shared` |
| `mocks`    | Servidor simulado en memoria                                                                     | core, y el **dominio puro** de las features (`domain/*.ts`) | Solo `main.ts` (con `import()` dinámico) y `testing/` lo importan                  |
| `testing`  | Helpers de tests (no entra al bundle: `tsconfig.app.json` lo excluye junto con los specs)        | Todo                                                        | —                                                                                  |

Las reglas están en `eslint.config.js` (bloques `app/architecture-boundaries` y `app/feature-boundaries`) y usan `no-restricted-imports`: **si alguien rompe una frontera, falla `npm run lint:check`** y el CI. Los `*.spec.ts` de las features quedan exentos (pueden importar `@/testing` y `@/mocks`). Una limitación honesta: la regla mira el texto del import y solo conoce el alias `@/`; un import relativo que cruce una frontera (`../../features/…` desde `shared`, `../../auth/…` desde otra feature) no se detecta. Por eso la convención es que **los imports relativos se usan solo dentro de la misma feature o capa, y para cruzar se usa siempre el alias**. (Cerrar el hueco del todo pide un plugin con resolución de rutas, como `eslint-plugin-boundaries`; para este tamaño de proyecto no se justifica.)

### Por qué `mocks` está «al borde»

El servidor simulado necesita las **mismas reglas de negocio** que la UI (quién puede qué, cómo se reordena una columna): las importa de `domain/` por ruta profunda en lugar de duplicarlas. Pero las features no pueden conocerlo: reciben sus controles por `provide` (sección 9). Es inversión de dependencias aplicada a una pieza de infraestructura de desarrollo.

## 3. Anatomía de una feature

```text
features/boards/
├── api/          Funciones finas sobre el cliente HTTP. Sin estado, sin UI.
├── components/   Componentes propios de la feature (presentación y cableado).
├── composables/  Lógica con ciclo de vida de Vue: filtros en la URL, drag & drop, acciones con avisos.
├── domain/       Tipos y funciones PURAS (columns, filters, taskPatch). Sin Vue.
├── stores/       Estado (Pinia, estilo setup).
├── views/        Una vista por ruta, cargadas con import() dinámico.
├── routes.ts     Las rutas de la feature (con `meta` tipado).
└── index.ts      API pública: lo único que el resto del proyecto puede importar.
```

- Las **vistas no se exportan**: solo se alcanzan por las rutas, cargadas bajo demanda (`() => import('./views/…')`), así que cada una es su propio chunk.
- `index.ts` exporta lo mínimo. `auth` exporta tipos, permisos, `safeRedirectPath`, `useAuthStore` y `authRoutes`; `boards` exporta `boardsRoutes`, `useBoardsStore` y `useBoardStore`.
- Dentro de una feature se usan imports **relativos**; para salir de ella, siempre alias y siempre el `index.ts`.
- Los datos están **normalizados**: una columna guarda el _orden_ de sus tarjetas (`taskIds`) y las tarjetas viven aparte, por id. Mover una tarjeta es reordenar ids: no se copian ni se duplican datos.

## 4. Flujo de datos

```text
Vista / componente ──► composable de acciones ──► store ──► api ──► cliente HTTP ──► fetch
        ▲                  (avisos al usuario)    (estado y                         (real o
        │                                         optimismo)                        simulado)
        └────────── estado reactivo (storeToRefs / computed) ◄──────┘
```

Quién hace qué (y qué **no** hace):

| Pieza                  | Hace                                                                | No hace                                          |
| ---------------------- | ------------------------------------------------------------------- | ------------------------------------------------ |
| Componente / vista     | Pinta estado, captura eventos, maneja foco y anuncios               | `fetch`, reglas de negocio                       |
| Composable de acciones | Llama al store y convierte errores en avisos (`useBoardActions`)    | Guardar estado                                   |
| Store                  | Guarda el estado, aplica cambios optimistas y los revierte          | Mostrar avisos (revierte y **relanza** el error) |
| `api/`                 | Una función por endpoint, con tipos de entrada y salida             | Estado, UI                                       |
| Cliente HTTP (`core`)  | Token, JSON, errores tipados, cancelación, manejo global de 401     | Conocer endpoints concretos                      |
| `domain/`              | Reglas puras: reordenar, filtrar, parchear, permisos, redirecciones | Importar Vue, red o reloj                        |

### Ejemplo: mover una tarjeta con un botón

1. `TaskCard` emite `move` con la dirección → `BoardColumn` lo reenvía → `BoardView.onMove`.
2. `useBoardActions.moveTaskBy` calcula el destino con la función pura `resolveMove` y llama a `moveTask` → `useBoardStore.move`.
3. El store aplica la función pura `moveTask` a `columns` (un `shallowRef`: se **reemplaza** la referencia) y la UI ya muestra el cambio. Después envía `boardsApi.moveTask` → cliente HTTP (agrega `Authorization`) → `fetch`.
4. Si el servidor acepta, el store adopta **solo** los campos que esa operación posee (`columnId`, `updatedAt`). Si falla, aplica la operación inversa sobre el estado **actual** y relanza; `useBoardActions` lo convierte en un aviso («volvió a su lugar»).
5. `BoardView` devuelve el foco al mismo botón (la tarjeta se recreó en otra columna) y actualiza la región `aria-live` con la nueva posición.

## 5. Dónde vive cada estado

| Tipo de estado                         | Dónde                                     | Ejemplos en TaskFlow                                                         |
| -------------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------- |
| Efímero de un componente               | `ref` local                               | Formulario de «Agregar tarjeta» abierto, texto del buscador                  |
| Compartido por una rama de componentes | provide/inject                            | Contexto de arrastre (`provideBoardDnd`), toasts, controles de la simulación |
| De navegación / compartible            | URL (`params`, `query`)                   | Filtros `?q=&priority=&assignee=`, tarjeta abierta (`/tasks/:taskId`)        |
| Datos del servidor y sus escrituras    | Pinia (stores setup)                      | `useBoardStore`, `useBoardsStore`, `useTeamStore`                            |
| Debe sobrevivir a un reload            | Pinia + plugin `persist` → `localStorage` | `useAuthStore` (`token`, `user`), `useSettingsStore` (`theme`)               |
| Derivado de otro estado                | `computed`                                | Columnas con sus tarjetas resueltas, tarjetas visibles, permisos             |

Reglas: el estado derivado **nunca** se guarda (se calcula); lo que se puede compartir por URL va en la URL; un store por responsabilidad (`useBoardsStore` = la lista, `useBoardStore` = el tablero abierto). Al terminar la sesión, por cualquier camino (cerrar sesión, 401, token vencido), un único watcher de `createApp.ts` llama a `clearUserData` (`app/session.ts`) y se olvidan los datos de esa persona. Los stores no tienen `$reset` (no existe en stores _setup_): cada uno expone `clear()`.

## 6. Escrituras optimistas

Una espera de red al soltar una tarjeta se siente rota; por eso mover, editar y eliminar se aplican **al instante** y se confirman (o se deshacen) cuando responde el servidor.

```mermaid
sequenceDiagram
    actor P as Persona
    participant V as Vista
    participant S as useBoardStore
    participant H as API y cliente HTTP

    P->>V: mueve una tarjeta
    V->>S: move(taskId, destino)
    S->>S: aplica el cambio al estado (inmutable)
    S-->>V: la UI ya muestra la tarjeta en su lugar nuevo
    S->>H: POST /tasks/:id/move
    alt el servidor acepta
        H-->>S: 200 con la tarjeta guardada
        S->>S: adopta solo columnId y updatedAt
    else falla (500, sin red, 401)
        H-->>S: error
        S->>S: operación inversa sobre el estado ACTUAL
        S-->>V: relanza el error
        V->>P: aviso: volvió a su lugar
    end
```

| Operación        | Estrategia                                       | Qué hace el _rollback_                                                                     |
| ---------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Mover tarjeta    | Optimista                                        | La mueve de vuelta a su columna y posición, **si** sigue donde la dejó el cambio optimista |
| Editar tarjeta   | Optimista, **por campo**                         | `revertPatch` restaura solo los campos del parche que aún tienen el valor optimista        |
| Eliminar tarjeta | Optimista                                        | La reinserta en su posición                                                                |
| Eliminar tablero | Optimista                                        | Lo reinserta en su índice                                                                  |
| Crear tarjeta    | **Pesimista** (el servidor asigna el id)         | Nada que revertir: la tarjeta aparece cuando el servidor responde                          |
| Crear tablero    | **Pesimista** (el servidor asigna id y columnas) | —                                                                                          |

Por qué la **operación inversa sobre el estado actual** y no «restaurar una foto» del estado anterior: mientras la request estaba en vuelo la persona pudo seguir trabajando; restaurar la foto borraría esos cambios. Las funciones de `domain/` devuelven la **misma referencia** cuando no hay nada que hacer, así que «no cambió nada» se detecta con `===` y no se envían requests inútiles.

Límite conocido: dos escrituras en vuelo sobre el **mismo campo** se resuelven con «gana la última»; recargar el tablero siempre reconcilia con el servidor (ver [`decisions.md`](decisions.md#límites-conocidos)).

## 7. Router

- **Rutas por feature.** Cada feature declara las suyas (`features/*/routes.ts`, con sus vistas en carga diferida); `app/router/routes.ts` solo decide los _layouts_ y dónde se monta cada grupo: `/login` bajo `AuthLayout`; todo lo demás bajo `AppLayout`.
- **`route.meta` tipado** (`app/router/route-meta.d.ts`): `title`, `requiresAuth`, `guestOnly`, `permission: Permission`. Se chequean los _valores_ (`to.meta.permission` es `Permission | undefined`); vue-router deja `meta` abierto a claves arbitrarias, así que un nombre mal escrito no lo detecta el compilador. `meta` se **hereda** de padres a hijas: `requiresAuth` está una sola vez en la ruta `/`.
- **Guards globales** (`app/router/guards.ts`): primero `await auth.ensureSession()` (un token guardado se valida **una sola vez** por carga de página; todos los que llamen mientras tanto esperan la misma promesa). Después: `guestOnly` con sesión → redirige a donde iba (`safeRedirectPath`: solo rutas internas); `requiresAuth` sin sesión → `login?redirect=…`; `permission` sin el permiso → `forbidden`. `afterEach` actualiza `document.title`.
- **El modal de una tarjeta es una ruta hija** (`board-task`) que se renderiza en el `<RouterView>` de `BoardView`: el tablero queda visible y montado detrás. Gana URL compartible, botón «atrás» y recarga que lo reabre. `TaskModalView` usa `onBeforeRouteLeave` / `onBeforeRouteUpdate` para pedir confirmación si hay cambios sin guardar.
- **`props: true`** en las rutas con parámetros: las vistas reciben `boardId`/`taskId` como props y no dependen del router para leerlos.
- **`scrollBehavior`**: abrir/cerrar el modal o tocar un filtro **no** mueve el scroll; navegar a otra página sí lo lleva arriba (o restaura la posición con «atrás»).
- **`KeepAlive include="BoardsListView"`** en `AppLayout`: la lista de tableros se conserva al visitar uno, y `useRefreshOnActivated` la revalida en segundo plano (_stale-while-revalidate_). `include` compara contra el nombre inferido del componente, por eso el archivo se llama `BoardsListView.vue`.
- **Filtros en la URL** (`useBoardFilters` sobre `useRouteQuery`): el texto de búsqueda usa un `ref` local con _debounce_ y se vuelca a la URL; lo que llega desde la URL (atrás/adelante, «Quitar filtros») vuelve al input sin rebote (`lastWritten` ignora el eco de lo que acabamos de escribir).

## 8. Manejo de errores

| Origen del error                     | Cómo se representa / quién lo maneja                                                                                                                                            |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Respuesta no-2xx                     | `HttpError(status, message, { code, details })`, armado por el cliente HTTP a partir del JSON de error                                                                          |
| Sin red / `fetch` rechaza            | `NetworkError`                                                                                                                                                                  |
| Cancelación (`AbortController`)      | **No es un error**: se deja pasar como `AbortError` y `useLoadable` la ignora                                                                                                   |
| 401                                  | `onUnauthorized` (configurado en `createApp`): si había sesión, la limpia, avisa y lleva al login con `redirect`. Sin sesión (credenciales incorrectas) no hace nada            |
| Falla una **lectura**                | `useLoadable` guarda `status` (`idle/loading/success/error`), el mensaje (`error`) y la causa cruda (`failure`) para que la vista decida: p. ej. 404 → «Este tablero no existe» |
| Falla una **escritura**              | El store revierte y relanza; `useBoardActions` lo convierte en un aviso (toast). La interfaz decide qué decirle a la persona                                                    |
| Error al **renderizar** una pantalla | `ErrorBoundary` (`onErrorCaptured`) alrededor del `<RouterView>`: el menú sigue funcionando; se reinicia solo al cambiar la ruta (`reset-key`)                                  |
| Falla el **arranque** de la app      | `main.ts` muestra un mensaje en lugar de una pantalla en blanco                                                                                                                 |

`useLoadable` garantiza además que **nunca gana una respuesta vieja**: cada `run()` cancela la anterior y descarta resultados de cargas reemplazadas.

## 9. Backend simulado

`src/mocks/server.ts` es un servidor completo que vive en el navegador y expone la **interfaz de `fetch`**. Así el cliente HTTP real funciona igual contra él que contra una API de verdad (URLs, métodos, headers, códigos de estado, JSON y errores): cambiar de backend es cambiar la función `fetchImpl`.

- **Qué simula**: autenticación con tokens, permisos por rol (con el mismo `can()` que la UI: única fuente de verdad), validación que junta **todos** los errores (422 con `details` por campo), persistencia en `localStorage` (solo se guarda tras escrituras), latencia, caída de escrituras, falta de red y sesiones vencidas.
- **Controles** (`core/simulation.ts`): `latencyMs`, `failWrites`, `offline`, `resetData()`, `expireSessions()`. La pantalla de Ajustes los muestra y los edita; el estado es `reactive`, así que la interfaz lo lee como cualquier otro estado de Vue.
- **Inversión de dependencias**: el contrato (`SimulationKey`, `SimulatedBackend`) vive en `core`; `createApp` hace `app.provide(SimulationKey, controls)` **solo** si hay backend simulado. La feature `settings` usa `useSimulation()` y, si devuelve `undefined`, avisa que la app está conectada a una API real (no hay nada para simular). No sabe que existe `mocks`.
- **Un chunk aparte**: `main.ts` lo carga con `import()` dinámico solo si `VITE_ENABLE_MOCKS !== 'false'`.
- **Tests de contrato** (`mocks/server.spec.ts`): fijan el comportamiento del servidor; son la especificación que una API real tendría que cumplir.

## 10. Estrategia de tests

Pirámide: mucho dominio puro (barato, rápido) → stores y composables → componentes → una capa fina de integración con la app entera. Detalle por nivel en el [README](../README.md#tests).

Convenciones:

- **Nombres que describen comportamiento** («revierte el movimiento si el servidor falla»), no implementación.
- **Backend hermético** (`testing/backend.ts`): `createTestBackend()` arma un servidor simulado con storage en memoria y latencia 0, más un cliente HTTP real apuntando a él, y lo instala como cliente global.
- **La app real** (`testing/app.ts`): `bootApp()` ejecuta el composition root completo con historial en memoria. Pasar el mismo `storage` a dos `bootApp` equivale a **recargar la página**. `signIn()` completa el login como lo haría una persona.
- **Composables con `withSetup`**: un componente anfitrión mínimo da el contexto de Vue (ciclo de vida, `provide`) sin montar pantallas.
- **Esperas con condición, no con tiempo**: `eventually()` (sobre `vi.waitFor`) en lugar de `setTimeout`; relojes falsos acotados (`vi.useFakeTimers({ toFake: [...] })`) solo donde el tiempo es el tema (_debounce_).
- **Se busca como lo haría una persona**: por texto, etiqueta, rol o atributos `data-*` estables; casi nunca por clases CSS. Sin _snapshots_.
- **Limitaciones de jsdom** resueltas de forma explícita: sin `DragEvent` (se usan `MouseEvent`/objetos falsos), sin `matchMedia` (`vi.stubGlobal`), `window.scrollTo` stubbeado en `testing/setup.ts`.
- `restoreMocks: true` en `vitest.config.ts`: los espías no se filtran entre tests.

## 11. Accesibilidad

- **Navegación**: enlace «Saltar al contenido»; al cambiar de **pantalla** (no de modal ni de filtro) `AppLayout` anuncia el título en una región `role="status"` y mueve el foco a `<main>`.
- **Diálogos** (`BaseModal`): `role="dialog"`, `aria-modal`, nombre accesible por `aria-labelledby`, **trampa de foco** (`useFocusTrap`), foco inicial en `[data-autofocus]`, devolución del foco a quien lo tenía, cierre con `Escape` o clic en el fondo, bloqueo del scroll del fondo.
- **Formularios**: etiquetas siempre asociadas (`useId`), `aria-invalid`, `aria-describedby` hacia el error y la ayuda, errores con `role="alert"`.
- **Arrastrar y soltar**: es una alternativa de _mouse_. La alternativa accesible son los botones de mover de cada tarjeta (misma lógica pura), con foco devuelto al botón y anuncio de la nueva posición.
- **Avisos**: `ToastHost` es una región `aria-live="polite"`; el aviso de «sin conexión» usa `role="status"`.
- **Movimiento y color**: `prefers-reduced-motion` desactiva animaciones; tema claro/oscuro con `color-scheme` para que los controles nativos acompañen.
- **Íconos** decorativos con `aria-hidden`; los botones que solo tienen ícono llevan `aria-label`.

## 12. Rendimiento

- **Carga**: rutas con `import()` (un chunk por pantalla), librerías en un chunk aparte (`manualChunks`, se cachean entre deploys) y servidor simulado en otro chunk que solo se descarga si se usa.
- **Reactividad**: el tablero abierto es un `shallowRef` con estado **inmutable**; Vue no proxifica cientos de tarjetas y detecta cambios por identidad de referencia. Las funciones de `domain/` clonan solo lo que cambia.
- **Entrada de usuario**: el buscador tiene _debounce_ y no navega en cada tecla.
- **Percepción**: esqueletos de carga (`BaseSkeleton`), _stale-while-revalidate_ en la lista de tableros.
- **Lo que no se hizo y por qué**: no hay `v-memo` ni virtualización. Un tablero tiene decenas de tarjetas, no miles; optimizar sin medir agrega complejidad sin ganancia (ADR-009). El laboratorio (concepto 14) muestra ambas técnicas para cuando hagan falta.

## 13. Seguridad

- **Permisos**: se aplican en la **interfaz** (ocultar o deshabilitar), en el **router** (guard con `meta.permission`) y en el **servidor** (403). Solo el último protege datos.
- **XSS**: la regla `vue/no-v-html` está en `error`; todo se interpola con `{{ }}`.
- **Redirecciones**: `safeRedirectPath` solo acepta rutas internas, para que `?redirect=https://sitio-malo` no sea un _open redirect_.
- **URLs**: los ids se codifican con `encodeURIComponent` antes de armar una ruta de API.
- **Sesión**: el token en `localStorage` es vulnerable ante XSS; es aceptable para esta demo. En producción: cookie `HttpOnly` + `SameSite` administrada por el servidor (ADR-012).
- **Simulador**: guarda contraseñas en texto plano y genera tokens no criptográficos. Es una herramienta de desarrollo; un backend real debe usar _hashing_ (argon2/bcrypt) y tokens firmados.
- **CSP**: `index.html` tiene un script en línea (evita el parpadeo del tema). Con una `Content-Security-Policy` estricta hay que permitirlo con un _hash_ o _nonce_.

## 14. Cómo extender

**Agregar una feature** (p. ej. `comments`):

1. Crear `src/features/comments/` con las carpetas que hagan falta (`domain/`, `api/`, `stores/`, `components/`, `views/`).
2. Escribir primero el **dominio puro** y su spec.
3. `api/`: una función fina por endpoint sobre `getHttpClient()`.
4. `stores/`: store _setup_; las lecturas con `useLoadable`; un `clear()` si guarda datos de la persona.
5. `routes.ts` con `meta` tipado; montarlas en `app/router/routes.ts`.
6. `index.ts` con la API pública mínima. Si el store guarda datos por persona, sumar su `clear()` a `app/session.ts`.
7. Los endpoints en `mocks/server.ts` y sus casos en `mocks/server.spec.ts`.

**Agregar un permiso**: sumarlo a `PERMISSIONS` y a `PERMISSION_LABELS` (el compilador exige ambos: es un `Record<Permission, string>`), asignarlo a los roles en `permissions.ts`, exigirlo en `route(...)` del servidor simulado, en `meta.permission` de la ruta y con `auth.hasPermission(...)` en la interfaz.

**Cambiar el backend**: ver «Conectar una API real» en el [README](../README.md#conectar-una-api-real). Ninguna feature cambia: solo `VITE_ENABLE_MOCKS` y `VITE_API_BASE_URL`.
