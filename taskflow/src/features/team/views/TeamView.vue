<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, onMounted } from 'vue'
import { getErrorMessage } from '@/core/http'
import { ROLE_LABELS, ROLES, useAuthStore, type Role, type User } from '@/features/auth'
import { useToast } from '@/shared/toast'
import BaseAvatar from '@/shared/ui/BaseAvatar.vue'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseSelect from '@/shared/ui/BaseSelect.vue'
import BaseSkeleton from '@/shared/ui/BaseSkeleton.vue'
import DataTable from '@/shared/ui/DataTable.vue'
import type { DataTableColumn } from '@/shared/ui/dataTableTypes'
import EmptyState from '@/shared/ui/EmptyState.vue'
import { useTeamStore } from '../stores/useTeamStore'

const auth = useAuthStore()
const team = useTeamStore()
const toast = useToast()
const { members, status, error } = storeToRefs(team)

const canManage = computed(() => auth.hasPermission('team:manage'))

const columns: DataTableColumn<User>[] = [
  { key: 'name', label: 'Persona' },
  { key: 'email', label: 'Email' },
  { key: 'role', label: 'Rol' },
]

const roleOptions = ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] }))

onMounted(() => {
  void team.fetchMembers()
})

async function onRoleChange(member: User, role: Role) {
  try {
    await team.changeRole(member.id, role)
    toast.success(`${member.name} ahora tiene el rol «${ROLE_LABELS[role]}».`)
  } catch (failure) {
    toast.error(getErrorMessage(failure, 'No pudimos cambiar el rol.'))
  }
}
</script>

<template>
  <section class="page" aria-labelledby="team-title">
    <header class="page__header">
      <div>
        <h1 id="team-title" class="page__title">Equipo</h1>
        <p class="page__subtitle">
          Quién tiene acceso y con qué rol. Lo que puede hacer cada rol se define en un único lugar:
          la función <code>can()</code>.
        </p>
      </div>
    </header>

    <div v-if="status === 'loading' && members.length === 0" class="stack" aria-busy="true">
      <BaseSkeleton v-for="n in 3" :key="n" height="3rem" />
    </div>

    <EmptyState
      v-else-if="status === 'error'"
      icon="alert"
      title="No pudimos cargar el equipo"
      :description="error ?? undefined"
    >
      <template #actions>
        <BaseButton variant="primary" @click="team.fetchMembers()">Reintentar</BaseButton>
      </template>
    </EmptyState>

    <DataTable v-else :rows="members" :columns="columns" caption="Integrantes del equipo">
      <template #cell="{ row, column }">
        <span v-if="column.key === 'name'" class="person">
          <BaseAvatar :name="row.name" />
          <span>{{ row.name }}</span>
          <BaseBadge v-if="row.id === auth.user?.id" tone="info">Vos</BaseBadge>
        </span>

        <template v-else-if="column.key === 'role'">
          <BaseSelect
            v-if="canManage"
            :model-value="row.role"
            :options="roleOptions"
            :label="`Rol de ${row.name}`"
            hide-label
            :disabled="row.id === auth.user?.id || team.isUpdating(row.id)"
            @update:model-value="onRoleChange(row, $event)"
          />
          <BaseBadge v-else>{{ ROLE_LABELS[row.role] }}</BaseBadge>
        </template>

        <template v-else>{{ row[column.key] }}</template>
      </template>
    </DataTable>

    <p v-if="canManage" class="hint">
      No podés cambiar tu propio rol: así nunca te quedás sin administradores por accidente.
    </p>
  </section>
</template>

<style scoped>
.person {
  display: inline-flex;
  gap: var(--space-3);
  align-items: center;
}

.hint {
  margin: 0;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}
</style>
