<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useTrafficStore } from '../stores/trafficStore'
import { useAuthStore } from '../stores/authStore'
import { generateLua } from '../utils/LuaGenerator'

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
    phases: JSON.parse(JSON.stringify(store.phases))
  }
  store.presets.push(newPreset)
  store.saveGlobalPresets()
  alert("¡Plantilla global guardada exitosamente!")
  projectName.value = ''
}

// Simulación State
const currentPhaseIndex = ref(0)
const currentColor = ref('Red') // 'Green', 'Yellow', 'Red', 'SafeRed'
const timeRemaining = ref(0)
let timer = null

const copyToClipboard = () => {
  navigator.clipboard.writeText(luaCode.value)
  copied.value = true
  setTimeout(() => copied.value = false, 2000)
}

const activeSignals = computed(() => {
  if (store.phases.length === 0) return []
  return store.phases[currentPhaseIndex.value]?.signals || []
})

// Simular el ciclo de semáforos
const runSimulation = async () => {
  if (store.phases.length === 0) return

  const phase = store.phases[currentPhaseIndex.value]
  
  let skipYellowRed = false
  if (store.hardwareModel === 'CTe 05') {
    const activeSigs = store.phases[currentPhaseIndex.value]?.signals || []
    const nextPhase = store.phases[(currentPhaseIndex.value + 1) % store.phases.length]
    if (nextPhase && nextPhase.signals) {
      activeSigs.forEach(sig => {
        if (sig.type === 'Left' && sig.lights) {
          const ids = sig.lights.split(',').map(l=>parseInt(l.trim()))
          nextPhase.signals.forEach(ns => {
            if ((ns.type === 'Full' || ns.type === 'Straight') && ns.lights) {
              const nids = ns.lights.split(',').map(l=>parseInt(l.trim()))
              if (ids.some(id => nids.includes(id))) {
                skipYellowRed = true
              }
            }
          })
        }
      })
    }
  }

  // Verde
  if (skipYellowRed && phase.greenTime > 7) {
    currentColor.value = 'Green'
    timeRemaining.value = phase.greenTime - 7
    await waitSecs(phase.greenTime - 7)
    
    currentColor.value = 'GreenBlink'
    timeRemaining.value = 7
    await waitSecs(7)
  } else {
    currentColor.value = 'Green'
    timeRemaining.value = phase.greenTime
    await waitSecs(phase.greenTime)
  }
  
  if (!skipYellowRed) {
    // Amarillo
    currentColor.value = 'Yellow'
    timeRemaining.value = store.globalSettings.globalYellowTime
    await waitSecs(store.globalSettings.globalYellowTime)

    // Rojo
    currentColor.value = 'Red'
    timeRemaining.value = store.globalSettings.globalRedTime
    await waitSecs(store.globalSettings.globalRedTime)
  }

  // Siguiente Fase
  currentPhaseIndex.value = (currentPhaseIndex.value + 1) % store.phases.length
  
  if (timer) runSimulation() // Continuar loop
}

const waitSecs = (secs) => {
  return new Promise(resolve => {
    let s = secs
    const interval = setInterval(() => {
      s--
      timeRemaining.value = s
      if (s <= 0) {
        clearInterval(interval)
        resolve()
      }
    }, 1000)
    store._currentInterval = interval
  })
}

onMounted(() => {
  luaCode.value = generateLua(store)
  timer = true
  runSimulation()
})

onUnmounted(() => {
  timer = false
  if (store._currentInterval) clearInterval(store._currentInterval)
})

const getLightColor = (zoneIds) => {
  const signal = activeSignals.value.find(s => {
    if (!s.lights) return false
    const signalIds = s.lights.split(',').map(l=>parseInt(l.trim()))
    return signalIds.some(id => zoneIds.includes(id))
  })
  
  if (signal) {
    let isTransitioningLeft = false
    if (store.hardwareModel === 'CTe 05' && signal.type === 'Left') {
      const nextPhase = store.phases[(currentPhaseIndex.value + 1) % store.phases.length]
      if (nextPhase && nextPhase.signals) {
        isTransitioningLeft = nextPhase.signals.some(ns => {
          if ((ns.type === 'Full' || ns.type === 'Straight') && ns.lights) {
            const nextIds = ns.lights.split(',').map(l=>parseInt(l.trim()))
            return nextIds.some(id => zoneIds.includes(id))
          }
          return false
        })
      }
    }

    if (currentColor.value === 'Green') return 'bg-accent-green shadow-[0_0_15px_rgba(34,197,94,0.6)]'
    if (currentColor.value === 'GreenBlink') {
      if (isTransitioningLeft) return 'bg-accent-green shadow-[0_0_15px_rgba(34,197,94,0.6)] animate-pulse'
      return 'bg-accent-green shadow-[0_0_15px_rgba(34,197,94,0.6)]'
    }
    
    if (currentColor.value === 'Yellow') {
      return 'bg-yellow-400 shadow-[0_0_25px_rgba(250,204,21,1)] scale-110'
    }
  }
  
  return 'bg-accent-red shadow-[0_0_10px_rgba(239,68,68,0.6)]'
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

const physicalSides = computed(() => {
  const sides = [[], [], [], []] // [0: Norte, 1: Sur, 2: Este, 3: Oeste]
  const seenIds = new Set()

  store.phases.forEach(phase => {
    if (!phase) return
    phase.signals.forEach(s => {
      if (s.lights) {
        s.lights.split(',').forEach(l => {
          const id = parseInt(l.trim())
          if (!isNaN(id) && !seenIds.has(id)) {
            seenIds.add(id)
          }
        })
      }
    })
  })

  const sortedIds = Array.from(seenIds).sort((a,b)=>a-b)
  const lightsPerSide = Math.max(1, Math.ceil(sortedIds.length / 4))
  
  sortedIds.forEach((id, index) => {
    const sideIndex = Math.floor(index / lightsPerSide)
    if (sideIndex === 0) sides[0].push(id) // Top (Norte)
    else if (sideIndex === 1) sides[1].push(id) // Bottom (Sur)
    else if (sideIndex === 2) sides[2].push(id) // Right (Este)
    else if (sideIndex >= 3) sides[3].push(id) // Left (Oeste)
  })

  return sides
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
            <span class="absolute top-3 left-1/2 -translate-x-1/2 text-[10px] text-slate-400 font-bold whitespace-nowrap">
              {{ store.phases[store.intersectionType === '3-way' ? 2 : 0]?.name || (store.intersectionType === '3-way' ? 'Centro' : 'Norte') }}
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
            <span class="absolute bottom-3 left-1/2 -translate-x-1/2 text-[10px] text-slate-400 font-bold whitespace-nowrap">
              {{ store.phases[1]?.name || 'Sur' }}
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
            <span class="absolute top-1/2 right-3 -translate-y-1/2 text-[10px] text-slate-400 font-bold whitespace-nowrap" style="writing-mode: vertical-rl;">
              {{ store.phases[store.intersectionType === '3-way' ? 1 : 2]?.name || (store.intersectionType === '3-way' ? 'Derecha' : 'Este') }}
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
            <span class="absolute top-1/2 left-3 -translate-y-1/2 text-[10px] text-slate-400 font-bold whitespace-nowrap" style="writing-mode: vertical-rl; transform: rotate(180deg);">
              {{ store.phases[store.intersectionType === '3-way' ? 0 : 3]?.name || (store.intersectionType === '3-way' ? 'Izquierda' : 'Oeste') }}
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
