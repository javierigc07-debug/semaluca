<script setup>
import { ref } from 'vue'
import { useAuthStore } from '../stores/authStore'
import { useTrafficStore } from '../stores/trafficStore'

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
  <div class="min-h-screen flex items-center justify-center bg-[#06090e] p-4 relative overflow-hidden">
    <!-- Botón Volver a Inicio -->
    <button @click="trafficStore.currentStep = 0" class="absolute top-6 left-6 text-slate-400 hover:text-white flex items-center gap-2 transition-colors z-50">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
      Volver a Inicio
    </button>

    <!-- Ambient Background Glows -->
    <div class="absolute -top-40 -left-40 w-[600px] h-[600px] bg-accent-yellow/15 rounded-full blur-[140px] pointer-events-none mix-blend-screen animate-pulse-slow"></div>
    <div class="absolute -bottom-40 -right-40 w-[800px] h-[800px] bg-accent-purple/10 rounded-full blur-[150px] pointer-events-none mix-blend-screen"></div>

    <div class="w-full max-w-md relative z-10 animate-fade-in">
      <div class="glass-panel p-10 border border-white/10 shadow-2xl relative overflow-hidden">
        
        <!-- Decorative Top Line -->
        <div class="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-accent-yellow/0 via-accent-yellow to-accent-yellow/0 opacity-50"></div>

        <div class="mb-8 text-center">
          <div class="w-20 h-20 rounded-2xl bg-gradient-to-br from-accent-yellow/20 to-yellow-900/40 flex items-center justify-center mx-auto mb-6 border border-accent-yellow/30 shadow-[0_0_30px_rgba(250,204,21,0.15)] relative group">
            <div class="absolute inset-0 bg-accent-yellow/20 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-accent-yellow relative z-10 transform group-hover:scale-110 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4" /></svg>
          </div>
          <h1 class="text-3xl font-black text-white mb-2 tracking-tight">{{ isRegistering ? 'Crear Cuenta' : 'Bienvenido de vuelta' }}</h1>
          <p class="text-sm text-slate-400 font-medium">{{ isRegistering ? 'Regístrate para guardar tus proyectos localmente' : 'Ingresa a tu ecosistema de simulación' }}</p>
        </div>
        
        <!-- Toggle Tabs -->
        <div class="flex bg-dark-900/50 p-1 rounded-lg border border-white/5 mb-6 relative z-10">
          <button @click="isRegistering = false" :class="['flex-1 py-1.5 text-sm font-semibold rounded-md transition-all', !isRegistering ? 'bg-white/10 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300']">Entrar</button>
          <button @click="isRegistering = true" :class="['flex-1 py-1.5 text-sm font-semibold rounded-md transition-all', isRegistering ? 'bg-white/10 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300']">Registrarse</button>
        </div>

        <form @submit.prevent="handleLogin" class="flex flex-col gap-4 text-left relative z-10">
          <div class="group relative">
            <label class="block text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-1.5 transition-colors group-focus-within:text-accent-yellow">Usuario</label>
            <div class="relative">
              <input v-model="username" type="text" required class="w-full bg-dark-900/50 border border-white/5 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-accent-yellow/50 focus:bg-dark-900 transition-all shadow-inner" placeholder="Tu nombre de usuario">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 group-focus-within:text-accent-yellow transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
            </div>
          </div>
          
          <div class="group relative">
            <label class="block text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-1.5 transition-colors group-focus-within:text-accent-yellow">Contraseña</label>
            <div class="relative">
              <input v-model="password" type="password" required class="w-full bg-dark-900/50 border border-white/5 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-accent-yellow/50 focus:bg-dark-900 transition-all shadow-inner" placeholder="••••••••">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 group-focus-within:text-accent-yellow transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            </div>
          </div>

          <transition name="fade">
            <div v-if="authStore.error" class="text-accent-red text-xs font-semibold bg-accent-red/10 px-4 py-3 rounded-lg border border-accent-red/20 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              {{ authStore.error }}
            </div>
          </transition>
          
          <transition name="fade">
            <div v-if="authStore.successMsg" class="text-accent-green text-xs font-semibold bg-accent-green/10 px-4 py-3 rounded-lg border border-accent-green/20 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
              {{ authStore.successMsg }}
            </div>
          </transition>

          <button type="submit" class="w-full bg-accent-yellow text-dark-900 font-bold py-3.5 rounded-xl mt-2 hover:bg-yellow-400 hover:shadow-[0_0_25px_rgba(250,204,21,0.4)] transition-all duration-300 transform active:scale-[0.98]">
            {{ isRegistering ? 'Crear Cuenta' : 'Ingresar al Sistema' }}
          </button>
        </form>

        <div class="mt-8 flex items-center justify-between text-xs text-slate-600 font-medium">
          <div class="h-px w-full bg-white/5"></div>
          <span class="px-4 tracking-widest uppercase">O</span>
          <div class="h-px w-full bg-white/5"></div>
        </div>

        <button @click="handleGuest" class="w-full bg-transparent border border-white/10 text-slate-300 font-semibold py-3.5 rounded-xl mt-8 hover:bg-white/5 hover:border-white/20 transition-all duration-300 group flex items-center justify-center gap-2">
          Entrar como Invitado
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-slate-500 group-hover:text-slate-300 transition-colors group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
        </button>
        <p class="text-[10px] text-slate-500 mt-4 text-center font-medium opacity-80 leading-relaxed">
          El modo invitado elimina automáticamente<br>todos tus proyectos al salir.
        </p>
      </div>
    </div>
  </div>
</template>
