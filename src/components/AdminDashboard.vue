<script setup>
import { ref } from 'vue'
import { useAuthStore } from '../stores/authStore'
import { useTrafficStore } from '../stores/trafficStore'
import LiveDashboard from './LiveDashboard.vue'

const authStore = useAuthStore()
const trafficStore = useTrafficStore()

const currentTab = ref('presets') // 'presets' | 'live'

const handleLogout = () => {
  authStore.logout()
}

const goToSimulator = () => {
  trafficStore.currentStep = 0 // Welcome screen
}

const editPreset = (presetId) => {
  trafficStore.loadPreset(presetId)
  trafficStore.currentStep = 1 // Skip welcome, go straight to setup
}

const createNewPreset = () => {
  // Clear phases and go to setup
  trafficStore.phases = []
  trafficStore.currentStep = 1
}

const deletePreset = (presetId) => {
  if (window.confirm("¿Seguro que deseas eliminar esta plantilla?")) {
    trafficStore.presets = trafficStore.presets.filter(p => p.id !== presetId)
    trafficStore.saveGlobalPresets()
  }
}
</script>

<template>
  <div class="flex-1 flex flex-col p-4 md:p-8 max-w-7xl mx-auto w-full animate-fade-in relative z-10">
    <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
      <div>
        <h1 class="text-3xl font-black text-white mb-2">Panel de Super Admin</h1>
        <p class="text-slate-400">Gestiona plantillas y monitorea la red en vivo.</p>
      </div>
      <div class="flex flex-wrap gap-4">
        <button @click="trafficStore.currentStep = 0" class="btn-outline border-slate-700 text-slate-300 hover:text-white flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
          Inicio
        </button>
        <button @click="goToSimulator" class="btn-primary flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          Entrar al Simulador
        </button>
        <button @click="handleLogout" class="btn-outline border-slate-700 text-slate-300 hover:text-white">
          Cerrar Sesión
        </button>
      </div>
    </div>

    <!-- Tabs -->
    <div class="flex gap-2 mb-6 bg-dark-900/50 p-1.5 rounded-xl border border-white/5 w-fit">
      <button @click="currentTab = 'presets'" :class="['px-6 py-2.5 rounded-lg text-sm font-semibold transition-all', currentTab === 'presets' ? 'bg-accent-yellow text-dark-900 shadow-[0_0_15px_rgba(250,204,21,0.3)]' : 'text-slate-400 hover:text-white']">
        Plantillas Globales
      </button>
      <button @click="currentTab = 'live'" :class="['px-6 py-2.5 rounded-lg text-sm font-semibold transition-all', currentTab === 'live' ? 'bg-accent-purple text-white shadow-[0_0_15px_rgba(168,85,247,0.3)]' : 'text-slate-400 hover:text-white']">
        Live Dashboard
      </button>
    </div>

    <transition name="fade" mode="out-in">
      <div v-if="currentTab === 'presets'" class="glass-panel p-6">
        <div class="flex items-center justify-between mb-6">
          <h2 class="text-xl font-bold text-white">Plantillas Animadas Globales</h2>
          <button @click="createNewPreset" class="btn-outline border-accent-yellow/50 text-accent-yellow hover:bg-accent-yellow/10 flex items-center gap-2 text-sm py-1.5 px-3">
            <span>+ Crear Nueva Plantilla</span>
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div v-for="preset in trafficStore.presets" :key="preset.id" class="bg-dark-900 border border-white/5 rounded-xl p-4 flex flex-col justify-between">
            <div>
              <h3 class="text-lg font-bold text-white mb-1">{{ preset.name }}</h3>
              <div class="flex gap-2 mt-2">
                <span class="text-xs bg-slate-800 text-slate-300 px-2 py-1 rounded-full border border-white/5">{{ preset.intersectionType }}</span>
                <span class="text-xs bg-slate-800 text-slate-300 px-2 py-1 rounded-full border border-white/5">{{ preset.phases.length }} fases</span>
              </div>
            </div>
            <div class="flex gap-2 mt-6 justify-end">
              <button @click="editPreset(preset.id)" class="text-sm text-slate-300 hover:text-accent-yellow transition-colors flex items-center gap-1 bg-white/5 px-3 py-1.5 rounded-lg hover:bg-white/10">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                Editar
              </button>
              <button @click="deletePreset(preset.id)" class="text-sm text-slate-300 hover:text-accent-red transition-colors flex items-center gap-1 bg-white/5 px-3 py-1.5 rounded-lg hover:bg-white/10">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                Eliminar
              </button>
            </div>
          </div>

          <div v-if="!trafficStore.presets.length" class="col-span-full text-center py-8 text-slate-500">
            No hay plantillas guardadas.
          </div>
        </div>
      </div>

      <div v-else-if="currentTab === 'live'" class="w-full">
        <LiveDashboard />
      </div>
    </transition>
  </div>
</template>


