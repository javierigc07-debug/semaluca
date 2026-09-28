<script setup>
import { useTrafficStore } from '../stores/trafficStore'
import { computed } from 'vue'

const store = useTrafficStore()

const steps = [
  { num: 1, title: 'Plantilla' },
  { num: 2, title: 'Global' },
  { num: 3, title: 'Fases' },
  { num: 4, title: 'Exportar' }
]

const progressWidth = computed(() => {
  return ((store.currentStep - 1) / (steps.length - 1)) * 100 + '%'
})

const goHome = () => {
  if (confirm("¿Estás seguro de que quieres volver al inicio? Se podría perder el progreso no guardado.")) {
    store.currentStep = 0
  }
}
</script>

<template>
  <header v-if="store.currentStep > 0" class="w-full py-2 mb-4 border-b border-white/5 flex justify-between items-center z-20">
    <button @click="goHome" class="flex items-center gap-3 hover:opacity-80 transition-opacity text-left">
      <div class="w-10 h-10 bg-accent-yellow/20 rounded-xl flex items-center justify-center">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-accent-yellow" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      </div>
      <div>
        <h2 class="text-xl font-bold text-white tracking-tight leading-tight">Semaluca</h2>
      </div>
    </button>

    <!-- Stepper -->
    <div class="flex-1 max-w-2xl mx-12 relative">
      <div class="absolute top-5 left-0 w-full h-1 bg-dark-800 -translate-y-1/2 rounded-full z-0"></div>
      <div class="absolute top-5 left-0 h-1 bg-accent-yellow -translate-y-1/2 rounded-full transition-all duration-500 ease-out z-0" :style="{ width: progressWidth }"></div>
      
      <div class="relative flex justify-between w-full z-10">
        <div v-for="step in steps" :key="step.num" class="flex flex-col items-center gap-2">
          <div 
            class="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 relative z-10"
            :class="[
              store.currentStep >= step.num ? 'bg-accent-yellow text-white shadow-[0_0_15px_rgba(245,158,11,0.5)]' : 'bg-dark-800 text-slate-500 border border-white/10'
            ]"
          >
            {{ step.num }}
          </div>
          <span class="text-xs font-medium" :class="store.currentStep >= step.num ? 'text-white' : 'text-slate-500'">
            {{ step.title }}
          </span>
        </div>
      </div>
    </div>
  </header>
</template>
