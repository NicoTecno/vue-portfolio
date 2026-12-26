import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Role, User } from '@/features/auth'
import { useLoadable } from '@/shared/composables/useLoadable'
import { teamApi } from '../api/teamApi'

/**
 * Personas del equipo. Lo usan la pantalla de Equipo (administración) y los tableros
 * (para mostrar a quién está asignada cada tarjeta).
 */
export const useTeamStore = defineStore('team', () => {
  const members = ref<User[]>([])
  const loader = useLoadable()
  /** Personas con un cambio de rol en curso (su selector se deshabilita hasta que termine). */
  const updatingIds = ref<string[]>([])

  const byId = computed(() => new Map(members.value.map((member) => [member.id, member] as const)))

  function find(id: string | null | undefined): User | undefined {
    return id ? byId.value.get(id) : undefined
  }

  function isUpdating(id: string): boolean {
    return updatingIds.value.includes(id)
  }

  async function fetchMembers(): Promise<void> {
    const result = await loader.run((signal) => teamApi.list(signal))
    if (result) members.value = result
  }

  // Quienes solo necesitan nombres y avatares reutilizan la lista ya cargada (y la carga en vuelo).
  let inFlight: Promise<void> | undefined
  function ensureLoaded(): Promise<void> {
    if (loader.status.value === 'success') return Promise.resolve()
    inFlight ??= fetchMembers().finally(() => {
      inFlight = undefined
    })
    return inFlight
  }

  /**
   * Cambio de rol optimista: la UI refleja el nuevo rol al instante y, si el servidor lo rechaza,
   * vuelve al anterior (solo si nadie lo cambió mientras tanto) y relanza el error.
   */
  async function changeRole(userId: string, role: Role): Promise<void> {
    const current = find(userId)
    if (!current || current.role === role) return

    const previousRole = current.role
    const setRole = (value: Role) => {
      members.value = members.value.map((member) =>
        member.id === userId ? { ...member, role: value } : member,
      )
    }

    setRole(role)
    updatingIds.value = [...updatingIds.value, userId]

    try {
      const saved = await teamApi.updateRole(userId, role)
      members.value = members.value.map((member) => (member.id === saved.id ? saved : member))
    } catch (error) {
      if (find(userId)?.role === role) setRole(previousRole)
      throw error
    } finally {
      updatingIds.value = updatingIds.value.filter((id) => id !== userId)
    }
  }

  /** Olvida los datos (al cerrar sesión). */
  function clear(): void {
    loader.reset()
    members.value = []
    updatingIds.value = []
  }

  return {
    members,
    status: loader.status,
    error: loader.error,
    isLoading: loader.isLoading,
    find,
    isUpdating,
    fetchMembers,
    ensureLoaded,
    changeRole,
    clear,
  }
})
