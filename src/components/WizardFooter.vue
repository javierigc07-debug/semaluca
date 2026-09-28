<script setup>
import { useTrafficStore } from '../stores/trafficStore'

const store = useTrafficStore()

const nextStep = () => {
  if (store.currentStep < 4) store.currentStep++
}

const prevStep = () => {
  if (store.currentStep > 1) store.currentStep--
}
</script>

<template>
  <footer v-if="store.currentStep > 0 && store.currentStep < 5" class="glass-panel w-full p-4 mt-4 flex justify-between items-center z-20">
    <button 
      v-if="store.currentStep === 1"
      @click="store.currentStep = 0" 
      class="btn-outline px-6 py-3 flex items-center gap-2 text-slate-400 hover:text-white"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
      Inicio
    </button>
    <button 
      v-else
      @click="prevStep" 
      class="btn-outline px-6 py-3 flex items-center gap-2"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
      </svg>
      Atrás
    </button>

    <button 
      @click="nextStep" 
      class="btn-primary px-8 py-3 flex items-center gap-2 text-lg shadow-[0_0_20px_rgba(59,130,246,0.4)]"
      v-if="store.currentStep < 4"
    >
      Continuar
      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
      </svg>
    </button>
  </footer>
</template>
