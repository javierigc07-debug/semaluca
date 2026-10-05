<script setup>
import { ref, onMounted, computed } from 'vue'
import { useTrafficStore } from '../stores/trafficStore'
import { useAuthStore } from '../stores/authStore'
import { generateLua } from '../utils/LuaGenerator'
import { buildSequence, buildRedStates } from '../utils/sequence'
import { activeCounters, counterPreview, counterWarnings, generateCountersConfig } from '../utils/counters'
import { lampState, signalTypeFor, splitSides } from '../utils/lamps'
import { useCycleClock } from '../utils/useCycleClock'
import IntersectionMap from './IntersectionMap.vue'
import TimingDiagram from './TimingDiagram.vue'

const store = useTrafficStore()
const authStore = useAuthStore()
const luaCode = ref('')
const copied = ref(false)
const projectName = ref('')
const saveStatus = ref(null) // { ok, text }

const say = (ok, text) => {
  saveStatus.value = { ok, text }
  setTimeout(() => { if (saveStatus.value?.text === text) saveStatus.value = null }, 4000)
}

const saveProject = () => {
  if (projectName.value.trim() === '') {
    say(false, 'Escribe un nombre para el proyecto.')
    return
  }
  store.saveCurrentConfig(projectName.value)
  say(true, authStore.isGuest
    ? `Guardado “${projectName.value}”. Como invitado, se borra al recargar.`
    : `Guardado “${projectName.value}”. Lo encuentras en el inicio.`)
  projectName.value = ''
}

const savePreset = () => {
  if (projectName.value.trim() === '') {
    say(false, 'Escribe un nombre para la plantilla.')
    return
  }
  const newPreset = {
    id: `preset-${Date.now()}`,
    name: projectName.value,
    intersectionType: store.intersectionType,
    lightApproaches: { ...store.lightApproachMap },
    phases: JSON.parse(JSON.stringify(store.phases))
  }
  store.presets.push(newPreset)
  store.saveGlobalPresets()
  say(true, `Plantilla “${projectName.value}” disponible para todos.`)
  projectName.value = ''
}

const copyToClipboard = async () => {
  await navigator.clipboard.writeText(luaCode.value)
  copied.value = true
  setTimeout(() => copied.value = false, 2000)
}

