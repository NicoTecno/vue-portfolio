# TaskFlow

Tablero Kanban hecho con **Vue 3.5 · TypeScript · Pinia · Vue Router**. Es el proyecto final del [Vue Concepts Lab](../vue-concepts-lab): junta en una sola aplicación los 14 conceptos que el laboratorio muestra por separado, con la estructura, los tests y los cuidados de un producto real.

No necesita backend: trae un **servidor simulado dentro del navegador** (latencia, permisos por rol, validaciones y fallos configurables) que responde por la misma interfaz que `fetch`. Apuntar la app a una API de verdad es cambiar una variable de entorno.

> ¿Primera lectura del código? Empezá por [`docs/study-path.md`](docs/study-path.md): una ruta con ejercicios y preguntas de entrevista.

## Probalo en un minuto

```bash
npm install
npm run dev        # http://localhost:5173
```

La pantalla de login ofrece las cuentas de la demo (contraseña `demo1234`):

| Persona      | Email                | Rol            | Puede                                                              |
| ------------ | -------------------- | -------------- | ------------------------------------------------------------------ |
| Ada Lovelace | `ada@taskflow.dev`   | Administración | Todo: crear y eliminar tableros, ver al equipo y cambiar sus roles |
| Grace Hopper | `grace@taskflow.dev` | Miembro        | Crear tableros y crear, editar y mover tarjetas                    |
| Alan Turing  | `alan@taskflow.dev`  | Solo lectura   | Mirar                                                              |

Cosas para probar:

- **Mover una tarjeta**: arrastrala a otra columna, o usá los botones ← ↑ ↓ → de cada tarjeta (la alternativa para teclado y lectores de pantalla: el foco se queda en el botón y se anuncia la nueva posición).
- **Filtrar**: escribí en el buscador y mirá la URL (`?q=…&priority=…&assignee=…`). Copiala en otra pestaña: los filtros viajan con el enlace.
- **Abrir una tarjeta**: el modal es una _ruta_ (`/boards/:boardId/tasks/:taskId`). Funciona «atrás», y si editás y cerrás sin guardar, pregunta antes de descartar.
- **Romper el backend a propósito**, en _Ajustes → Backend simulado_: activá «Las escrituras fallan» y mové una tarjeta (vuelve a su lugar con un aviso: es el _rollback_ de una actualización optimista); subí la latencia para ver los estados de carga; usá «Vencer la sesión» y la próxima acción te lleva al login, y al volver a entrar regresás a donde estabas.
- **Cambiar de rol**: con Alan el tablero es de solo lectura; con Grace no aparece _Equipo_; con Ada podés cambiar los roles de las demás personas.
- **Tema** claro, oscuro o automático (_Ajustes_): se aplica antes del primer pintado, sin parpadeo al recargar.

## Cómo correrlo

Requiere Node `^20.19.0` o `>=22.12.0` (lo piden Vite 7 y Vitest 3).

```bash
npm install
npm run dev
```

**Primera corrida** (orden recomendado: cada paso deja el siguiente más limpio):

```bash
npm run format        # Prettier escribe el formato canónico
npm run lint          # ESLint, con --fix
npm run type-check    # vue-tsc sobre la app, los tests y la configuración
npm test              # Vitest, una pasada
npm run build         # type-check + bundle de producción en dist/
```

| Script                                | Qué hace                                                   |
| ------------------------------------- | ---------------------------------------------------------- |
| `npm run dev`                         | Servidor de desarrollo con HMR                             |
| `npm run build`                       | Chequeo de tipos y build de producción (en paralelo)       |
| `npm run preview`                     | Sirve `dist/` localmente                                   |
| `npm run type-check`                  | `vue-tsc --build` (app, tests y archivos de configuración) |
| `npm test` / `npm run test:watch`     | Tests una vez / en modo watch                              |
| `npm run test:coverage`               | Tests con cobertura (v8)                                   |
| `npm run lint` / `npm run lint:check` | ESLint con / sin `--fix`                                   |
| `npm run format` / `format:check`     | Prettier: escribe / solo verifica (lo usa el CI)           |

