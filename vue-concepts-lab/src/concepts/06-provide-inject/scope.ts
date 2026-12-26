import type { InjectionKey, Ref } from 'vue'

/** Se provee un ref de solo lectura para que el valor siga siendo reactivo en los descendientes. */
export const scopeKey: InjectionKey<Readonly<Ref<string>>> = Symbol('scope')
