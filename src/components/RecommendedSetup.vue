<script setup>
// Arma luces, ubicaciones y fases sin colisiones a partir de dos preguntas
import { ref, computed } from 'vue'
import { useTrafficStore } from '../stores/trafficStore'
import { recommendConfig } from '../utils/recommend'
import { buildSequence, buildRedStates } from '../utils/sequence'
import { getLightApproaches, APPROACHES } from '../utils/conflicts'
import { lampState, signalTypeFor, splitSides } from '../utils/lamps'
import { useCycleClock } from '../utils/useCycleClock'
import IntersectionMap from './IntersectionMap.vue'
import TimingDiagram from './TimingDiagram.vue'

const emit = defineEmits(['applied', 'close'])
const store = useTrafficStore()

const leftTurns = ref(false)
const pedestrians = ref('none')

const LEFT_OPTIONS = [
  { id: false, label: 'Con el verde normal', desc: 'Giran cediendo el paso a quien viene de frente. Ciclo más corto.' },
  { id: true, label: 'Con fase propia', desc: 'Flecha verde antes de cada eje. Más seguro en avenidas con mucho tránsito.' }
]
const PED_OPTIONS = [
  { id: 'none', label: 'Sin peatonales', desc: 'Solo semáforos para vehículos.' },
  { id: 'parallel', label: 'Junto al tráfico', desc: 'Cruzan la calle que está en rojo mientras pasa la otra.' },
  { id: 'exclusive', label: 'Fase exclusiva', desc: 'Todos los carros en rojo y los peatones cruzan a la vez.' }
]

const config = computed(() => recommendConfig({
  intersectionType: store.intersectionType,
  leftTurns: leftTurns.value,
  pedestrians: pedestrians.value
}))

// Vista previa con los tiempos globales y el controlador actuales
const previewState = computed(() => ({
  ...config.value,
  intersectionType: store.intersectionType,
  hardwareModel: store.hardwareModel,
  globalSettings: store.globalSettings
}))
const steps = computed(() => buildSequence(previewState.value))
const redStates = computed(() => buildRedStates(config.value.phases))
const approaches = computed(() => getLightApproaches(previewState.value))
const sides = computed(() => splitSides(approaches.value, config.value.phases))
const { currentStep, elapsed } = useCycleClock(steps)
const phaseIndex = computed(() => currentStep.value?.phaseIndex ?? 0)
const lampFor = id => lampState(currentStep.value, redStates.value, id)
const typeFor = id => signalTypeFor(config.value.phases, phaseIndex.value, id)
const cycle = computed(() => steps.value.reduce((t, s) => t + s.duration, 0))

const lightList = ids => ids.map(id => ({ id, leg: APPROACHES[config.value.lightApproaches[id]] }))

const apply = () => {
  store.applyConfig(config.value)
  emit('applied')
}
</script>

<template>
  <section class="panel overflow-hidden" aria-labelledby="rec-title">
    <div class="flex items-start justify-between gap-4 border-b border-asphalt-700 p-5">
      <div>
        <h2 id="rec-title" class="text-lg font-bold">Configuración recomendada</h2>
        <p class="mt-1 max-w-2xl text-sm text-paint-dim">
          Responde dos preguntas y Semaluca numera los semáforos, los ubica en cada brazo y arma fases que no chocan entre sí.
          <template v-if="store.intersectionType === 'custom'">Para un cruce personalizado se usa la forma de cruz.</template>
        </p>
      </div>
      <button @click="emit('close')" class="btn-ghost shrink-0 px-2.5" aria-label="Cerrar">
        <svg viewBox="0 0 16 16" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
      </button>
    </div>

    <div class="grid gap-6 p-5 lg:grid-cols-[1fr_minmax(0,22rem)]">
      <div class="flex flex-col gap-6">
        <fieldset>
          <legend class="field-label">¿Cómo giran a la izquierda?</legend>
          <div class="grid gap-3 sm:grid-cols-2">
            <button v-for="o in LEFT_OPTIONS" :key="String(o.id)" @click="leftTurns = o.id" :aria-pressed="leftTurns === o.id" class="choice px-4 py-3">
              <span class="block font-bold text-paint">{{ o.label }}</span>
              <span class="mt-0.5 block text-sm leading-snug text-paint-dim">{{ o.desc }}</span>
            </button>
          </div>
        </fieldset>

        <fieldset>
          <legend class="field-label">¿Y los peatones?</legend>
          <div class="grid gap-3 sm:grid-cols-3">
            <button v-for="o in PED_OPTIONS" :key="o.id" @click="pedestrians = o.id" :aria-pressed="pedestrians === o.id" class="choice px-4 py-3">
              <span class="block font-bold text-paint">{{ o.label }}</span>
              <span class="mt-0.5 block text-sm leading-snug text-paint-dim">{{ o.desc }}</span>
            </button>
          </div>
        </fieldset>

        <div>
          <h3 class="field-label">Cómo numerar las tarjetas en Minecraft</h3>
          <dl class="grid gap-2 text-sm">
            <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
              <dt class="w-24 shrink-0 text-paint-faint">Vehiculares</dt>
              <dd v-for="l in lightList(config.vehicleIds)" :key="l.id" class="rounded border border-asphalt-600 bg-asphalt-950 px-2 py-0.5">
                <span class="num font-semibold text-paint">{{ l.id }}</span> <span class="text-paint-dim">{{ l.leg }}</span>
              </dd>
            </div>
            <div v-if="config.pedestrianIds.length" class="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
              <dt class="w-24 shrink-0 text-paint-faint">Peatonales</dt>
              <dd v-for="l in lightList(config.pedestrianIds)" :key="l.id" class="rounded border border-asphalt-600 bg-asphalt-950 px-2 py-0.5">
                <span class="num font-semibold text-paint">{{ l.id }}</span> <span class="text-paint-dim">cebra {{ l.leg }}</span>
              </dd>
            </div>
          </dl>
        </div>

        <div>
          <p class="mb-3 text-sm text-paint-dim">
            <span class="num text-paint">{{ config.phases.length }}</span> fases, ciclo de <span class="num text-paint">{{ cycle }} s</span>
          </p>
          <TimingDiagram :steps="steps" :phases="config.phases" :elapsed="elapsed" :active-phase="phaseIndex" compact />
        </div>
      </div>

      <div class="flex flex-col gap-4">
        <div class="aspect-square w-full overflow-hidden rounded-md border border-asphalt-700 bg-asphalt-950">
          <IntersectionMap :type="store.intersectionType" :sides="sides.vehicle" :ped-sides="sides.pedestrian" :lamp-for="lampFor" :type-for="typeFor" />
        </div>
        <button @click="apply" class="btn-primary py-3 text-base">
          {{ store.phases.length ? 'Reemplazar mis fases' : 'Usar esta configuración' }}
        </button>
        <p v-if="store.phases.length" class="-mt-2 text-center text-sm text-paint-faint">
          Se cambian tus {{ store.phases.length }} fases y la ubicación de las luces. Los tiempos globales se mantienen.
        </p>
      </div>
    </div>
  </section>
</template>
