import type { Component } from 'vue'

export type ConceptLevel = 'basico' | 'intermedio' | 'avanzado'

export interface ConceptMeta {
  /** Slug estable; coincide con el sufijo de la carpeta (`01-reactivity` → `reactivity`). */
  id: string
  /** Posición en la ruta de estudio; coincide con el prefijo numérico de la carpeta. */
  order: number
  title: string
  /** Una o dos frases: qué se aprende con esta demo. */
  summary: string
  level: ConceptLevel
  /** APIs y features de Vue que aparecen en la demo. */
  vueApis: readonly string[]
  /** Ideas clave que el lector debería llevarse (3 a 5). */
  takeaways: readonly string[]
  /** Errores típicos que la demo ayuda a evitar (2 a 4). */
  pitfalls: readonly string[]
  /** Link a la documentación oficial. */
  docs: string
}

export interface ConceptEntry {
  meta: ConceptMeta
  /** Nombre de la carpeta, p. ej. `01-reactivity`. */
  folder: string
  /** Carga perezosa del componente `Demo.vue`. */
  loadDemo: () => Promise<Component>
}

/** Helper para que `meta.ts` tenga tipado completo y autocompletado. */
export const defineConcept = (meta: ConceptMeta): ConceptMeta => meta
