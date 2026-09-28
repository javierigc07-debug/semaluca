<script setup>
import { ref } from 'vue'
import { useTrafficStore } from '../stores/trafficStore'

const store = useTrafficStore()
const showAdvanced = ref(false)

const templates = [
  { id: '4-way', name: 'Cruce 4 Vías', desc: 'Intersección estándar en X o cruz', icon: 'M4 12h16M12 4v16' },
  { id: '3-way', name: 'Cruce en T', desc: 'Intersección de 3 vías', icon: 'M4 12h16M12 12v8' },
  { id: 'custom', name: 'Personalizado', desc: 'Define grupos y fases desde cero', icon: 'M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4' }
]

const controllers = [
  { id: 'CTe 05', name: 'CTe 05', type: 'Avanzado', desc: 'Controlador avanzado de 2-8 fases.', image: '/Modelo 1 (1).png' },
  { id: 'DgA3', name: 'DgA3', type: 'Básico', desc: 'Controlador versátil de 2-6 fases.', image: '/Modelo 2.png' },
  { id: 'Int-sp', name: 'Int-sp', type: 'Escolar', desc: 'Enfocado en zonas escolares.', image: '/Modelo 3.png' }
]
</script>

<template>
  <div class="glass-panel p-5 flex flex-col gap-4">
    <div>
      <h2 class="text-xl font-bold text-white mb-1">Plantilla de Intersección</h2>
      <p class="text-sm text-slate-400">Selecciona el tipo de cruce físico para precargar la lógica de luces.</p>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <button 
        v-for="tpl in templates" 
        :key="tpl.id"
        @click="store.setIntersectionType(tpl.id)"
        class="p-4 rounded-2xl border-2 text-left transition-all relative overflow-hidden group"
        :class="store.intersectionType === tpl.id ? 'border-accent-yellow bg-accent-yellow/10' : 'border-white/10 hover:border-white/30 bg-dark-800/50 hover:bg-dark-800'"
      >
        <div class="relative z-10">
          <div class="w-10 h-10 rounded-xl bg-dark-900 border border-white/10 flex items-center justify-center mb-2 text-white">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" :d="tpl.icon" />
            </svg>
          </div>
          <h3 class="text-lg font-bold text-white mb-1">{{ tpl.name }}</h3>
          <p class="text-xs text-slate-400 leading-tight">{{ tpl.desc }}</p>
        </div>
        
        <!-- Selection ring -->
        <div v-if="store.intersectionType === tpl.id" class="absolute top-4 right-4 w-6 h-6 bg-accent-yellow rounded-full border-4 border-dark-900 flex items-center justify-center">
          <div class="w-2 h-2 bg-white rounded-full"></div>
        </div>
      </button>
    </div>

    <div class="mt-4 p-5 bg-dark-900/50 rounded-2xl border border-white/5">
      <h3 class="text-base font-semibold text-white mb-3">Información de Nodos y Controlador</h3>
      
      <div class="grid grid-cols-1 md:grid-cols-1 gap-4">
        <div>
          <label class="block text-sm text-slate-400 mb-1">Cantidad Total de Semáforos:</label>
          <input 
            type="number" 
            v-model.number="store.lightsCount" 
            class="bg-dark-800 border border-white/10 rounded-lg px-4 py-2 text-white font-bold w-full md:w-32 focus:outline-none focus:border-accent-yellow"
            min="1"
            max="20"
          />
        </div>
      </div>

      <p class="text-xs text-slate-500 mt-4 leading-tight">
        * Si cambias la plantilla, los semáforos se distribuirán automáticamente según la ubicación física correspondiente. Modifica esto solo si hay semáforos redundantes o peatonales adicionales.
      </p>

      <!-- Advanced Options -->
      <div class="mt-4 border-t border-white/10 pt-4">
        <button 
          @click="showAdvanced = !showAdvanced" 
          class="flex items-center gap-2 text-slate-300 hover:text-white transition-colors text-sm font-semibold mb-2 w-full justify-between"
        >
          <span class="flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Opciones Avanzadas del Controlador
          </span>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 transition-transform duration-300" :class="showAdvanced ? 'rotate-180' : ''" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        <transition name="slide-up">
          <div v-if="showAdvanced" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
            <div 
              v-for="ctrl in controllers" 
              :key="ctrl.id"
              @click="store.hardwareModel = ctrl.id"
              class="group relative border rounded-2xl overflow-hidden transition-all duration-300 cursor-pointer flex flex-col items-center text-center p-4"
              :class="store.hardwareModel === ctrl.id ? 'border-accent-yellow/50 bg-accent-yellow/5 shadow-[0_0_20px_rgba(59,130,246,0.15)]' : 'border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/20'"
            >
              <div v-if="store.hardwareModel === ctrl.id" class="absolute top-3 left-3 z-30 w-4 h-4 bg-accent-yellow rounded-full border-2 border-[#0a0f18] flex items-center justify-center">
                <div class="w-1.5 h-1.5 bg-white rounded-full"></div>
              </div>
              <div class="h-28 w-full bg-transparent relative flex items-center justify-center overflow-hidden mb-2">
                <img :src="ctrl.image" :alt="ctrl.name" class="w-full h-full object-contain relative z-20 group-hover:scale-110 transition-transform duration-500 drop-shadow-2xl" style="filter: drop-shadow(0 10px 15px rgba(0,0,0,0.5));" />
              </div>
              <div class="relative z-20 w-full flex flex-col items-center">
                <div class="flex items-center gap-2 mb-1.5">
                  <h3 class="text-sm font-bold text-white group-hover:text-accent-yellow transition-colors">{{ ctrl.name }}</h3>
                  <span class="px-1.5 py-0.5 bg-white/10 text-slate-300 text-[9px] font-bold tracking-wider uppercase rounded-md border border-white/5">{{ ctrl.type }}</span>
                </div>
                <p class="text-[11px] text-slate-400 leading-tight">
                  {{ ctrl.desc }}
                </p>
              </div>
            </div>
          </div>
        </transition>
      </div>
    </div>

  </div>
</template>
