# 13 · Render functions y componentes dinámicos

**Qué demuestra:** el nivel por debajo de los templates y los pocos casos donde conviene bajar a él.

| Archivo                    | Rol                                                                                      |
| -------------------------- | ---------------------------------------------------------------------------------------- |
| `DynamicHeading.ts`        | Componente funcional tipado con `FunctionalComponent<Props>`: `h1…h6` según una prop     |
| `flattenSlot.ts`           | Aplana `Fragment` (de `v-for`) y descarta `Comment` (de `v-if` falso)                    |
| `SeparatedList.ts`         | `defineComponent` + `h()` que intercala un separador entre los hijos de un slot          |
| `views.ts`                 | Registro de componentes con `markRaw` para usar con `<component :is>`                    |
| `render-functions.spec.ts` | `it.each`, `h(Fragment)`, `h(Comment)` y chequeo de que los componentes no son reactivos |

**Probalo:** agregá y quitá tags en la demo y activá/desactivá el `v-if`: los separadores se recalculan solos.

**Criterio:** si un template lo resuelve, usá el template (el compilador lo optimiza y es más legible). Bajá a `h()` cuando necesitás _programar_ la estructura.
