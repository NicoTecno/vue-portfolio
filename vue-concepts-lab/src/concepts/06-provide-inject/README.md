# 06 · Provide / inject y compound components

**Qué demuestra:** compartir contexto con descendientes sin prop drilling y construir una API declarativa (`AppTabs` + `AppTab` + `AppTabPanel`).

| Archivo                                           | Rol                                                                                             |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `tabsContext.ts`                                  | `InjectionKey` tipada + `useTabsContext()` que falla con un mensaje claro                       |
| `AppTabs.vue`                                     | Raíz: dueña del estado (`defineModel`), provee el contexto y maneja el teclado (← → Home End)   |
| `AppTab.vue` / `AppTabPanel.vue`                  | Consumidoras: leen el contexto y enlazan `aria-controls` ↔ `aria-labelledby` con `useId`        |
| `scope.ts`, `ScopeProvider.vue`, `ScopeBadge.vue` | Muestran que el provide más cercano gana y que se debe proveer un ref para mantener reactividad |
| `provide-inject.spec.ts`                          | Harness con `h()`, teclado, aria y el caso de uso fuera de la raíz                              |

**Probalo:** escribí en el campo de la pestaña "Actividad", cambiá de pestaña y volvé: el texto sigue ahí (`v-show`).
