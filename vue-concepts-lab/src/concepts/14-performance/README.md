# 14 · Performance: shallowRef, v-memo y virtualización

**Qué demuestra:** las tres palancas más efectivas de Vue para pantallas con muchos datos — y cómo comprobar que funcionan.

| Archivo               | Rol                                                                                                               |
| --------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `virtualWindow.ts`    | `computeWindow()` pura: qué filas dibujar según scroll, alto y _overscan_                                         |
| `useVirtualList.ts`   | Composable que expone el tramo visible (`visible`, `range`, `onScroll`)                                           |
| `Demo.vue`            | (1) `ref` vs `shallowRef` + `triggerRef`, (2) `v-memo` con contador de re-renders, (3) 10.000 filas virtualizadas |
| `performance.spec.ts` | Matemática de la ventana y semántica exacta de `shallowRef`                                                       |

**Probalo:** en el punto 2, elegí filas con y sin `v-memo`: el mensaje muestra cuántas filas se re-renderizaron (2 contra 2000). En el punto 3 mirá cuántos `<li>` hay realmente en el DOM.

**Regla:** primero medí (Vue DevTools → _Performance_, Chrome → _Performance_), después optimizá lo que el perfil señale.