En VS Code, `.vscode/extensions.json` recomienda las extensiones que hacen falta (Vue - Official, ESLint, Prettier, Vitest).

## Stack

La app tiene **tres dependencias**: `vue`, `vue-router` y `pinia`. No hay librería de UI, de HTTP ni de utilidades: el cliente HTTP, los componentes, los composables y el servidor simulado están escritos a mano para que se vea cómo funcionan.

| Para qué  | Herramienta                                                                                                           |
| --------- | --------------------------------------------------------------------------------------------------------------------- |
| Framework | Vue ^3.5 con `<script setup lang="ts">`, TypeScript estricto                                                          |
| Estado    | Pinia ^3 (stores estilo _setup_)                                                                                      |
| Rutas     | Vue Router ^4.5 (rutas por feature, guards con `meta` tipado, modal como ruta)                                        |
| Build     | Vite ^7 (chunks por ruta y un chunk aparte para las librerías)                                                        |
| Tests     | Vitest ^3.2 + Vue Test Utils ^2.4 + jsdom                                                                             |
| Calidad   | ESLint ^9 (flat config) + `eslint-plugin-vue` + `@vitest/eslint-plugin`, Prettier ^3.5, `vue-tsc` ^3, TypeScript ~5.8 |

## Cómo está organizado

```text
src/
├── main.ts             # Punto de entrada: carga el backend simulado (si corresponde) y monta la app
├── app/                # Capa superior: arma la aplicación
│   ├── createApp.ts    #   composition root: createTaskFlowApp()
│   ├── layouts/        #   AppLayout (menú, KeepAlive, ErrorBoundary) y AuthLayout
│   ├── plugins/        #   persist (plugin de Pinia) y toast (provide/inject)
│   ├── router/         #   routes.ts, guards.ts y el tipado de route.meta
│   ├── styles/         #   tokens.css (tema claro/oscuro) y base.css
│   └── views/          #   404 y 403
├── features/           # Módulos de negocio, cerrados: auth · boards · team · settings
│   └── <feature>/      #   api/ components/ composables/ domain/ stores/ views/ routes.ts index.ts
├── shared/             # Piezas reutilizables, sin lógica de negocio
│   ├── ui/             #   Base* (botón, input, select, modal…), DataTable, ErrorBoundary, ToastHost
│   ├── composables/    #   useLoadable, useForm, useDebouncedValue, useFocusTrap…
│   ├── directives/     #   v-click-outside
│   └── toast/ utils/
├── core/               # Infraestructura: config, cliente HTTP, storage, contrato de la simulación
├── mocks/              # El servidor simulado (un chunk aparte: solo se descarga si hace falta)
└── testing/            # Helpers de tests: backend hermético, arranque de la app, utilidades de DOM
```

Tres reglas gobiernan todo (detalle en [`docs/architecture.md`](docs/architecture.md)):

1. **Las dependencias apuntan hacia adentro**: `app → features → shared → core`. ESLint (`no-restricted-imports`) rompe el lint si `core`/`shared` importan una feature, o si una feature importa la capa `app`, los mocks o las entrañas de otra feature.
2. **Una feature es un módulo cerrado**: se usa por su `index.ts`.
3. **La lógica vive en funciones puras** (`domain/`), sin Vue ni red; los stores y composables solo las orquestan.

El camino de un dato: `vista → composable de acciones → store → api → cliente HTTP → fetch` (real o simulado).

## Qué demuestra

**Vue 3** — `defineModel`, props con _reactive destructure_, genéricos (`BaseSelect<T>`, `DataTable<T>`) con slots tipados, `useTemplateRef`, `useId`, `Teleport`, `Transition`/`TransitionGroup`, `KeepAlive` con `onActivated`, `onErrorCaptured` (error boundary), provide/inject con `InjectionKey`, plugins, directivas propias, componente funcional con `h()`, `shallowRef` con estado inmutable, `effectScope`, composables con limpieza.