const downloadFile = (text, filename) => {
  const blob = new Blob([text], { type: 'text/x-lua' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}
const downloadLua = () => downloadFile(luaCode.value, 'semaforos.lua')

// Contadores: asistente de pantallas, avisos y vista previa de la cuenta
const configCode = ref('')
const configCopied = ref(false)
const copyConfig = async () => {
  await navigator.clipboard.writeText(configCode.value)
  configCopied.value = true
  setTimeout(() => configCopied.value = false, 2000)
}
const counters = computed(() => activeCounters(store))
const counterIssues = computed(() => counterWarnings(store))
const CLASS_BG = { green: 'bg-lamp-green', yellow: 'bg-lamp-amber', red: 'bg-lamp-red' }
const CLASS_WORDS = { green: 'verde', yellow: 'ámbar', red: 'rojo' }

const codeLines = computed(() => luaCode.value.split('\n'))
const configLines = computed(() => configCode.value.split('\n'))

// Simulación: reproduce los mismos pasos que ejecuta el Lua exportado
const steps = computed(() => buildSequence(store))
const redStates = computed(() => buildRedStates(store.phases))
const { currentStep, timeRemaining, elapsed } = useCycleClock(steps)
const currentPhaseIndex = computed(() => currentStep.value?.phaseIndex ?? 0)

const sides = computed(() => splitSides(store.lightApproachMap, store.phases))
const lampFor = id => lampState(currentStep.value, redStates.value, id)
const typeFor = id => signalTypeFor(store.phases, currentPhaseIndex.value, id)

const previews = computed(() => counters.value.map(c => counterPreview(steps.value, c.head)))

const STEP_WORDS = { green: 'en verde', blink: 'flecha intermitente', yellow: 'en ámbar', red: 'despeje en rojo' }

onMounted(() => {
  luaCode.value = generateLua(store)
  configCode.value = generateCountersConfig(store)
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <div>
      <h1 class="text-3xl font-extrabold tracking-tight sm:text-4xl">Código Lua</h1>
      <p class="mt-2 max-w-2xl text-paint-dim">La simulación sigue exactamente los mismos pasos que el programa. Cuando se comporte como esperas, cópialo en tu computadora.</p>
    </div>

    <div class="grid gap-6 lg:grid-cols-[minmax(0,26rem)_1fr]">
      <!-- Simulación -->
      <section class="panel overflow-hidden" aria-labelledby="sim-title">
        <div class="flex items-baseline justify-between gap-4 border-b border-asphalt-700 px-4 py-3">
          <div class="min-w-0">
            <h2 id="sim-title" class="sr-only">Simulación</h2>
            <p class="truncate font-bold">{{ store.phases[currentPhaseIndex]?.name || 'Sin fases' }}</p>
            <p class="text-sm text-paint-dim">{{ STEP_WORDS[currentStep?.kind] || 'Añade fases para ver el ciclo' }}</p>
          </div>
          <p v-if="currentStep" class="num shrink-0 text-3xl font-semibold">
            {{ timeRemaining }}<span class="ml-1 text-base text-paint-faint">s</span>
          </p>
        </div>
        <div class="aspect-square w-full bg-asphalt-950">
          <IntersectionMap :type="store.intersectionType" :sides="sides.vehicle" :ped-sides="sides.pedestrian" :lamp-for="lampFor" :type-for="typeFor" />
        </div>
        <div class="border-t border-asphalt-700 px-4 pb-3 pt-4">
          <TimingDiagram :steps="steps" :phases="store.phases" :elapsed="elapsed" :active-phase="currentPhaseIndex" compact />
        </div>
      </section>

      <!-- Código -->
      <section class="panel flex min-h-[32rem] flex-col overflow-hidden" aria-labelledby="code-title">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-asphalt-700 px-4 py-3">
          <div>
            <h2 id="code-title" class="font-bold">semaforos.lua</h2>
            <p class="text-sm text-paint-dim">
              <span class="num">{{ codeLines.length }}</span> líneas para el controlador {{ store.hardwareModel }}
            </p>
          </div>
          <div class="flex gap-2">
            <button @click="downloadLua" class="btn-outline">Descargar</button>
            <button @click="copyToClipboard" class="btn-primary min-w-[8.5rem]">
              <svg v-if="copied" viewBox="0 0 16 16" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" /></svg>
              {{ copied ? 'Copiado' : 'Copiar código' }}
            </button>
          </div>
        </div>

        <div v-if="store.validationErrors.length" class="flex gap-3 border-b border-pole/40 bg-pole/10 px-4 py-3" role="alert">
          <svg viewBox="0 0 32 32" class="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true">
            <rect x="6" y="6" width="20" height="20" rx="2.5" transform="rotate(45 16 16)" fill="#f2c400" stroke="#1b1d1f" stroke-width="1.5" />
            <path d="M16 10.5v7" stroke="#1b1d1f" stroke-width="2.6" stroke-linecap="round" />
            <circle cx="16" cy="21.5" r="1.6" fill="#1b1d1f" />
          </svg>
          <div class="text-sm">
            <p class="font-bold text-paint">Este programa tiene movimientos que se cruzan</p>
            <ul class="mt-1 space-y-0.5 text-paint-dim">
              <li v-for="(error, idx) in store.validationErrors" :key="idx">{{ error }}</li>
            </ul>
            <p class="mt-1 text-paint-faint">También van como comentario al inicio del script. Corrígelos en el paso de Fases antes de cargarlo.</p>
          </div>
        </div>

        <div class="relative flex-1">
          <div class="absolute inset-0 overflow-auto bg-asphalt-950 py-3">
            <pre class="num text-[13px] leading-6"><code><span v-for="(line, i) in codeLines" :key="i" class="flex"><span class="w-12 shrink-0 select-none pr-4 text-right text-paint-faint/60">{{ i + 1 }}</span><span class="whitespace-pre pr-4" :class="line.trim().startsWith('--') ? 'text-paint-faint' : 'text-paint'">{{ line }}</span></span></code></pre>
          </div>
        </div>

        <form @submit.prevent="saveProject" class="flex flex-wrap items-center gap-2 border-t border-asphalt-700 px-4 py-3">
          <label for="project-name" class="sr-only">Nombre</label>
          <input
            id="project-name"
            v-model="projectName"
            type="text"
            :placeholder="authStore.isAdmin ? 'Nombre del proyecto o plantilla' : 'Nombre del proyecto'"
            class="field min-w-[12rem] flex-1"
          />
          <button type="submit" class="btn-outline">Guardar proyecto</button>
          <button v-if="authStore.isAdmin" type="button" @click="savePreset" class="btn-outline">Guardar como plantilla</button>
          <p class="w-full text-sm empty:hidden" :class="saveStatus?.ok ? 'text-lamp-green' : 'text-lamp-red'" role="status">{{ saveStatus?.text }}</p>
        </form>
      </section>
    </div>

    <!-- Contadores -->
    <section v-if="counters.length" class="flex flex-col gap-6" aria-labelledby="counters-title">
      <div>
        <h2 id="counters-title" class="text-2xl font-extrabold tracking-tight">Contadores</h2>
        <p class="mt-1 max-w-2xl text-paint-dim">Las pantallas no se conocen desde aquí: corre una vez <span class="num">config_contadores.lua</span> en el computador para asignarlas, y reinicia después el semáforo.</p>
      </div>

      <div v-if="counterIssues.length" class="flex gap-3 rounded-lg border border-pole/40 bg-pole/10 px-4 py-3 text-sm" role="alert">
        <ul class="space-y-0.5 text-paint">
          <li v-for="(issue, idx) in counterIssues" :key="idx">{{ issue }}</li>
        </ul>
      </div>

      <div class="grid gap-6 lg:grid-cols-2">
        <!-- Vista previa de la cuenta -->
        <section class="panel overflow-hidden" aria-labelledby="preview-title">
          <div class="border-b border-asphalt-700 px-4 py-3">
            <h3 id="preview-title" class="font-bold">Con qué número arranca cada color</h3>
            <p class="text-sm text-paint-dim">Segundos mostrados al empezar cada paso. Si el color sigue del paso anterior, la cuenta no se reinicia.</p>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead>
                <tr class="text-left text-paint-dim">
                  <th scope="col" class="px-4 py-2 font-semibold">Paso</th>
                  <th v-for="c in counters" :key="c.id" scope="col" class="px-4 py-2 font-semibold">
                    Contador {{ c.name }} <span class="font-normal text-paint-faint">· luz {{ c.head }}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(step, i) in steps" :key="i" class="border-t border-asphalt-700">
                  <th scope="row" class="px-4 py-2 text-left font-normal">
                    <span class="num mr-2 text-paint-faint">{{ i + 1 }}</span>{{ store.phases[step.phaseIndex]?.name || 'Fase' }}
                    <span class="text-paint-faint">· {{ STEP_WORDS[step.kind] }} · {{ step.duration }} s</span>
                  </th>
                  <td v-for="(rows, ci) in previews" :key="ci" class="px-4 py-2">
                    <span class="flex items-center gap-2">
                      <span class="h-2.5 w-2.5 shrink-0 rounded-full" :class="CLASS_BG[rows[i].cls]" :title="CLASS_WORDS[rows[i].cls]"></span>
                      <span class="sr-only">{{ CLASS_WORDS[rows[i].cls] }}</span>
                      <template v-if="rows[i].restarts">
                        <span class="num font-semibold">{{ rows[i].value }}</span>
                      </template>
                      <template v-else-if="i === 0">
                        <span class="num text-paint-dim">{{ rows[i].value }}</span>
                        <span class="text-paint-faint">solo el 1.er ciclo</span>
                      </template>
                      <span v-else class="text-paint-faint">continúa</span>
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Asistente -->
        <section class="panel flex min-h-[24rem] flex-col overflow-hidden" aria-labelledby="config-title">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-asphalt-700 px-4 py-3">
            <div>
              <h3 id="config-title" class="font-bold">config_contadores.lua</h3>
              <p class="text-sm text-paint-dim">Guarda las pantallas en <span class="num">/home/contadores.cfg</span></p>
            </div>
            <div class="flex gap-2">
              <button @click="downloadFile(configCode, 'config_contadores.lua')" class="btn-outline">Descargar</button>
              <button @click="copyConfig" class="btn-outline min-w-[8.5rem]">{{ configCopied ? 'Copiado' : 'Copiar código' }}</button>
            </div>
          </div>
          <div class="relative flex-1">
            <div class="absolute inset-0 overflow-auto bg-asphalt-950 py-3">
              <pre class="num text-[13px] leading-6"><code><span v-for="(line, i) in configLines" :key="i" class="flex"><span class="w-12 shrink-0 select-none pr-4 text-right text-paint-faint/60">{{ i + 1 }}</span><span class="whitespace-pre pr-4" :class="line.trim().startsWith('--') ? 'text-paint-faint' : 'text-paint'">{{ line }}</span></span></code></pre>
            </div>
          </div>
        </section>
      </div>
    </section>
  </div>
</template>
