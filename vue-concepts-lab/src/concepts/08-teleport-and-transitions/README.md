# 08 · Teleport y transiciones

**Qué demuestra:** UI superpuesta correcta (modal accesible) y animación declarativa de entradas, salidas y reordenamientos.

| Archivo                            | Rol                                                                                                                                                    |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ModalDialog.vue`                  | `Teleport to="body"` + `Transition`, `v-model`, Escape, clic en el fondo, foco al abrir y restauración al cerrar, slot con scope `#footer="{ close }"` |
| `shuffle.ts`                       | Fisher–Yates con generador inyectable (testeable)                                                                                                      |
| `Demo.vue`                         | Modal + `TransitionGroup` con animación de movimiento                                                                                                  |
| `teleport-and-transitions.spec.ts` | Consulta del DOM teleportado en `document.body`; `Transition` queda stubbeado por Vue Test Utils                                                       |

**Probalo:** mezclá la lista (los elementos se deslizan a su nueva posición) y quitá uno del medio (los demás se cierran sin saltos).