**Datos y errores** — actualizaciones **optimistas con _rollback_** por operación inversa, cancelación de requests con `AbortController`, un único manejo global de 401, sesión persistida y validada una sola vez por carga, _stale-while-revalidate_ en la lista de tableros.

**Arquitectura** — features cerradas con fronteras verificadas por el linter, composition root, inversión de dependencias (los controles de la simulación llegan por `provide`, las features no conocen `mocks`), plugin de Pinia con tipos aumentados, rutas declaradas por cada feature y `route.meta` tipado.

**Accesibilidad y UX** — enlace «Saltar al contenido», anuncio y foco al cambiar de pantalla, regiones `aria-live`, diálogo con _focus trap_ y devolución del foco, alternativa por teclado al arrastre, campos con `aria-invalid`/`aria-describedby`, `prefers-reduced-motion`, tema claro/oscuro sin parpadeo, aviso de «sin conexión», esqueletos de carga.

**Calidad** — TypeScript estricto, ESLint con reglas de arquitectura, Prettier, más de 240 tests y CI.

El mapa completo, concepto por concepto, está en [`docs/concept-map.md`](docs/concept-map.md).

## Tests

27 archivos de spec y más de 240 casos, organizados de lo más barato a lo más caro:

| Nivel           | Qué se prueba                                                                                   | Ejemplos                                                                   |
| --------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Dominio puro    | Funciones sin Vue ni red                                                                        | `columns`, `filters`, `taskPatch`, `theme`, permisos, validadores          |
| Stores          | Pinia real + backend hermético: carga, escrituras, _rollback_, permisos                         | `useBoardStore`, `useBoardsStore`, `useAuthStore`, `useTeamStore`          |
| Composables     | Con un componente anfitrión (`withSetup`) y relojes falsos donde hace falta                     | `useLoadable`, `useForm`, `useBoardFilters`, `useBoardDnd`, `useThemeSync` |
| Componentes     | Vue Test Utils sobre el DOM: accesibilidad y contrato (props/eventos)                           | `BaseModal`, `BaseInput`, `ErrorBoundary`, `TaskForm`                      |
| Infraestructura | Cliente HTTP y **contrato** del servidor simulado (lo que un backend real también debe cumplir) | `core/http/client.spec.ts`, `mocks/server.spec.ts`                         |
| Integración     | La app **entera** (router, Pinia y servidor simulado reales) recorriendo flujos de usuario      | `app/app.spec.ts`                                                          |

```bash
npm test                              # todo
npx vitest run src/features/boards    # una carpeta
npx vitest run -t "rollback"          # por nombre
npm run test:coverage                 # cobertura (informe en coverage/)
```

