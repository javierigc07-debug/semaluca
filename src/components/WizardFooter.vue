<script setup>
import { useTrafficStore } from '../stores/trafficStore'

const store = useTrafficStore()

const NEXT = { 1: 'Tiempos globales', 2: 'Fases', 3: 'Ver el código' }

const nextStep = () => {
  if (store.currentStep < 4) store.currentStep++
}

const prevStep = () => {
  if (store.currentStep > 1) store.currentStep--
}
</script>

<template>
  <footer v-if="store.currentStep > 0 && store.currentStep < 5" class="sticky bottom-0 z-20 border-t border-asphalt-700 bg-asphalt-900/95 backdrop-blur">
    <div class="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
      <button v-if="store.currentStep === 1" @click="store.currentStep = 0" class="btn-ghost">
        <svg viewBox="0 0 16 16" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3L5 8l5 5" /></svg>
        Inicio
      </button>
      <button v-else @click="prevStep" class="btn-ghost">
        <svg viewBox="0 0 16 16" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3L5 8l5 5" /></svg>
        Atrás
      </button>

      <button v-if="store.currentStep === 4" @click="store.currentStep = 0" class="btn-outline">Ir al inicio</button>
      <button v-else @click="nextStep" class="btn-primary px-5 py-3">
        Siguiente: {{ NEXT[store.currentStep] }}
        <svg viewBox="0 0 16 16" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3l5 5-5 5" /></svg>
      </button>
    </div>
  </footer>
</template>
