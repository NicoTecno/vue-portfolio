<script setup lang="ts">
import { createApp, onBeforeUnmount, onMounted, ref, useTemplateRef, type App } from 'vue'
import { vClickOutside, vFocus, vLongPress } from './directives'
import { createI18n } from './i18n'
import I18nProbe from './I18nProbe.vue'
import { messages } from './messages'

/* ───── Directivas ───── */
const menuOpen = ref(false)
const holdStatus = ref('Mantené presionado el botón…')

function closeMenu() {
  menuOpen.value = false
}

function onHold() {
  holdStatus.value = 'Presión sostenida detectada ✔'
}

/* ───── Plugin: se instala en una mini-app aislada ───── */
const host = useTemplateRef<HTMLElement>('plugin-host')
const i18n = createI18n({ locale: 'es', fallbackLocale: 'es', messages })
let isolatedApp: App | undefined

onMounted(() => {
  if (!host.value) return
  isolatedApp = createApp(I18nProbe).use(i18n)
  isolatedApp.mount(host.value)
})

onBeforeUnmount(() => isolatedApp?.unmount())
</script>

<template>
  <div class="stack">
    <section class="panel stack">
      <h2>v-click-outside + v-focus</h2>
      <div v-click-outside="closeMenu" class="menu">
        <button
          type="button"
          class="btn btn-primary"
          :aria-expanded="menuOpen"
          @click="menuOpen = !menuOpen"
        >
          Menú
        </button>
        <div v-if="menuOpen" class="panel menu__popup">
          <input v-focus class="input" placeholder="Buscar acción…" aria-label="Buscar acción" />
          <p class="muted">Hacé clic afuera para cerrar. El input se enfocó solo.</p>
        </div>
      </div>
    </section>

    <section class="panel stack">
      <h2>v-long-press</h2>
      <div class="row">
        <button v-long-press="{ handler: onHold, delay: 800 }" type="button" class="btn">
          Mantener 800 ms
        </button>
        <span class="muted" role="status">{{ holdStatus }}</span>
      </div>
    </section>

    <section class="panel stack">
      <h2>Plugin de i18n (app.use)</h2>
      <div ref="plugin-host" />
    </section>
  </div>
</template>

<style scoped>
.menu {
  position: relative;
  display: inline-block;
}

.menu__popup {
  position: absolute;
  top: calc(100% + 0.4rem);
  left: 0;
  z-index: 5;
  width: 18rem;
}
</style>
