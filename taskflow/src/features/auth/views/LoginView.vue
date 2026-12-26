<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getErrorMessage } from '@/core/http'
import { useSimulation } from '@/core/simulation'
import BaseButton from '@/shared/ui/BaseButton.vue'
import LoginForm from '../components/LoginForm.vue'
import { DEMO_ACCOUNTS } from '../domain/demoAccounts'
import { safeRedirectPath } from '../domain/redirect'
import { ROLE_LABELS, type Credentials } from '../domain/types'
import { useAuthStore } from '../stores/useAuthStore'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

// Los atajos de cuentas demo solo se ofrecen si hay un backend simulado (provisto por la app).
const isDemo = useSimulation() !== undefined

const loading = ref(false)
const errorMessage = ref<string>()

async function signIn(credentials: Credentials) {
  loading.value = true
  errorMessage.value = undefined

  try {
    await auth.login(credentials)
    // `redirect` viene de la URL (entrada del usuario): solo se aceptan rutas internas.
    await router.replace(safeRedirectPath(route.query.redirect))
  } catch (error) {
    errorMessage.value = getErrorMessage(error, 'No pudimos iniciar sesión. Probá de nuevo.')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login">
    <h1 class="login__title">Iniciar sesión</h1>

    <LoginForm :loading="loading" :error="errorMessage" @submit="signIn" />

    <section v-if="isDemo" class="demo" aria-labelledby="demo-title">
      <h2 id="demo-title" class="demo__title">Cuentas de demostración</h2>
      <p class="demo__hint">
        Entrá con un clic. Cada rol ve y puede hacer cosas distintas. Contraseña de todas:
        <code>demo1234</code>.
      </p>
      <ul class="demo__list">
        <li v-for="account in DEMO_ACCOUNTS" :key="account.id">
          <BaseButton
            size="sm"
            :disabled="loading"
            @click="signIn({ email: account.email, password: account.password })"
          >
            {{ account.name }} · {{ ROLE_LABELS[account.role] }}
          </BaseButton>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.login {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.login__title {
  margin: 0;
  font-size: 1.4rem;
}

.demo {
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
}

.demo__title {
  margin: 0 0 var(--space-2);
  font-size: 0.95rem;
}

.demo__hint {
  margin: 0 0 var(--space-3);
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.demo__list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  padding: 0;
  margin: 0;
  list-style: none;
}
</style>
