<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useTrafficStore } from '../stores/trafficStore'
import { useAuthStore } from '../stores/authStore'
import { generateLua } from '../utils/LuaGenerator'
import { buildSequence, buildRedStates } from '../utils/sequence'
import { APPROACHES } from '../utils/conflicts'

const store = useTrafficStore()
const authStore = useAuthStore()
const luaCode = ref('')
const copied = ref(false)
const projectName = ref('')

const saveProject = () => {
  if (projectName.value.trim() === '') {
    alert("Por favor, ingresa un nombre para el proyecto.")
    return
  }
  store.saveCurrentConfig(projectName.value)
  alert("¡Proyecto guardado exitosamente!")
  projectName.value = ''
}

const savePreset = () => {
  if (projectName.value.trim() === '') {
    alert("Por favor, ingresa un nombre para la plantilla.")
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
  alert("¡Plantilla global guardada exitosamente!")
  projectName.value = ''
}

const copyToClipboard = () => {
  navigator.clipboard.writeText(luaCode.value)
  copied.value = true
  setTimeout(() => copied.value = false, 2000)
}

// Simulación: reproduce los mismos pasos que ejecuta el Lua exportado
const steps = computed(() => buildSequence(store))
const redStates = computed(() => buildRedStates(store.phases))
const stepIndex = ref(0)
const timeRemaining = ref(0)
let timer = null

const currentStep = computed(() => steps.value[stepIndex.value] || null)
const currentPhaseIndex = computed(() => currentStep.value?.phaseIndex ?? 0)

const startStep = (index) => {
  stepIndex.value = index
  timeRemaining.value = steps.value[index]?.duration ?? 0
}

const tick = () => {
  if (steps.value.length === 0) return
  timeRemaining.value--
  if (timeRemaining.value <= 0) startStep((stepIndex.value + 1) % steps.value.length)
}

onMounted(() => {
  luaCode.value = generateLua(store)
  startStep(0)
  timer = setInterval(tick, 1000)
})

onUnmounted(() => {
  clearInterval(timer)
})

const GREEN_ASPECTS = ['Green', 'StraightGreen', 'GreenArrowLeft', 'GreenArrowRight', 'GreenArrowUTurn', 'Cross']
const LIGHT_CLASSES = {
  green: 'bg-accent-green shadow-[0_0_15px_rgba(34,197,94,0.6)]',
  yellow: 'bg-yellow-400 shadow-[0_0_25px_rgba(250,204,21,1)] scale-110',
  red: 'bg-accent-red shadow-[0_0_10px_rgba(239,68,68,0.6)]'
}

// Igual que setAll() del Lua: una luz que no está en el paso actual muestra su rojo
const getLightColor = ([id]) => {
  const aspects = currentStep.value?.states[id] || [redStates.value[id] || 'Red']
  const base = aspects.map(a => a.replace(/_Blink$/, ''))
  if (base.some(a => GREEN_ASPECTS.includes(a))) {
    return LIGHT_CLASSES.green + (aspects.some(a => a.endsWith('_Blink')) ? ' animate-pulse' : '')
  }
  if (base.includes('Yellow')) return LIGHT_CLASSES.yellow
  return LIGHT_CLASSES.red
}

const getSignalType = (id) => {
  const currentPhase = store.phases[currentPhaseIndex.value]
  if (currentPhase) {
    const activeSignal = currentPhase.signals.find(s => s.lights && s.lights.split(',').map(l=>parseInt(l.trim())).includes(id))
    if (activeSignal) return activeSignal.type
  }

  for (const phase of store.phases) {
    if (!phase) continue
    const signal = phase.signals.find(s => s.lights && s.lights.split(',').map(l=>parseInt(l.trim())).includes(id))
    if (signal) return signal.type
  }
  return 'Full'
}

// [0: Norte, 1: Sur, 2: Este, 3: Oeste], según el mismo mapa que usa la validación
const physicalSides = computed(() => {
  const sides = { N: [], S: [], E: [], W: [] }
  for (const [id, leg] of Object.entries(store.lightApproachMap)) {
    sides[leg].push(Number(id))
  }
  return [sides.N, sides.S, sides.E, sides.W]
})
</script>

<template>
  <div class="flex-1 flex flex-col md:flex-row gap-4 min-h-0">
    
    <!-- Panel Izquierdo: Simulación -->
    <div class="w-full md:w-1/2 glass-panel flex flex-col p-4 relative min-h-0">
      <h2 class="text-xl font-bold text-white mb-2 flex items-center gap-2 shrink-0">
        <span class="w-3 h-3 rounded-full bg-accent-red animate-pulse"></span>
        Simulación en Vivo
      </h2>
      <p class="text-slate-400 text-xs mb-4 shrink-0">
        Fase: <span class="text-white font-bold">{{ store.phases[currentPhaseIndex]?.name || 'Ninguna' }}</span> | 
        Tiempo: <span class="text-accent-yellow font-bold">{{ timeRemaining }}s</span> | 
        Modo: <span class="text-white font-bold uppercase">{{ store.intersectionType }}</span>
      </p>
      
      <div class="flex-1 bg-dark-900 rounded-2xl border border-white/5 relative flex items-center justify-center overflow-hidden">
        
        <!-- Contenedor central de la intersección -->
        <div class="relative w-64 h-64">
          
          <!-- Cuadro central de la intersección (asfalto) -->
          <div v-if="store.intersectionType !== 'custom'" class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 bg-[#1e293b] z-0"></div>

          <!-- Norte / Centro (Presente en 4-way, 3-way y custom) -->
          <div class="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-24 bg-[#1e293b] z-10">
            <!-- Marcas viales -->
            <div class="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-0.5 bg-dashed bg-white/20"></div>
            <!-- Text Label -->
            <span class="absolute top-3 left-1/2 -translate-x-1/2 px-1 bg-[#1e293b] text-[10px] text-slate-400 font-bold whitespace-nowrap">
              {{ APPROACHES.N }}
            </span>
            <!-- Semáforos -->
            <div class="absolute bottom-2 left-2 flex gap-1.5 bg-dark-900 p-1.5 rounded-xl border border-white/10 shadow-lg" v-if="physicalSides[0]?.length">
              <div v-for="id in physicalSides[0]" :key="id" class="flex flex-col items-center gap-1">
                <span class="text-[8px] font-mono text-slate-500 leading-none">{{ id }}</span>
                <div class="w-4 h-4 rounded-full transition-all duration-300 flex items-center justify-center" :class="getLightColor([id])">
                  <svg v-if="getSignalType(id) === 'Left'" xmlns="http://www.w3.org/2000/svg" class="h-2.5 w-2.5 text-dark-950" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14l-4-4 4-4" /><path d="M5 10h11a4 4 0 0 1 0 8h-1" /></svg>
                  <svg v-else-if="getSignalType(id) === 'Straight'" xmlns="http://www.w3.org/2000/svg" class="h-2.5 w-2.5 text-dark-950" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5" /><path d="M5 12l7-7 7 7" /></svg>
                </div>
              </div>
            </div>
          </div>

          <!-- Sur (Solo en 4-way y Custom) -->
          <div v-if="store.intersectionType === '4-way' || store.intersectionType === 'custom'" class="absolute bottom-0 left-1/2 -translate-x-1/2 w-24 h-24 bg-[#1e293b] z-10">
            <!-- Marcas viales -->
            <div class="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-0.5 bg-dashed bg-white/20"></div>
            <!-- Text Label -->
            <span class="absolute bottom-3 left-1/2 -translate-x-1/2 px-1 bg-[#1e293b] text-[10px] text-slate-400 font-bold whitespace-nowrap">
              {{ APPROACHES.S }}
            </span>
            <!-- Semáforos -->
            <div class="absolute top-2 right-2 flex gap-1.5 bg-dark-900 p-1.5 rounded-xl border border-white/10 shadow-lg" v-if="physicalSides[1]?.length">
              <div v-for="id in physicalSides[1]" :key="id" class="flex flex-col items-center gap-1">
                <span class="text-[8px] font-mono text-slate-500 leading-none">{{ id }}</span>
                <div class="w-4 h-4 rounded-full transition-all duration-300 flex items-center justify-center" :class="getLightColor([id])">
                  <svg v-if="getSignalType(id) === 'Left'" xmlns="http://www.w3.org/2000/svg" class="h-2.5 w-2.5 text-dark-950" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14l-4-4 4-4" /><path d="M5 10h11a4 4 0 0 1 0 8h-1" /></svg>
                  <svg v-else-if="getSignalType(id) === 'Straight'" xmlns="http://www.w3.org/2000/svg" class="h-2.5 w-2.5 text-dark-950" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5" /><path d="M5 12l7-7 7 7" /></svg>
                </div>
              </div>
            </div>
          </div>

          <!-- Este / Derecha (Presente en 4-way, 3-way y custom) -->
          <div class="absolute right-0 top-1/2 -translate-y-1/2 w-24 h-24 bg-[#1e293b] z-10">
            <!-- Marcas viales -->
            <div class="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-0.5 bg-dashed bg-white/20"></div>
            <!-- Text Label -->
            <span class="absolute top-1/2 right-3 -translate-y-1/2 py-1 bg-[#1e293b] text-[10px] text-slate-400 font-bold whitespace-nowrap" style="writing-mode: vertical-rl;">
              {{ APPROACHES.E }}
            </span>
            <!-- Semáforos -->
            <div class="absolute top-2 left-2 flex flex-col gap-1.5 bg-dark-900 p-1.5 rounded-xl border border-white/10 shadow-lg" v-if="physicalSides[2]?.length">
              <div v-for="id in physicalSides[2]" :key="id" class="flex items-center gap-1">
                <span class="text-[8px] font-mono text-slate-500 leading-none w-3 text-center">{{ id }}</span>
                <div class="w-4 h-4 rounded-full transition-all duration-300 flex items-center justify-center" :class="getLightColor([id])">
                  <svg v-if="getSignalType(id) === 'Left'" xmlns="http://www.w3.org/2000/svg" class="h-2.5 w-2.5 text-dark-950" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14l-4-4 4-4" /><path d="M5 10h11a4 4 0 0 1 0 8h-1" /></svg>
                  <svg v-else-if="getSignalType(id) === 'Straight'" xmlns="http://www.w3.org/2000/svg" class="h-2.5 w-2.5 text-dark-950" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5" /><path d="M5 12l7-7 7 7" /></svg>
                </div>
              </div>
            </div>
          </div>

          <!-- Oeste / Izquierda (Presente en 4-way, 3-way y custom) -->
          <div class="absolute left-0 top-1/2 -translate-y-1/2 w-24 h-24 bg-[#1e293b] z-10">
            <!-- Marcas viales -->
            <div class="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-0.5 bg-dashed bg-white/20"></div>
            <!-- Text Label -->
            <span class="absolute top-1/2 left-3 py-1 bg-[#1e293b] text-[10px] text-slate-400 font-bold whitespace-nowrap" style="writing-mode: vertical-rl; transform: translateY(-50%) rotate(180deg);">
              {{ APPROACHES.W }}
            </span>
            <!-- Semáforos -->
            <div class="absolute bottom-2 right-2 flex flex-col gap-1.5 bg-dark-900 p-1.5 rounded-xl border border-white/10 shadow-lg" v-if="physicalSides[3]?.length">
              <div v-for="id in physicalSides[3]" :key="id" class="flex items-center gap-1 flex-row-reverse">
                <span class="text-[8px] font-mono text-slate-500 leading-none w-3 text-center">{{ id }}</span>
                <div class="w-4 h-4 rounded-full transition-all duration-300 flex items-center justify-center" :class="getLightColor([id])">
                  <svg v-if="getSignalType(id) === 'Left'" xmlns="http://www.w3.org/2000/svg" class="h-2.5 w-2.5 text-dark-950" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14l-4-4 4-4" /><path d="M5 10h11a4 4 0 0 1 0 8h-1" /></svg>
                  <svg v-else-if="getSignalType(id) === 'Straight'" xmlns="http://www.w3.org/2000/svg" class="h-2.5 w-2.5 text-dark-950" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5" /><path d="M5 12l7-7 7 7" /></svg>
                </div>
              </div>
            </div>
          </div>
          
          <!-- Hub central (Solo para Custom) -->
          <div v-if="store.intersectionType === 'custom'" class="absolute w-12 h-12 bg-dark-800 rounded-full border-2 border-white/20 z-20 flex items-center justify-center">
            <span class="text-[8px] text-slate-400">HUB</span>
          </div>

        </div>

      </div>
    </div>

    <!-- Panel Derecho: Código Lua -->
    <div class="w-full md:w-1/2 glass-panel flex flex-col p-0 relative min-h-0">
      <div class="p-4 border-b border-white/5 flex justify-between items-center bg-[#0b101a] shrink-0">
        <div>
          <h2 class="text-xl font-bold text-white mb-1">Código Generado</h2>
          <p class="text-slate-400 text-xs">Insértalo en tu computadora OpenComputers.</p>
        </div>
        <button @click="copyToClipboard" class="btn-primary text-sm px-4 py-2 flex items-center gap-2">
          <svg v-if="!copied" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
          </svg>
          {{ copied ? 'Copiado!' : 'Copiar' }}
        </button>
      </div>

      <div v-if="store.validationErrors.length" class="px-4 py-3 border-b border-amber-500/30 bg-amber-500/10 shrink-0">
        <p class="text-sm font-bold text-amber-300 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          Este código tiene posibles colisiones
        </p>
        <ul class="mt-1 text-xs text-slate-300 space-y-0.5">
          <li v-for="(error, idx) in store.validationErrors" :key="idx">{{ error }}</li>
        </ul>
        <p class="mt-1 text-xs text-slate-400">Van también como comentario al inicio del script. Revísalas en el paso de Fases antes de cargarlo en el cruce.</p>
      </div>

      <div class="flex-1 relative">
        <div class="absolute inset-0 overflow-auto p-4 bg-[#06090e] font-mono text-xs text-slate-300">
          <pre><code>{{ luaCode }}</code></pre>
        </div>
      </div>
      
      <div class="p-3 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-3 bg-[#0b101a] shrink-0">
        
        <!-- Guardar Proyecto -->
        <!-- Guardar Proyecto / Plantilla -->
        <div class="flex items-center gap-2 w-full sm:w-auto">
          <input 
            v-model="projectName" 
            type="text" 
            :placeholder="authStore.isAdmin ? 'Nombre de proyecto/plantilla...' : 'Nombre del proyecto...'" 
            class="bg-dark-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-accent-yellow flex-1"
          />
          <button @click="saveProject" class="bg-accent-green hover:bg-green-500 text-white px-3 py-2 rounded-lg text-sm font-bold flex items-center gap-1 transition-colors shadow-[0_0_15px_rgba(34,197,94,0.3)] whitespace-nowrap">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" /></svg>
            <span class="hidden sm:inline">Guardar Proyecto</span>
            <span class="sm:hidden">Proyecto</span>
          </button>
          
          <button v-if="authStore.isAdmin" @click="savePreset" class="bg-accent-yellow hover:bg-yellow-500 text-dark-900 px-3 py-2 rounded-lg text-sm font-bold flex items-center gap-1 transition-colors shadow-[0_0_15px_rgba(250,204,21,0.3)] whitespace-nowrap">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
            <span class="hidden sm:inline">Guardar Plantilla</span>
            <span class="sm:hidden">Plantilla</span>
          </button>
        </div>

        <div class="flex items-center gap-3 w-full sm:w-auto">

          <button @click="store.currentStep = 0" class="btn-primary px-4 py-2 flex items-center gap-2 text-sm">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            Menú Principal
          </button>
        </div>
      </div>
    </div>

  </div>
</template>
