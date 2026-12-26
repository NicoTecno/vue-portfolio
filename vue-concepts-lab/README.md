# Vue Concepts Lab

Laboratorio de **14 miniproyectos**, uno por concepto clave de Vue 3. Cada concepto es una carpeta autocontenida con demo en vivo, explicación, errores comunes, tests y README. El proyecto final que los integra a todos está en [`../taskflow`](../taskflow).

> Stack: Vue 3.5 · TypeScript (strict) · Vite 7 · Pinia 3 · Vue Router 4 · Vitest 3 + Vue Test Utils · ESLint 9 (flat config) + Prettier

## Cómo correrlo

```bash
npm install
npm run dev          # laboratorio en http://localhost:5173
npm test             # todos los tests (Vitest)
npm run type-check   # vue-tsc
npm run lint:check   # ESLint
npm run format:check # Prettier (npm run format lo aplica)
npm run build
```

Requiere Node `^20.19.0` o `>=22.12.0`.

## Los 14 conceptos

|   # | Concepto                                                                 | Qué demuestra                                                             | Nivel      |
| --: | ------------------------------------------------------------------------ | ------------------------------------------------------------------------- | ---------- |
|  01 | [Sistema de reactividad](src/concepts/01-reactivity)                     | `ref`/`reactive`/`computed`/`watch`, cacheo, batching, `onWatcherCleanup` | básico     |
|  02 | [Ciclo de vida y limpieza](src/concepts/02-lifecycle)                    | Hooks, `useTemplateRef`, `KeepAlive`, limpieza de timers                  | básico     |
|  03 | [Props, eventos y v-model](src/concepts/03-props-emits-model)            | `defineProps` / `defineEmits` / `defineModel`, modificadores propios      | básico     |
|  04 | [Slots con scope y genéricos](src/concepts/04-slots-and-generics)        | `defineSlots`, `<script generic>`                                         | intermedio |
|  05 | [Composables](src/concepts/05-composables)                               | `toValue`, `onScopeDispose`, `AbortController`, `withSetup`               | intermedio |
|  06 | [Provide / inject](src/concepts/06-provide-inject)                       | `InjectionKey`, compound components accesibles                            | intermedio |
|  07 | [Directivas y plugins](src/concepts/07-directives-and-plugins)           | Directivas con ciclo de vida, `app.use`, augmentation de tipos            | intermedio |
|  08 | [Teleport y transiciones](src/concepts/08-teleport-and-transitions)      | Modal accesible, `Transition`, `TransitionGroup`                          | intermedio |
|  09 | [Async, Suspense y error boundaries](src/concepts/09-async-and-suspense) | `defineAsyncComponent`, `await` en setup, `onErrorCaptured`               | avanzado   |
|  10 | [Pinia](src/concepts/10-pinia-state)                                     | Options vs setup stores, composición, `$onAction`                         | intermedio |
|  11 | [Vue Router: URL como estado](src/concepts/11-router-url-state)          | Query sync, `onBeforeRouteLeave`                                          | intermedio |
|  12 | [Formularios y validación](src/concepts/12-forms-and-validation)         | Validadores puros, `useField`, campos accesibles                          | intermedio |
|  13 | [Render functions](src/concepts/13-render-functions)                     | `h()`, funcionales, `Fragment`, `<component :is>`                         | avanzado   |
|  14 | [Performance](src/concepts/14-performance)                               | `shallowRef`, `v-memo`, virtualización                                    | avanzado   |

## Cómo está armado

```
src/
├── shell/            # La "app" del laboratorio: listado, vista de concepto, router y registro
│   ├── registry.ts   # Descubre conceptos con import.meta.glob (no se registra nada a mano)
│   └── types.ts      # ConceptMeta + defineConcept()
├── testing/          # Helpers de tests (withSetup, deferred)
└── concepts/
    └── NN-nombre/
        ├── meta.ts   # Título, resumen, APIs, aprendizajes, errores comunes
        ├── Demo.vue  # La demo en vivo (se carga con lazy loading)
        ├── *.ts/vue  # Código del concepto
        ├── *.spec.ts # Tests
        └── README.md
```

**Agregar un concepto nuevo:** crear `src/concepts/15-mi-concepto/` con `meta.ts` y `Demo.vue`. Aparece solo en el listado, y `registry.spec.ts` valida que `meta` esté completo y que la carpeta siga la convención `NN-id`.

## Ruta de estudio sugerida

1. **Fundamentos (01–03):** reactividad, ciclo de vida, contrato de un componente.
2. **Reutilización (04–07):** slots y genéricos, composables, provide/inject, directivas y plugins.
3. **Experiencia de usuario (08, 12):** teleport/transiciones y formularios.
4. **Datos y rutas (09–11):** asincronía, estado global, URL como estado.
5. **Nivel avanzado (13–14):** render functions y performance.
6. Después, el proyecto final: [`../taskflow`](../taskflow) (cada concepto aparece aplicado; ver su `docs/concept-map.md`).
