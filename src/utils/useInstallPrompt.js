// Instalación de Semaluca como app (PWA). Chrome en Android y en escritorio
// dispara `beforeinstallprompt` una sola vez y muy pronto, así que se escucha
// desde main.js y se guarda aquí para mostrar el botón cuando haga falta.
import { ref, computed } from 'vue'

const deferred = ref(null)
const installed = ref(false)

const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true)

export function listenForInstall() {
  installed.value = isStandalone()
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferred.value = event
  })
  window.addEventListener('appinstalled', () => {
    installed.value = true
    deferred.value = null
  })
}

export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(err => console.error('Service worker:', err))
  })
}

export function useInstallPrompt() {
  const canInstall = computed(() => !!deferred.value && !installed.value)

  const install = async () => {
    if (!deferred.value) return false
    deferred.value.prompt()
    const { outcome } = await deferred.value.userChoice
    deferred.value = null
    if (outcome === 'accepted') installed.value = true
    return outcome === 'accepted'
  }

  return { canInstall, installed, install }
}
