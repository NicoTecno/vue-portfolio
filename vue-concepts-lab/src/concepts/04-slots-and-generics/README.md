# 04 · Slots con scope y componentes genéricos

**Qué demuestra:** reutilización por composición. `DataList` no sabe nada de usuarios ni de productos: el padre aporta los datos y cómo se dibuja cada fila.

| Archivo                      | Rol                                                                                                      |
| ---------------------------- | -------------------------------------------------------------------------------------------------------- |
| `DataList.vue`               | `<script setup generic="T extends { id }">`, `defineSlots` con slots opcionales, fallback y estado vacío |
| `Demo.vue`                   | El mismo componente con `User` y con `Product`; `item` queda tipado en cada uso                          |
| `slots-and-generics.spec.ts` | Slots como funciones (`h()`), fallbacks, header condicional y evento `select`                            |

**Probalo:** filtrá productos hasta que no queden: aparece el slot `#empty` del padre en lugar del fallback.
