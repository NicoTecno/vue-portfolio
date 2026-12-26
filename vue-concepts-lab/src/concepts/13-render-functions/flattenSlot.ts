import { Comment, Fragment, isVNode, type VNode } from 'vue'

/**
 * Aplana el contenido de un slot: reemplaza los `Fragment` (lo que produce un `v-for`) por sus
 * hijos y descarta los comentarios (lo que produce un `v-if` falso).
 */
export function flattenSlot(nodes: readonly VNode[]): VNode[] {
  return nodes.flatMap((node) => {
    if (node.type === Comment) return []
    if (node.type === Fragment && Array.isArray(node.children)) {
      return flattenSlot(node.children.filter(isVNode))
    }
    return [node]
  })
}
