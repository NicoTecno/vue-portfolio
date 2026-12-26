# 07 · Directivas personalizadas y plugins

**Qué demuestra:** las dos puertas de extensión de Vue — directivas para el DOM y plugins para la app completa.

| Archivo                          | Rol                                                                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `directives.ts`                  | `v-focus`, `v-click-outside` (con `updated` y limpieza) y `v-long-press`; estado por elemento en `WeakMap`          |
| `i18n.ts`                        | Plugin: `createI18n()` + `install(app)` (provide, `$t`) + `useI18n()` + augmentation de `ComponentCustomProperties` |
| `I18nProbe.vue`                  | Consume el plugin con composable y con `$t`                                                                         |
| `Demo.vue`                       | Monta el plugin en una **mini-app aislada** (`createApp().use()`), técnica útil para widgets embebidos              |
| `directives-and-plugins.spec.ts` | `withDirectives` + render functions, fake timers y verificación de limpieza                                         |

**Probalo:** abrí el menú, hacé clic afuera (se cierra) y mirá que el input se enfocó solo; después cambiá el idioma en la mini-app.
