<script setup>
import { ref, computed } from 'vue'
import { useTrafficStore, SIGNAL_TYPES } from '../stores/trafficStore'
import { APPROACHES, getLegsForDisplay } from '../utils/conflicts'

const store = useTrafficStore()
const legOptions = computed(() => getLegsForDisplay(store.intersectionType))
const showTemplatesModal = ref(false)
const showConfirmModal = ref(false)
const pendingPresetType = ref(null)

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
  <div class="glass-panel p-5 flex flex-col gap-3">
    <div class="flex justify-between items-start">
      <div>
        <h2 class="text-xl font-bold text-white mb-1">Gestor de Fases y Luces</h2>
        <p class="text-sm text-slate-400">Define las señales exactas para cada grupo de semáforos y la duración de la fase.</p>
      </div>
      <div class="flex gap-3">
        <!-- Selector de Plantillas (Abre Modal) -->
        <button 
          @click="showTemplatesModal = !showTemplatesModal"
          class="btn-outline flex items-center gap-2 border-accent-yellow/50 text-accent-yellow hover:bg-accent-yellow/10"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
          </svg>
          Plantillas Animadas
        </button>
        <button @click="store.addPhase" class="btn-primary flex items-center gap-2">
          <span>+ Agregar Fase</span>
        </button>
      </div>
    </div>

    <!-- Templates Inline Section -->
    <transition name="slide-up">
      <div v-if="showTemplatesModal" class="mb-4 mt-1">
        <div class="flex justify-between items-center mb-3">
          <p class="text-sm text-slate-400">Selecciona una configuración base para tu cruce.</p>
          <button @click="showTemplatesModal = false" class="text-slate-500 hover:text-white transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <button 
            v-for="preset in store.presets" 
            :key="preset.id"
            @click="applyPreset(preset.id)" 
            class="group w-full flex flex-col rounded-2xl border border-white/10 bg-dark-900/60 hover:bg-dark-800 transition-all duration-300 text-left overflow-hidden">
            
            <!-- Video Cover (Optional generic fallback) -->
            <div class="w-full aspect-video relative bg-black/80 overflow-hidden border-b border-white/10 flex items-center justify-center">
              <video v-if="preset.video" :src="preset.video" autoplay loop muted playsinline class="w-full h-full object-cover"></video>
              <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 text-slate-700 group-hover:text-accent-yellow transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5" />
              </svg>
            </div>

            <!-- Content -->
            <div class="p-5 flex gap-5 items-center w-full">
              <!-- Mini Intersection Diagram -->
              <div class="shrink-0 w-16 h-16 relative">
                <div class="absolute inset-0 flex items-center justify-center">
                  <div class="w-full h-[3px] bg-slate-600 rounded-full"></div>
                </div>
                <div class="absolute inset-0 flex items-center justify-center">
                  <div class="h-full w-[3px] bg-slate-600 rounded-full"></div>
                </div>
                <div class="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-0.5 w-2 h-2 rounded-full bg-accent-green shadow-[0_0_6px_rgba(34,197,94,0.8)]"></div>
                <div class="absolute right-0 top-1/2 -translate-y-1/2 translate-x-0.5 w-2 h-2 rounded-full bg-accent-green shadow-[0_0_6px_rgba(34,197,94,0.8)]"></div>
              </div>
              
              <!-- Info -->
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-3 mb-1">
                  <h4 class="text-lg font-bold text-white group-hover:text-accent-yellow transition-colors truncate">{{ preset.name }}</h4>
                  <span class="px-2 py-0.5 bg-accent-yellow/10 text-accent-yellow text-[10px] font-bold tracking-wider uppercase rounded-full border border-accent-yellow/20 whitespace-nowrap">{{ preset.phases.length }} Fases</span>
                </div>
                <p v-if="preset.description" class="text-[11px] text-slate-400 mb-1 leading-tight">{{ preset.description }}</p>
                <p class="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Tipo: {{ preset.intersectionType }}</p>
              </div>
            </div>
          </button>
        </div>
      </div>
    </transition>

    <!-- Modal de Confirmación -->
    <transition name="fade">
      <div v-if="showConfirmModal" class="fixed inset-0 z-[60] flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-black/80 backdrop-blur-md" @click="cancelPreset"></div>
        <div class="bg-dark-950 p-6 max-w-md w-full relative z-10 flex flex-col gap-5 border-2 border-accent-yellow/40 rounded-2xl shadow-[0_0_50px_rgba(234,179,8,0.25),0_20px_40px_rgba(0,0,0,0.8)]">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-accent-yellow/20 flex items-center justify-center shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-accent-yellow" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <h3 class="text-xl font-bold text-white">¿Reemplazar Fases?</h3>
              <p class="text-sm text-slate-400 mt-1">Esto eliminará todas las fases actuales y cargará la configuración de la plantilla. ¿Estás seguro?</p>
            </div>
          </div>
          
          <div class="flex justify-end gap-3 mt-2">
            <button @click="cancelPreset" class="btn-outline px-4 py-2 text-sm">
              Cancelar
            </button>
            <button @click="confirmPreset" class="bg-accent-yellow hover:bg-yellow-500 text-dark-950 font-bold px-4 py-2 rounded-lg text-sm transition-colors shadow-[0_0_15px_rgba(234,179,8,0.3)]">
              Sí, reemplazar
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- Ubicación física de cada luz (la usa la validación de colisiones) -->
    <div v-if="Object.keys(store.lightApproachMap).length" class="p-4 bg-dark-900/60 border border-white/5 rounded-2xl">
      <div class="flex items-baseline justify-between gap-4 mb-3 flex-wrap">
        <span class="text-sm font-bold text-slate-300">Ubicación de los semáforos</span>
        <span class="text-xs text-slate-500">Brazo del cruce por el que llega el tráfico que controla cada luz.</span>
      </div>
      <div class="flex flex-wrap gap-2">
        <label
          v-for="(leg, id) in store.lightApproachMap"
          :key="id"
          class="flex items-center gap-2 bg-dark-800 border border-white/5 rounded-lg pl-3 pr-1 py-1 text-sm text-slate-300"
        >
          Luz {{ id }}
          <select
            :value="leg"
            @change="store.setLightApproach(id, $event.target.value)"
            class="bg-dark-900 border border-white/5 rounded-md px-2 py-1 text-white focus:outline-none focus:border-accent-yellow text-sm"
          >
            <option v-for="opt in legOptions" :key="opt" :value="opt">{{ APPROACHES[opt] }}</option>
          </select>
        </label>
      </div>
    </div>

    <!-- Panel de Advertencias (Validaciones Lógicas) -->
    <div v-if="store.validationErrors && store.validationErrors.length > 0" class="mt-4 p-4 bg-accent-yellow/10 border border-accent-yellow/30 rounded-xl relative overflow-hidden">
      <div class="absolute -left-2 -top-2 w-16 h-16 bg-accent-yellow/20 rounded-full blur-xl"></div>
      <h3 class="text-accent-yellow font-bold flex items-center gap-2 mb-2 relative z-10">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
        Advertencia de Colisión Lógica Detectada
      </h3>
      <ul class="text-accent-yellow/80 text-sm space-y-1">
        <li v-for="(error, idx) in store.validationErrors" :key="idx" class="flex items-center gap-2">
          <span class="w-1 h-1 bg-accent-yellow rounded-full"></span>
          {{ error }}
        </li>
      </ul>
    </div>

    <!-- FASES -->
    <div class="space-y-4 mt-2">
      <div v-if="store.phases.length === 0" class="text-center py-8 border-2 border-dashed border-white/10 rounded-2xl">
        <p class="text-sm text-slate-500">No hay fases. Agrega una para empezar.</p>
      </div>

      <div 
        v-for="(phase, index) in store.phases" 
        :key="phase.id"
        class="bg-dark-900/60 border border-white/5 rounded-2xl p-4 relative group hover:border-white/10 transition-colors"
      >

        <div class="flex items-center justify-between mb-4 gap-4 flex-wrap">
          <div class="flex items-center gap-4 flex-1 min-w-[200px]">
            <div class="w-10 h-10 rounded-full bg-accent-yellow/20 text-accent-yellow flex items-center justify-center font-bold text-lg shrink-0">
              {{ index + 1 }}
            </div>
            <input 
              type="text" 
              v-model="phase.name" 
              class="bg-transparent border-b border-transparent hover:border-white/20 focus:border-accent-yellow text-xl font-bold text-white focus:outline-none px-2 py-1 flex-1 transition-colors"
              placeholder="Nombre de la fase..."
            />
          </div>
          
          <div class="flex items-center gap-1">
            <div class="flex items-center gap-3 bg-dark-800/80 px-4 py-2 rounded-xl border border-accent-green/20">
              <span class="w-2 h-2 rounded-full bg-accent-green shadow-[0_0_10px_rgba(34,197,94,0.6)]"></span>
              <span class="text-accent-green font-bold text-sm">Verde:</span>
              <input type="number" v-model.number="phase.greenTime" class="w-16 bg-transparent border-none text-white text-xl font-bold focus:outline-none text-center" min="1"/>
              <span class="text-slate-500 text-xs">seg</span>
            </div>

            <button 
              @click="store.removePhase(phase.id)"
              class="text-slate-500 hover:text-accent-red opacity-0 group-hover:opacity-100 transition-opacity p-2"
              title="Eliminar Fase"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd" />
              </svg>
            </button>
          </div>
        </div>

        <!-- SEÑALES (MÚLTIPLES POR FASE) -->
        <div class="flex flex-col lg:flex-row gap-8">
          
          <!-- Lado Izquierdo: Controles -->
          <div class="flex-1">
            <div class="flex justify-between items-center mb-4">
              <span class="text-sm font-bold text-slate-300">Luces Activas en esta Fase</span>
              <button @click="store.addSignalToPhase(phase.id)" class="text-accent-yellow text-sm font-semibold hover:text-yellow-400">+ Añadir Señal</button>
            </div>
            <div class="space-y-3">
              <div v-for="signal in phase.signals" :key="signal.id" class="flex gap-3 items-center">
                <input 
                  type="text" 
                  v-model="signal.lights" 
                  @input="signal.lights = signal.lights.replace(/[^0-9, ]/g, '')"
                  maxlength="20"
                  placeholder="IDs (ej: 1, 3)"
                  class="w-24 bg-dark-800 border border-white/5 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-accent-yellow text-sm"
                />
                <select v-model="signal.type" class="flex-1 bg-dark-800 border border-white/5 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-accent-yellow text-sm">
                  <option v-for="(config, key) in SIGNAL_TYPES" :key="key" :value="key">{{ config.name }}</option>
                </select>
                <button @click="store.removeSignalFromPhase(phase.id, signal.id)" class="text-slate-500 hover:text-accent-red transition-colors shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" /></svg>
                </button>
              </div>
            </div>
          </div>

          <!-- Lado Derecho: Preview Visual Dinámico -->
          <div class="w-full lg:w-48 flex flex-col items-center justify-center relative">
            <h4 class="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-4">Vista Previa</h4>
            
            <!-- Carcasa del semáforo -->
            <div class="bg-[#0a0a0a] p-2.5 rounded-2xl flex flex-col gap-2 border border-[#222] shadow-[0_10px_25px_rgba(0,0,0,0.8)] relative">
              <!-- Visor superior -->
              <div class="absolute -top-1.5 left-4 right-4 h-2 bg-[#111] rounded-t-xl"></div>
              
              <!-- Rojo -->
              <div class="w-12 h-12 rounded-full bg-red-950/40 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] flex items-center justify-center border border-red-900/20 relative">
              </div>
              
              <!-- Amarillo -->
              <div class="w-12 h-12 rounded-full bg-amber-950/40 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] flex items-center justify-center border border-amber-900/20 relative">
              </div>
              
              <!-- Verde (dinámico según señales seleccionadas) -->
              
              <!-- Círculo Completo -->
              <div v-if="phase.signals.some(s => s.type === 'Full')" class="w-12 h-12 rounded-full bg-green-500 shadow-[0_0_25px_rgba(34,197,94,0.8)] flex items-center justify-center relative overflow-hidden border-2 border-green-400">
                <div class="absolute inset-0 bg-[radial-gradient(circle,rgba(255,255,255,0.5)_1px,transparent_1px)]" style="background-size: 3px 3px; opacity: 0.4;"></div>
              </div>

              <!-- Flecha Recto -->
              <div v-if="phase.signals.some(s => s.type === 'Straight')" class="w-12 h-12 rounded-full bg-green-950/40 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] flex items-center justify-center border border-green-900/20 relative">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-7 w-7 text-green-500 drop-shadow-[0_0_8px_rgba(34,197,94,1)] z-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" />
                </svg>
              </div>

              <!-- Verde Flecha Izquierda -->
              <div v-if="phase.signals.some(s => s.type === 'Left')" class="w-12 h-12 rounded-full bg-green-950/40 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] flex items-center justify-center border border-green-900/20 relative">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-green-500 drop-shadow-[0_0_8px_rgba(34,197,94,1)] z-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </div>
              
              <!-- Verde Flecha Derecha -->
              <div v-if="phase.signals.some(s => s.type === 'Right')" class="w-10 h-10 rounded-full bg-green-950/40 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] flex items-center justify-center border border-green-900/20 relative">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-green-500 drop-shadow-[0_0_8px_rgba(34,197,94,1)] z-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </div>

              <!-- Peatonal -->
              <div v-if="phase.signals.some(s => s.type === 'Crosswalk')" class="w-10 h-10 rounded-full bg-green-950/40 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] flex items-center justify-center border border-green-900/20 relative">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-green-400 drop-shadow-[0_0_8px_rgba(74,222,128,1)] z-10" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9L7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7"/>
                </svg>
              </div>

              <!-- Si no hay nada seleccionado, mostrar un placeholder apagado -->
              <div v-if="phase.signals.length === 0 || !phase.signals.some(s => ['Full','Left','Right','Straight','Crosswalk'].includes(s.type))" class="w-10 h-10 rounded-full bg-green-950/20 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] flex items-center justify-center border border-green-900/10">
              </div>
            </div>
            
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
