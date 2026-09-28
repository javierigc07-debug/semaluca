<script setup>
import { ref } from 'vue'
import { useAuthStore } from '../stores/authStore'
import { useTrafficStore } from '../stores/trafficStore'
import LiveDashboard from './LiveDashboard.vue'
import BrandMark from './BrandMark.vue'

const authStore = useAuthStore()
const trafficStore = useTrafficStore()

const currentTab = ref('presets') // 'presets' | 'live'

const TYPE_NAMES = { '4-way': 'Cruce en cruz', '3-way': 'Cruce en T', custom: 'Personalizado' }

const handleLogout = () => {
  authStore.logout()
  trafficStore.currentStep = 0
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
  if (window.confirm('¿Eliminar esta plantilla? Dejará de estar disponible para todos.')) {
    trafficStore.presets = trafficStore.presets.filter(p => p.id !== presetId)
    trafficStore.saveGlobalPresets()
  }
}
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <header class="border-b border-asphalt-700">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button @click="trafficStore.currentStep = 0" class="rounded-md" aria-label="Ir al inicio"><BrandMark /></button>
        <div class="flex items-center gap-2">
          <span class="hidden text-sm text-paint-dim sm:inline">{{ authStore.currentUser?.username }}</span>
          <button @click="handleLogout" class="btn-ghost">Cerrar sesión</button>
          <button @click="trafficStore.currentStep = 0" class="btn-outline">Ir al simulador</button>
        </div>
      </div>
    </header>

    <main class="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
      <h1 class="text-3xl font-extrabold tracking-tight sm:text-4xl">Administración</h1>

      <div class="mt-6 flex gap-6 border-b border-asphalt-700" role="tablist">
        <button
          v-for="tab in [{ id: 'presets', label: 'Plantillas' }, { id: 'live', label: 'Monitor en vivo' }]"
          :key="tab.id"
          role="tab"
          :aria-selected="currentTab === tab.id"
          @click="currentTab = tab.id"
          class="-mb-px border-b-[3px] pb-3 pt-1 text-sm font-bold transition-colors"
          :class="currentTab === tab.id ? 'border-pole text-paint' : 'border-transparent text-paint-dim hover:text-paint'"
        >{{ tab.label }}</button>
      </div>

      <transition name="fade" mode="out-in">
        <section v-if="currentTab === 'presets'" class="pt-6">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <p class="max-w-xl text-paint-dim">Las plantillas aparecen en el paso de Fases para todos los usuarios.</p>
            <button @click="createNewPreset" class="btn-primary">Crear plantilla</button>
          </div>

          <ul v-if="trafficStore.presets.length" class="mt-6 divide-y divide-asphalt-700 rounded-lg border border-asphalt-700 bg-asphalt-800">
            <li v-for="preset in trafficStore.presets" :key="preset.id" class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div class="min-w-0">
                <p class="truncate font-bold">{{ preset.name }}</p>
                <p class="text-sm text-paint-dim">
                  {{ TYPE_NAMES[preset.intersectionType] || preset.intersectionType }},
                  {{ preset.phases.length }} {{ preset.phases.length === 1 ? 'fase' : 'fases' }}
                </p>
              </div>
              <div class="flex gap-2">
                <button @click="editPreset(preset.id)" class="btn-outline">Editar</button>
                <button @click="deletePreset(preset.id)" class="btn-ghost hover:text-lamp-red">Eliminar</button>
              </div>
            </li>
          </ul>

          <div v-else class="mt-6 rounded-lg border-2 border-dashed border-asphalt-600 px-6 py-12 text-center">
            <p class="font-semibold">No hay plantillas</p>
            <p class="mt-1 text-sm text-paint-dim">Crea una desde el asistente y guárdala en el último paso.</p>
          </div>
        </section>

        <section v-else-if="currentTab === 'live'" class="pt-6">
          <LiveDashboard embedded />
        </section>
      </transition>
    </main>
  </div>
</template>
