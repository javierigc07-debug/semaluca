<script setup>
import { useTrafficStore } from '../stores/trafficStore'
import BrandMark from './BrandMark.vue'

const store = useTrafficStore()

const steps = [
  { num: 1, title: 'Tipo de cruce' },
  { num: 2, title: 'Tiempos globales' },
  { num: 3, title: 'Fases' },
  { num: 4, title: 'Código Lua' }
]

const goHome = () => {
  if (confirm('¿Volver al inicio? Perderás lo que no hayas guardado.')) {
    store.currentStep = 0
  }
}
</script>

<template>
  <header v-if="store.currentStep > 0" class="sticky top-0 z-30 border-b border-asphalt-700 bg-asphalt-900/95 backdrop-blur">
    <div class="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:gap-8 sm:px-6">
      <button @click="goHome" class="shrink-0 rounded-md" title="Volver al inicio">
        <BrandMark class="hidden md:inline-flex" />
        <BrandMark class="md:hidden" :with-name="false" />
      </button>

      <!-- Progreso como línea de carril: continua lo hecho, discontinua lo que falta -->
      <nav aria-label="Pasos" class="min-w-0 flex-1">
        <ol class="flex items-center">
          <li v-for="(step, i) in steps" :key="step.num" class="flex items-center" :class="i < steps.length - 1 ? 'flex-1' : ''">
            <button
              @click="store.currentStep = step.num"
              class="group flex shrink-0 items-center gap-2 rounded-md py-1 pr-1"
              :aria-current="store.currentStep === step.num ? 'step' : undefined"
            >
              <span
                class="num flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold transition-colors"
                :class="store.currentStep === step.num
                  ? 'bg-pole text-asphalt-950'
                  : store.currentStep > step.num
                    ? 'border-2 border-pole text-pole'
                    : 'border-2 border-asphalt-600 text-paint-faint group-hover:border-paint-faint'"
              >
                <svg v-if="store.currentStep > step.num" viewBox="0 0 16 16" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" /></svg>
                <template v-else>{{ step.num }}</template>
              </span>
              <span
                class="whitespace-nowrap text-sm font-semibold"
                :class="[
                  store.currentStep === step.num ? 'text-paint' : 'hidden text-paint-dim group-hover:text-paint lg:inline',
                ]"
              >{{ step.title }}</span>
            </button>
            <span
              v-if="i < steps.length - 1"
              class="mx-2 h-[3px] flex-1 rounded-full sm:mx-3"
              :class="store.currentStep > step.num ? 'bg-pole' : 'lane-dash'"
              aria-hidden="true"
            ></span>
          </li>
        </ol>
      </nav>

      <p class="hidden shrink-0 text-right text-sm text-paint-dim sm:block">
        Ciclo <span class="num font-semibold text-paint">{{ store.totalCycleTime }} s</span>
      </p>
    </div>
  </header>
</template>

<style scoped>
.lane-dash {
  background: repeating-linear-gradient(90deg, #464b50 0 10px, transparent 10px 17px);
}
</style>
