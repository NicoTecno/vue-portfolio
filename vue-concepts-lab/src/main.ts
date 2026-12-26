import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'
import { router } from './shell/router'
import './styles.css'

// Pinia se instala a nivel app porque el concepto 10 la necesita;
// el resto de las demos no dependen de ella.
createApp(App).use(createPinia()).use(router).mount('#app')
