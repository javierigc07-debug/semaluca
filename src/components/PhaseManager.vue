<script setup>
import { ref, computed } from 'vue'
import { useTrafficStore, SIGNAL_TYPES } from '../stores/trafficStore'
import { APPROACHES, getLegsForDisplay } from '../utils/conflicts'
import { buildSequence, buildRedStates } from '../utils/sequence'
import { MAX_COUNTERS, counterWarnings } from '../utils/counters'
import { pedestrianIds } from '../utils/lamps'
import TimingDiagram from './TimingDiagram.vue'
import SignalHeadPreview from './SignalHeadPreview.vue'
import RecommendedSetup from './RecommendedSetup.vue'

const store = useTrafficStore()
const legOptions = computed(() => getLegsForDisplay(store.intersectionType))
const sequence = computed(() => buildSequence(store))
const pedIds = computed(() => pedestrianIds(store.phases))
// Semáforos que existen en el programa, para elegir cuál sigue cada contador
const lightIds = computed(() => Object.keys(buildRedStates(store.phases)).map(Number).sort((a, b) => a - b))
const canAddCounter = computed(() => store.counters.length < MAX_COUNTERS && lightIds.value.length > 0)
const counterIssues = computed(() => counterWarnings(store))
const lightLabel = id => `${pedIds.value.has(id) ? 'Peatonal' : 'Luz'} ${id}`
const showTemplatesModal = ref(false)
const showRecommended = ref(false)
const justApplied = ref(false)

const openRecommended = () => {
  showRecommended.value = true
  showTemplatesModal.value = false
  justApplied.value = false
}
const toggleTemplates = () => {
  showTemplatesModal.value = !showTemplatesModal.value
  if (showTemplatesModal.value) showRecommended.value = false
}
const onApplied = () => {
  showRecommended.value = false
  justApplied.value = true
  setTimeout(() => { justApplied.value = false }, 5000)
}
const showConfirmModal = ref(false)
const pendingPresetType = ref(null)

const TYPE_NAMES = { '4-way': 'Cruce en cruz', '3-way': 'Cruce en T', custom: 'Personalizado' }

const applyPreset = (type) => {
  if (store.phases.length > 0) {
    pendingPresetType.value = type
    showConfirmModal.value = true
  } else {
    store.loadPreset(type)
    showTemplatesModal.value = false
  }
}

const confirmPreset = () => {
  if (pendingPresetType.value) {
    store.loadPreset(pendingPresetType.value)
  }
  showTemplatesModal.value = false
  showConfirmModal.value = false
  pendingPresetType.value = null
}

