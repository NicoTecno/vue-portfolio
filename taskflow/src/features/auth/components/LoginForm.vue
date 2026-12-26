<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { useField, useForm } from '@/shared/composables/useForm'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseInput from '@/shared/ui/BaseInput.vue'
import { emailFormat, required } from '@/shared/utils/validators'
import type { Credentials } from '../domain/types'

const { loading = false, error } = defineProps<{
  loading?: boolean
  /** Error devuelto por el servidor (credenciales incorrectas, sin red…). */
  error?: string
}>()

const emit = defineEmits<{
  submit: [credentials: Credentials]
}>()

const email = useField('', [required('Ingresá tu email.'), emailFormat()])
const password = useField('', [required('Ingresá tu contraseña.')])
const form = useForm({ email, password })

const emailInput = useTemplateRef<InstanceType<typeof BaseInput>>('email-input')
const passwordInput = useTemplateRef<InstanceType<typeof BaseInput>>('password-input')

function onSubmit() {
  form.touchAll()

  if (!form.isValid.value) {
    // Accesibilidad: el foco va al primer campo con error.
    if (form.firstInvalidKey.value === 'email') emailInput.value?.focus()
    else passwordInput.value?.focus()
    return
  }

  emit('submit', { email: email.value.trim(), password: password.value })
}
</script>

<template>
  <form class="login-form" novalidate @submit.prevent="onSubmit">
    <BaseInput
      ref="email-input"
      v-model="email.value"
      label="Email"
      type="email"
      autocomplete="username"
      :error="email.visibleError"
      @blur="email.blur()"
    />
    <BaseInput
      ref="password-input"
      v-model="password.value"
      label="Contraseña"
      type="password"
      autocomplete="current-password"
      :error="password.visibleError"
      @blur="password.blur()"
    />

    <p v-if="error" class="login-form__error" role="alert">{{ error }}</p>

    <BaseButton type="submit" variant="primary" :loading="loading">Iniciar sesión</BaseButton>
  </form>
</template>

<style scoped>
.login-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.login-form__error {
  padding: var(--space-3);
  margin: 0;
  color: var(--color-danger);
  background: var(--color-danger-soft);
  border-radius: var(--radius-md);
}
</style>