Los tests no usan temporizadores reales ni red; el backend de los tests tiene latencia 0 y storage en memoria. Las convenciones (nombres, helpers, qué se evita y por qué) están en [`docs/architecture.md`](docs/architecture.md#10-estrategia-de-tests).

## Variables de entorno

Se leen en un solo lugar (`src/core/config.ts`). Copiá `.env.example` a `.env.local` para cambiarlas.

| Variable            | Por defecto | Efecto                                                                              |
| ------------------- | ----------- | ----------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL` | `/api`      | Prefijo de todas las requests                                                       |
| `VITE_ENABLE_MOCKS` | `true`      | Con `false` no se carga el servidor simulado y la app habla con `VITE_API_BASE_URL` |

## Conectar una API real

1. Poné en `.env.local`: `VITE_ENABLE_MOCKS=false` y `VITE_API_BASE_URL=https://tu-api.example/v1`.
2. Implementá este contrato (es exactamente el que cumple el servidor simulado y verifica `src/mocks/server.spec.ts`). Autenticación con `Authorization: Bearer <token>`; los errores son JSON `{ "message": string, "code"?: string, "details"?: … }`.

| Método y ruta                                   | Permiso        | Respuestas                                |
| ----------------------------------------------- | -------------- | ----------------------------------------- |
| `POST /auth/login` `{ email, password }`        | pública        | 200 `{ token, user }` · 401 · 422         |
| `POST /auth/logout`                             | sesión         | 204                                       |
| `GET /auth/me`                                  | sesión         | 200 `User` · 401                          |
| `GET /users`                                    | sesión         | 200 `User[]`                              |
| `PATCH /users/:id` `{ role }`                   | `team:manage`  | 200 `User` · 404 · 409 (rol propio) · 422 |
| `GET /boards`                                   | sesión         | 200 `BoardSummary[]`                      |
| `POST /boards` `{ name, description? }`         | `board:create` | 201 `BoardSummary` · 422                  |
| `GET /boards/:id`                               | sesión         | 200 `{ board, columns, tasks }` · 404     |
| `DELETE /boards/:id`                            | `board:delete` | 204 · 404                                 |
| `POST /boards/:id/tasks` `{ columnId, title… }` | `task:write`   | 201 `Task` · 404 · 422                    |
| `PATCH /tasks/:id` (campos parciales)           | `task:write`   | 200 `Task` · 404 · 422                    |
| `POST /tasks/:id/move` `{ columnId, index }`    | `task:write`   | 200 `Task` · 404 · 422                    |
| `DELETE /tasks/:id`                             | `task:write`   | 204 · 404                                 |

Los permisos se validan **también en el servidor** (403): ocultar un botón en la interfaz no protege nada. Los tipos (`User`, `Board`, `Column`, `Task`…) están en `src/features/*/domain/types.ts`. Ante un `401` el cliente cierra la sesión local, avisa y lleva al login recordando la pantalla de origen.

Si la API vive en otro origen durante el desarrollo, habilitá CORS en ella o agregá un proxy a `vite.config.ts`: `server: { proxy: { '/api': 'http://localhost:3000' } }`.

## Deploy

```bash
npm run build      # genera dist/ (con sourcemaps)
npm run preview    # para probarlo antes de publicar
```

`dist/` es un sitio estático. Con los mocks activos (el valor por defecto) funciona en cualquier hosting estático **sin backend**: sirve como demo en línea del proyecto. Necesita que el servidor devuelva `index.html` para cualquier ruta de la app (_SPA fallback_):

- **Netlify / Cloudflare Pages**: archivo `public/_redirects` con `/* /index.html 200`.
- **Vercel**: `rewrites` hacia `/index.html` en `vercel.json`.
- **nginx**: `location / { try_files $uri /index.html; }`.
- **GitHub Pages**: no soporta _fallback_; copiá `dist/index.html` a `dist/404.html` como parche.

Si se publica en una subcarpeta, compilá con `vite build --base=/subcarpeta/` (el router usa `import.meta.env.BASE_URL`).

## Límites conocidos

Están explicados, con su justificación, en [`docs/decisions.md`](docs/decisions.md#límites-conocidos). Los principales:

- Dos escrituras en vuelo sobre el **mismo campo** de una tarjeta se resuelven con «gana la última».
- El arrastre es nativo de HTML5 (mouse): en pantallas táctiles se usan los botones de mover.
- Con filtros activos no se puede reordenar (los índices de la lista visible no son los del tablero).
- Los textos están en español, sin capa de i18n.
- No hay tests E2E con un navegador real; la integración se prueba en jsdom.
- El token de sesión vive en `localStorage` (aceptable para la demo; en producción corresponde una cookie `HttpOnly`).

## Documentación

| Documento                                      | Para qué sirve                                                                 |
| ---------------------------------------------- | ------------------------------------------------------------------------------ |
| [`docs/architecture.md`](docs/architecture.md) | Capas, flujo de datos, estado, escrituras optimistas, router, errores, tests   |
| [`docs/decisions.md`](docs/decisions.md)       | Decisiones (ADR) con contexto, alternativas y consecuencias; límites conocidos |
| [`docs/concept-map.md`](docs/concept-map.md)   | Cada concepto del laboratorio → dónde se usa en TaskFlow                       |
| [`docs/study-path.md`](docs/study-path.md)     | Ruta de estudio, ejercicios para romper el código y preguntas de entrevista    |
