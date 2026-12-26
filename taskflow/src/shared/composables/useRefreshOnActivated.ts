import { onActivated } from 'vue'

/**
 * Para componentes dentro de `<KeepAlive>`: ejecuta `refresh` cada vez que el componente VUELVE a
 * mostrarse (stale-while-revalidate: se ven los datos de antes y se actualizan en segundo plano).
 *
 * `onActivated` también se dispara en el primer montaje, pero ahí los datos ya se están cargando
 * (`onMounted`), así que esa primera activación se omite.
 */
export function useRefreshOnActivated(refresh: () => void): void {
  let isFirstActivation = true

  onActivated(() => {
    if (isFirstActivation) {
      isFirstActivation = false
      return
    }
    refresh()
  })
}
