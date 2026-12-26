# 03 · Props, eventos y v-model

**Qué demuestra:** el contrato público de un componente y el flujo de datos de un solo sentido.

| Archivo                     | Rol                                                                                                                         |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `QuantityStepper.vue`       | Props tipadas con defaults por desestructuración (3.5), evento tipado, `defineModel` con `set` y modificador propio `.wrap` |
| `CollapsiblePanel.vue`      | Modelo con nombre (`v-model:open`) y accesibilidad (`aria-expanded`, `aria-controls`, `useId`)                              |
| `props-emits-model.spec.ts` | Cómo testear `v-model` con Vue Test Utils (el "padre" devuelve el valor emitido)                                            |

**Probalo:** llevá "Adultos" hasta el máximo: el valor se frena y aparece el evento `limit`. En "Habitaciones" el modificador `.wrap` hace que dé la vuelta.

**Nota:** con sintaxis de tipos (`defineProps<…>()`) no hay validadores en runtime; si los necesitás, usá la declaración por objeto (`defineProps({ x: { validator } })`).