const cancelPreset = () => {
  showConfirmModal.value = false
  pendingPresetType.value = null
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-3xl font-extrabold tracking-tight sm:text-4xl">Fases</h1>
        <p class="mt-2 max-w-2xl text-paint-dim">Cada fase enciende en verde un grupo de luces. El ciclo las recorre en orden, con ámbar y despeje entre una y otra.</p>
      </div>
      <div class="flex gap-2">
        <button @click="openRecommended" :aria-expanded="showRecommended" class="btn-outline">Configuración recomendada</button>
        <button @click="toggleTemplates" :aria-expanded="showTemplatesModal" class="btn-outline">
          {{ showTemplatesModal ? 'Cerrar plantillas' : 'Usar una plantilla' }}
        </button>
        <button @click="store.addPhase" class="btn-primary">Añadir fase</button>
      </div>
    </div>

    <transition name="slide-up">
      <RecommendedSetup v-if="showRecommended" @applied="onApplied" @close="showRecommended = false" />
    </transition>

    <p v-if="justApplied" class="rounded-md border border-lamp-green/40 bg-lamp-green/10 px-4 py-3 text-sm text-paint" role="status">
      Configuración aplicada: {{ store.phases.length }} fases y {{ store.lightsCount }} semáforos, sin colisiones. Puedes ajustar los tiempos de verde abajo.
    </p>

    <!-- Plantillas -->
    <transition name="slide-up">
      <section v-if="showTemplatesModal" class="panel p-5" aria-label="Plantillas">
        <p class="text-sm text-paint-dim">Una plantilla reemplaza las fases actuales por una configuración ya probada.</p>
        <div class="mt-4 grid gap-4 md:grid-cols-2">
          <button
            v-for="preset in store.presets"
            :key="preset.id"
            @click="applyPreset(preset.id)"
            class="choice group flex flex-col overflow-hidden"
          >
            <div class="flex aspect-video w-full items-center justify-center bg-asphalt-950">
              <video v-if="preset.video" :src="preset.video" autoplay loop muted playsinline class="h-full w-full object-cover"></video>
              <svg v-else viewBox="0 0 64 64" class="h-20 w-20" aria-hidden="true">
                <rect x="24" y="0" width="16" height="64" fill="#26292c" />
                <rect x="0" y="24" width="64" height="16" fill="#26292c" />
                <path d="M32 0V20M32 44V64M0 32H20M44 32H64" stroke="#eeeee8" stroke-opacity="0.5" stroke-dasharray="3 3" />
              </svg>
            </div>
            <div class="flex w-full items-baseline justify-between gap-3 p-4">
              <span class="min-w-0">
                <span class="block truncate font-bold text-paint">{{ preset.name }}</span>
                <span class="mt-0.5 block text-sm text-paint-dim">
                  {{ preset.description || TYPE_NAMES[preset.intersectionType] || preset.intersectionType }}
                </span>
              </span>
              <span class="num shrink-0 text-sm text-pole">{{ preset.phases.length }} fases</span>
            </div>
          </button>
        </div>
      </section>
    </transition>

    <!-- Confirmación -->
    <transition name="fade">
      <div v-if="showConfirmModal" class="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="replace-title">
        <div class="absolute inset-0 bg-asphalt-950/80" @click="cancelPreset"></div>
        <div class="panel relative w-full max-w-md p-6 shadow-2xl">
          <h2 id="replace-title" class="text-xl font-bold">¿Reemplazar las fases?</h2>
          <p class="mt-2 text-paint-dim">Se borran las {{ store.phases.length }} fases actuales y se cargan las de la plantilla.</p>
          <div class="mt-6 flex justify-end gap-2">
            <button @click="cancelPreset" class="btn-ghost">Cancelar</button>
            <button @click="confirmPreset" class="btn-primary">Reemplazar fases</button>
          </div>
        </div>
      </div>
    </transition>

    <!-- Ciclo completo -->
    <section class="panel p-5" aria-labelledby="cycle-title">
      <div class="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="cycle-title" class="text-lg font-bold">Ciclo</h2>
        <p class="text-sm text-paint-dim">Se actualiza mientras editas</p>
      </div>
      <TimingDiagram :steps="sequence" :phases="store.phases" />
    </section>

    <!-- Colisiones: con forma de señal preventiva -->
    <section v-if="store.validationErrors?.length" class="flex gap-4 rounded-lg border border-pole/50 bg-pole/10 p-5" role="alert">
      <svg viewBox="0 0 32 32" class="h-9 w-9 shrink-0" aria-hidden="true">
        <rect x="6" y="6" width="20" height="20" rx="2.5" transform="rotate(45 16 16)" fill="#f2c400" stroke="#1b1d1f" stroke-width="1.5" />
        <path d="M16 10.5v7" stroke="#1b1d1f" stroke-width="2.6" stroke-linecap="round" />
        <circle cx="16" cy="21.5" r="1.6" fill="#1b1d1f" />
      </svg>
      <div>
        <h2 class="font-bold text-paint">Hay movimientos que se cruzan</h2>
        <ul class="mt-1 space-y-1 text-sm text-paint-dim">
          <li v-for="(error, idx) in store.validationErrors" :key="idx">{{ error }}</li>
        </ul>
        <p class="mt-3 text-sm text-paint-dim">
          Revisa en qué brazo está cada luz, o
          <button @click="openRecommended" class="font-bold text-pole underline decoration-pole/40 underline-offset-2 hover:decoration-pole">parte de la configuración recomendada</button>.
        </p>
      </div>
    </section>

    <!-- Ubicación física de cada luz (la usa la validación de colisiones) -->
    <section v-if="Object.keys(store.lightApproachMap).length" class="panel p-5" aria-labelledby="where-title">
      <h2 id="where-title" class="text-lg font-bold">Dónde está cada semáforo</h2>
      <p class="mt-1 text-sm text-paint-dim">Para los vehiculares, el brazo por el que llega el tráfico que controlan. Para los peatonales, la cebra que cruzan. Con esto se detectan los movimientos que se cruzan.</p>
      <div class="mt-4 flex flex-wrap gap-2">
        <label
          v-for="(leg, id) in store.lightApproachMap"
          :key="id"
          class="flex items-center gap-2 rounded-md border border-asphalt-600 bg-asphalt-950 py-1 pl-3 pr-1 text-sm"
        >
          <span class="text-paint-dim">
            {{ pedIds.has(Number(id)) ? 'Peatonal' : 'Luz' }} <span class="num font-semibold text-paint">{{ id }}</span>
          </span>
          <select
            :value="leg"
            @change="store.setLightApproach(id, $event.target.value)"
            class="rounded bg-asphalt-800 px-2 py-1 font-semibold text-paint focus:outline-none focus-visible:outline-pole"
          >
            <option v-for="opt in legOptions" :key="opt" :value="opt">{{ APPROACHES[opt] }}</option>
          </select>
        </label>
      </div>
    </section>

    <!-- Fases -->
    <section class="flex flex-col gap-4" aria-label="Lista de fases">
      <div v-if="store.phases.length === 0" class="rounded-lg border-2 border-dashed border-asphalt-600 px-6 py-12 text-center">
        <p class="font-semibold text-paint">Todavía no hay fases</p>
        <p class="mt-1 text-sm text-paint-dim">Deja que Semaluca las arme, parte de una plantilla o añádelas una a una.</p>
        <div class="mt-5 flex flex-wrap justify-center gap-2">
          <button @click="openRecommended" class="btn-primary">Configuración recomendada</button>
          <button @click="store.addPhase" class="btn-outline">Añadir fase</button>
        </div>
      </div>

      <article
        v-for="(phase, index) in store.phases"
        :key="phase.id"
        class="panel flex flex-col gap-5 p-5 sm:flex-row"
      >
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-3">
            <span class="num flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-asphalt-950 text-sm font-semibold text-pole">{{ index + 1 }}</span>
            <input
              type="text"
              v-model="phase.name"
              aria-label="Nombre de la fase"
              class="min-w-[10rem] flex-1 rounded-md border border-transparent bg-transparent px-2 py-1 text-xl font-bold text-paint transition-colors hover:border-asphalt-600 focus:border-pole focus:outline-none"
              placeholder="Nombre de la fase"
            />
            <label class="flex items-center gap-2 rounded-md border border-asphalt-600 bg-asphalt-950 py-1 pl-3 pr-2">
              <span class="h-3 w-3 rounded-full bg-lamp-green shadow-[0_0_8px_rgba(37,212,155,0.7)]" aria-hidden="true"></span>
              <span class="text-sm font-semibold text-paint-dim">Verde</span>
              <input type="number" v-model.number="phase.greenTime" min="1" aria-label="Segundos de verde" class="num w-12 bg-transparent text-center text-lg font-semibold text-paint focus:outline-none" />
              <span class="text-sm text-paint-faint">s</span>
            </label>
            <button @click="store.removePhase(phase.id)" class="btn-ghost px-2.5 hover:text-lamp-red" :aria-label="`Eliminar ${phase.name}`" title="Eliminar fase">
              <svg viewBox="0 0 16 16" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5h6.6L12 4" /></svg>
            </button>
          </div>

          <div class="mt-5">
            <h3 class="mb-2 text-sm font-semibold text-paint-dim">Señales de esta fase</h3>
            <ul class="space-y-2">
              <li v-for="signal in phase.signals" :key="signal.id" class="flex items-center gap-2">
                <input
                  type="text"
                  v-model="signal.lights"
                  @input="signal.lights = signal.lights.replace(/[^0-9, ]/g, '')"
                  maxlength="20"
                  placeholder="1, 3"
                  aria-label="Números de luz"
                  class="field num w-36"
                />
                <select v-model="signal.type" aria-label="Tipo de señal" class="field min-w-0 flex-1 sm:max-w-xs">
                  <option v-for="(config, key) in SIGNAL_TYPES" :key="key" :value="key">{{ config.name }}</option>
                </select>
                <button @click="store.removeSignalFromPhase(phase.id, signal.id)" class="btn-ghost shrink-0 px-2.5 hover:text-lamp-red" aria-label="Quitar señal">
                  <svg viewBox="0 0 16 16" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
                </button>
              </li>
            </ul>
            <button @click="store.addSignalToPhase(phase.id)" class="btn-ghost mt-2 -ml-2 text-pole hover:text-pole">+ Añadir señal</button>
          </div>
        </div>

        <div class="flex justify-center border-t border-asphalt-700 pt-5 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
          <SignalHeadPreview :signals="phase.signals" />
        </div>
      </article>
    </section>

    <!-- Contadores regresivos -->
    <section class="panel p-5" aria-labelledby="counters-title">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="counters-title" class="text-lg font-bold">Contadores</h2>
          <p class="mt-1 max-w-2xl text-sm text-paint-dim">Pantalla de 7 segmentos que muestra los segundos que faltan para que un semáforo cambie de color. Varios contadores pueden seguir al mismo semáforo. Máximo {{ MAX_COUNTERS }} por cruce.</p>
        </div>
        <button @click="store.addCounter(lightIds[0])" :disabled="!canAddCounter" class="btn-outline">Añadir contador</button>
      </div>

      <p v-if="store.counters.length === 0" class="mt-4 text-sm text-paint-faint">
        {{ lightIds.length ? 'Sin contadores: el programa sale igual que siempre.' : 'Añade señales con su número de luz para poder asignar contadores.' }}
      </p>

      <ul v-else class="mt-4 space-y-2">
        <li v-for="c in store.counters" :key="c.id" class="flex flex-wrap items-center gap-2">
          <span class="num flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-asphalt-950 font-semibold text-pole" :aria-label="`Contador ${c.name}`">{{ c.name }}</span>
          <select v-model.number="c.head" aria-label="Semáforo que sigue" class="field w-auto min-w-[8rem]">
            <option v-if="!lightIds.includes(c.head)" :value="c.head">Luz {{ c.head }} (no existe)</option>
            <option v-for="id in lightIds" :key="id" :value="id">{{ lightLabel(id) }}</option>
          </select>
          <input
            type="text"
            v-model="c.label"
            maxlength="40"
            placeholder="Etiqueta (ej. Fases 1 y 2)"
            aria-label="Etiqueta para el asistente"
            class="field min-w-[10rem] flex-1"
          />
          <button @click="store.removeCounter(c.id)" class="btn-ghost shrink-0 px-2.5 hover:text-lamp-red" :aria-label="`Quitar contador ${c.name}`">
            <svg viewBox="0 0 16 16" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
          </button>
        </li>
      </ul>

      <ul v-if="counterIssues.length" class="mt-4 space-y-1 text-sm text-lamp-amber" role="status">
        <li v-for="(issue, idx) in counterIssues" :key="idx">{{ issue }}</li>
      </ul>
    </section>
  </div>
</template>
