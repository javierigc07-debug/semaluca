<script setup>
import { computed } from 'vue'
import { useTrafficStore } from '../stores/trafficStore'

const store = useTrafficStore()

const metrics = computed(() => [
  {
    label: 'Tipo Intersección',
    value: store.intersectionType.toUpperCase(),
    icon: 'M4 4h16v16H4z',
    color: 'text-accent-yellow'
  },
  {
    label: 'Ciclo Total',
    value: store.totalCycleTime + 's',
    icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
    color: 'text-accent-yellow'
  },
  {
    label: 'Fases / Grupos',
    value: store.phases.length,
    icon: 'M4 6h16M4 10h16M4 14h16M4 18h16',
    color: 'text-accent-green'
  }
])
</script>

<template>
  <div class="flex gap-6 w-full z-10 relative">
    <div v-for="metric in metrics" :key="metric.label" class="glass-panel p-5 flex-1 flex items-center gap-5 transition-transform hover:-translate-y-1">
      <div class="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center border border-white/5">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-7 w-7" :class="metric.color" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" :d="metric.icon" />
        </svg>
      </div>
      <div>
        <p class="text-sm font-medium text-slate-400 mb-1">{{ metric.label }}</p>
        <p class="text-3xl font-bold text-white tracking-tight">{{ metric.value }}</p>
      </div>
    </div>
  </div>
</template>
