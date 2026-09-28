import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './index.css'
import App from './App.vue'
import { listenForInstall, registerServiceWorker } from './utils/useInstallPrompt'

// Antes de montar: el aviso de instalación llega muy pronto
listenForInstall()
registerServiceWorker()

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.mount('#app')
