# 11 · Vue Router: la URL como estado

**Qué demuestra:** que filtros, orden y página pertenecen a la URL (compartibles, recargables, con botón «Atrás» funcionando) y cómo proteger cambios sin guardar.

| Archivo                     | Rol                                                                                                            |
| --------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `useRouteQuery.ts`          | Query param como `WritableComputedRef` con _codecs_ (string / number) y valores por defecto omitidos de la URL |
| `useUnsavedChangesGuard.ts` | `onBeforeRouteLeave` con confirmación inyectable                                                               |
| `catalogData.ts`            | `queryCatalog()` pura: filtrar → ordenar → paginar                                                             |
| `Demo.vue`                  | Pantalla completa conectada a la URL                                                                           |
| `router-url-state.spec.ts`  | Router real con `createMemoryHistory`; guards verificados con `isNavigationFailure`                            |

**Probalo:** buscá algo, avanzá de página y recargá el navegador: seguís en el mismo lugar. Escribí un borrador y hacé clic en «Ir al inicio»: pide confirmación.

> Los guards globales (`beforeEach`), `meta`, rutas anidadas y _lazy loading_ de rutas se muestran en el proyecto final **TaskFlow**.
