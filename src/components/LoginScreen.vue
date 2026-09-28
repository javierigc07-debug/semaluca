<script setup>
import { ref } from 'vue'
import { useAuthStore } from '../stores/authStore'
import { useTrafficStore } from '../stores/trafficStore'
import BrandMark from './BrandMark.vue'

const username = ref('')
const password = ref('')
const isRegistering = ref(false)
const authStore = useAuthStore()
const trafficStore = useTrafficStore()

const handleLogin = () => {
  if (isRegistering.value) {
    const success = authStore.register(username.value, password.value)
    if (success) {
      isRegistering.value = false
      password.value = ''
    }
  } else {
    if (authStore.login(username.value, password.value)) {
      trafficStore.loadSavedConfigs()
      trafficStore.loadGlobalPresets()

      if (authStore.isAdmin) {
        trafficStore.currentStep = -1 // Admin Dashboard
      } else {
        trafficStore.currentStep = 0 // Welcome Screen
      }
    }
  }
}

const handleGuest = () => {
  authStore.loginAsGuest()
  trafficStore.loadSavedConfigs()
  trafficStore.loadGlobalPresets()
  trafficStore.currentStep = 0 // Welcome Screen
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-asphalt-900">
    <header class="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
      <button @click="trafficStore.currentStep = 0" class="rounded-md" aria-label="Volver al inicio"><BrandMark /></button>
      <button @click="trafficStore.currentStep = 0" class="btn-ghost">Volver al inicio</button>
    </header>

    <main class="flex flex-1 items-center justify-center px-4 pb-16">
      <div class="w-full max-w-sm">
        <h1 class="text-3xl font-extrabold tracking-tight">{{ isRegistering ? 'Crea tu cuenta' : 'Inicia sesión' }}</h1>
        <p class="mt-2 text-paint-dim">
          {{ isRegistering ? 'Tus proyectos se guardan en este navegador.' : 'Para recuperar los proyectos que guardaste.' }}
        </p>

        <div class="mt-6 grid grid-cols-2 rounded-md border border-asphalt-600 bg-asphalt-950 p-1" role="tablist">
          <button role="tab" :aria-selected="!isRegistering" @click="isRegistering = false"
                  class="rounded py-2 text-sm font-bold transition-colors"
                  :class="!isRegistering ? 'bg-asphalt-700 text-paint' : 'text-paint-dim hover:text-paint'">Entrar</button>
          <button role="tab" :aria-selected="isRegistering" @click="isRegistering = true"
                  class="rounded py-2 text-sm font-bold transition-colors"
                  :class="isRegistering ? 'bg-asphalt-700 text-paint' : 'text-paint-dim hover:text-paint'">Crear cuenta</button>
        </div>

        <form @submit.prevent="handleLogin" class="mt-6 flex flex-col gap-4">
          <label>
            <span class="field-label">Usuario</span>
            <input v-model="username" type="text" required autocomplete="username" class="field py-2.5" />
          </label>
          <label>
            <span class="field-label">Contraseña</span>
            <input v-model="password" type="password" required :autocomplete="isRegistering ? 'new-password' : 'current-password'" class="field py-2.5" />
          </label>

          <p v-if="authStore.error" class="rounded-md border border-lamp-red/40 bg-lamp-red/10 px-3 py-2 text-sm text-paint" role="alert">{{ authStore.error }}</p>
          <p v-if="authStore.successMsg" class="rounded-md border border-lamp-green/40 bg-lamp-green/10 px-3 py-2 text-sm text-paint" role="status">{{ authStore.successMsg }}</p>

          <button type="submit" class="btn-primary mt-2 py-3 text-base">
            {{ isRegistering ? 'Crear cuenta' : 'Entrar' }}
          </button>
        </form>

        <div class="mt-8 border-t border-asphalt-700 pt-6">
          <button @click="handleGuest" class="btn-outline w-full py-3">Seguir como invitado</button>
          <p class="mt-3 text-center text-sm text-paint-faint">Como invitado, lo que guardes se borra al recargar la página.</p>
        </div>
      </div>
    </main>
  </div>
</template>
