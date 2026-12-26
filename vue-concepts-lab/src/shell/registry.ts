import type { Component } from 'vue'
import type { ConceptEntry, ConceptMeta } from './types'

// Vite resuelve estos globs en build time: agregar una carpeta en `src/concepts`
// alcanza para que aparezca en el laboratorio, sin registrar nada a mano.
const metaModules = import.meta.glob<{ default: ConceptMeta }>('../concepts/*/meta.ts', {
  eager: true,
})
const demoLoaders = import.meta.glob<{ default: Component }>('../concepts/*/Demo.vue')

/** `../concepts/01-reactivity/meta.ts` → `01-reactivity` */
const folderOf = (path: string): string => path.split('/').at(-2) ?? ''

function buildRegistry(): ConceptEntry[] {
  return Object.entries(metaModules)
    .map(([path, module]): ConceptEntry => {
      const folder = folderOf(path)
      const loader = demoLoaders[`../concepts/${folder}/Demo.vue`]
      if (!loader) {
        throw new Error(`[registry] Falta Demo.vue en src/concepts/${folder}`)
      }
      return {
        meta: module.default,
        folder,
        loadDemo: () => loader().then((demo) => demo.default),
      }
    })
    .sort((a, b) => a.meta.order - b.meta.order)
}

export const registry: readonly ConceptEntry[] = buildRegistry()

export function findConcept(id: string): ConceptEntry | undefined {
  return registry.find((entry) => entry.meta.id === id)
}
