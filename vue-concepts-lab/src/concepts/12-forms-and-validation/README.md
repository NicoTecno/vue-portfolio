# 12 · Formularios y validación

**Qué demuestra:** un formulario real, sin librerías, en tres capas que se testean por separado.

| Capa   | Archivo         | Responsabilidad                                                                                                     |
| ------ | --------------- | ------------------------------------------------------------------------------------------------------------------- |
| Reglas | `validators.ts` | Funciones puras `valor → mensaje \| undefined` (`required`, `minLength`, `emailFormat`, `sameAs`, `mustBeTrue`)     |
| Estado | `useForm.ts`    | `useField` (valor, error calculado, tocado, dirty) y `useForm` (validez global, tocar todo, reset, primer inválido) |
| UI     | `TextField.vue` | Campo accesible (`useId`, `aria-invalid`, `aria-describedby`) con `defineExpose({ focus })`                         |

`Demo.vue` los compone: al enviar con errores, marca todo como tocado y **enfoca el primer campo inválido**.

**Probalo:** tocá un campo y salí sin escribir (aparece el error); escribí « Nico » en Nombre: `v-model.trim` lo emite sin espacios.

**Nota de diseño:** `useField` está pensado para valores primitivos (usa `shallowRef`). Para formularios grandes con esquemas, listas dinámicas o validación asíncrona, conviene evaluar VeeValidate o FormKit — la base conceptual es la misma.
