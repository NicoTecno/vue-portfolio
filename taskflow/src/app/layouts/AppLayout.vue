<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { ROLE_LABELS, useAuthStore, type Permission } from '@/features/auth'
import { useOnlineStatus } from '@/shared/composables/useOnlineStatus'
import BaseAvatar from '@/shared/ui/BaseAvatar.vue'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseIcon, { type IconName } from '@/shared/ui/BaseIcon'
import ErrorBoundary from '@/shared/ui/ErrorBoundary.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const online = useOnlineStatus()

/** Entradas del menú. Las que exigen un permiso solo aparecen para quien lo tiene. */
const NAV_ITEMS: readonly {
  name: string
  label: string
  icon: IconName
  permission?: Permission
}[] = [
  { name: 'boards', label: 'Tableros', icon: 'board' },
  { name: 'team', label: 'Equipo', icon: 'users', permission: 'team:view' },
  { name: 'settings', label: 'Ajustes', icon: 'sliders' },
]

const navItems = computed(() =>
  NAV_ITEMS.filter((item) => !item.permission || auth.hasPermission(item.permission)),
)

/* ───────────── Accesibilidad de una SPA ─────────────
 * La página no se recarga al navegar, así que un lector de pantalla no se entera de que cambió de
 * pantalla. Al cambiar de página (no de modal ni de filtro) se anuncia el título y se mueve el foco
 * al contenido principal. */
const mainElement = useTemplateRef<HTMLElement>('main-element')
const announcement = ref('')

// matched[0] es este layout; matched[1] es la «página». Un modal es una ruta hija (matched[2]).
const pageKey = computed(() => route.matched[1]?.name ?? route.name)

watch(pageKey, async () => {
  announcement.value = typeof route.meta.title === 'string' ? route.meta.title : ''
  await nextTick()
  mainElement.value?.focus({ preventScroll: true })
})

/** «Saltar al contenido»: se maneja a mano para no agregar `#main` a la URL ni al historial. */
function skipToContent() {
  mainElement.value?.focus()
}

async function logout() {
  await auth.logout()
  await router.replace({ name: 'login' })
}
</script>

<template>
  <div class="shell">
    <a class="skip-link" href="#main" @click.prevent="skipToContent">Saltar al contenido</a>

    <header class="shell__header">
      <RouterLink :to="{ name: 'boards' }" class="brand">
        <BaseIcon name="board" :size="22" />
        TaskFlow
      </RouterLink>

      <nav class="nav" aria-label="Principal">
        <RouterLink
          v-for="item in navItems"
          :key="item.name"
          :to="{ name: item.name }"
          class="nav__link"
        >
          <BaseIcon :name="item.icon" :size="18" />
          <span>{{ item.label }}</span>
        </RouterLink>
      </nav>

      <div v-if="auth.user" class="user">
        <BaseAvatar :name="auth.user.name" :size="30" />
        <div class="user__info">
          <span class="user__name">{{ auth.user.name }}</span>
          <BaseBadge tone="info">{{ ROLE_LABELS[auth.user.role] }}</BaseBadge>
        </div>
        <BaseButton variant="ghost" size="sm" aria-label="Cerrar sesión" @click="logout">
          <BaseIcon name="logout" :size="18" />
        </BaseButton>
      </div>
    </header>

    <p v-if="!online" class="offline" role="status">
      Sin conexión: los cambios no se van a guardar hasta que vuelva internet.
    </p>

    <main id="main" ref="main-element" class="shell__main" tabindex="-1">
      <!-- Un error de render en una pantalla queda contenido acá: el menú sigue funcionando. -->
      <ErrorBoundary :reset-key="route.path">
        <RouterView v-slot="{ Component }">
          <!-- La lista de tableros se conserva viva al visitar un tablero (ver BoardsListView). -->
          <KeepAlive include="BoardsListView">
            <component :is="Component" />
          </KeepAlive>
        </RouterView>
      </ErrorBoundary>
    </main>

    <p class="visually-hidden" role="status">{{ announcement }}</p>
  </div>
</template>

<style scoped>
.shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.skip-link {
  position: absolute;
  top: var(--space-2);
  left: var(--space-2);
  z-index: calc(var(--z-header) + 1);
  padding: var(--space-2) var(--space-4);
  color: var(--color-on-primary);
  text-decoration: none;
  background: var(--color-primary);
  border-radius: var(--radius-md);
  transform: translateY(-200%);
}

.skip-link:focus-visible {
  transform: translateY(0);
}

.shell__header {
  position: sticky;
  top: 0;
  z-index: var(--z-header);
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3) var(--space-5);
  align-items: center;
  padding: var(--space-3) var(--space-5);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.brand {
  display: inline-flex;
  gap: var(--space-2);
  align-items: center;
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--color-text);
  text-decoration: none;
}

.nav {
  display: flex;
  flex: 1;
  gap: var(--space-1);
}

.nav__link {
  display: inline-flex;
  gap: var(--space-2);
  align-items: center;
  padding: var(--space-2) var(--space-3);
  font-weight: 600;
  color: var(--color-text-muted);
  text-decoration: none;
  border-radius: var(--radius-md);
}

.nav__link:hover {
  color: var(--color-text);
  background: var(--color-surface-muted);
}

/* `router-link-active` lo agrega el router a la sección actual (también en /boards/:id). */
.nav__link.router-link-active {
  color: var(--color-primary);
  background: var(--color-primary-soft);
}

.user {
  display: flex;
  gap: var(--space-3);
  align-items: center;
}

.user__info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  align-items: flex-start;
}

.user__name {
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.1;
}

.offline {
  padding: var(--space-2) var(--space-5);
  margin: 0;
  font-size: 0.9rem;
  color: var(--color-warning);
  text-align: center;
  background: var(--color-warning-soft);
}

.shell__main {
  flex: 1;
  width: 100%;
  max-width: 90rem;
  padding: var(--space-5);
  margin: 0 auto;
}

.shell__main:focus {
  outline: none;
}
</style>
