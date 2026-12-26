<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import TextField from './TextField.vue'
import { useField, useForm } from './useForm'
import { emailFormat, minLength, mustBeTrue, required, sameAs } from './validators'

// Cada campo ya es un objeto reactive: en el template se usa sin `.value` de más
// (`fields.email.value` es el texto, no un ref).
const password = useField('', [required(), minLength(8, 'Usá al menos 8 caracteres')])

const fields = {
  name: useField('', [required(), minLength(2)]),
  email: useField('', [required(), emailFormat()]),
  password,
  confirm: useField('', [required(), sameAs(() => password.value, 'Las contraseñas no coinciden')]),
  terms: useField(false, [mustBeTrue()]),
}

const form = useForm(fields)

// Referencias a cada campo para poder enfocar el primero inválido (defineExpose).
type TextFieldInstance = InstanceType<typeof TextField>
const nameInput = useTemplateRef<TextFieldInstance>('name-input')
const emailInput = useTemplateRef<TextFieldInstance>('email-input')
const passwordInput = useTemplateRef<TextFieldInstance>('password-input')
const confirmInput = useTemplateRef<TextFieldInstance>('confirm-input')

const status = ref<'idle' | 'submitting' | 'done'>('idle')
const submitted = ref<{ name: string; email: string } | null>(null)

function focusFirstInvalid() {
  const inputs = {
    name: nameInput,
    email: emailInput,
    password: passwordInput,
    confirm: confirmInput,
  }
  const key = form.firstInvalidKey.value
  if (key && key in inputs) inputs[key as keyof typeof inputs].value?.focus()
}

async function onSubmit() {
  form.touchAll()
  if (!form.isValid.value) {
    focusFirstInvalid()
    return
  }

  status.value = 'submitting'
  await new Promise((resolve) => setTimeout(resolve, 800)) // request simulada
  submitted.value = { name: fields.name.value, email: fields.email.value }
  status.value = 'done'
}

function onReset() {
  form.reset()
  status.value = 'idle'
  submitted.value = null
}
</script>

<template>
  <form class="stack" novalidate @submit.prevent="onSubmit">
    <!-- .trim se aplica solo al valor que emite el componente -->
    <TextField
      ref="name-input"
      v-model.trim="fields.name.value"
      label="Nombre"
      :error="fields.name.visibleError"
      @focusout="fields.name.blur()"
    />
    <TextField
      ref="email-input"
      v-model.trim="fields.email.value"
      label="Email"
      type="email"
      :error="fields.email.visibleError"
      @focusout="fields.email.blur()"
    />
    <TextField
      ref="password-input"
      v-model="fields.password.value"
      label="Contraseña"
      type="password"
      :error="fields.password.visibleError"
      @focusout="fields.password.blur()"
    />
    <TextField
      ref="confirm-input"
      v-model="fields.confirm.value"
      label="Repetir contraseña"
      type="password"
      :error="fields.confirm.visibleError"
      @focusout="fields.confirm.blur()"
    />

    <label class="row">
      <input v-model="fields.terms.value" type="checkbox" @blur="fields.terms.blur()" />
      Acepto los términos
    </label>
    <p v-if="fields.terms.visibleError" class="badge badge--danger" role="alert">
      {{ fields.terms.visibleError }}
    </p>

    <div class="row">
      <button type="submit" class="btn btn-primary" :disabled="status === 'submitting'">
        {{ status === 'submitting' ? 'Enviando…' : 'Crear cuenta' }}
      </button>
      <button type="button" class="btn" @click="onReset">Reiniciar</button>
      <span class="muted">Formulario {{ form.isValid.value ? 'válido' : 'con errores' }}</span>
    </div>

    <p v-if="submitted" class="badge badge--ok" role="status">
      ¡Listo, {{ submitted.name }}! Te escribimos a {{ submitted.email }}.
    </p>
  </form>
</template>
