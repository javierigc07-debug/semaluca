<script setup>
import { computed } from 'vue'
import { useTrafficStore } from '../stores/trafficStore'
import { resolveMainAxis } from '../utils/conflicts'

const store = useTrafficStore()

const mainAxis = computed(() => resolveMainAxis(store.intersectionType, store.globalSettings.nightMainAxis))
const axisOptions = computed(() => store.intersectionType === '3-way'
  ? [{ id: 'EW', label: 'Este – Oeste', desc: 'La avenida que atraviesa' }, { id: 'NS', label: 'Norte', desc: 'La calle del centro' }]
  : [{ id: 'NS', label: 'Norte – Sur', desc: 'Luces de los brazos N y S' }, { id: 'EW', label: 'Este – Oeste', desc: 'Luces de los brazos E y O' }])
</script>

<template>
  <div class="glass-panel p-5 flex flex-col gap-4">
    <div>
      <h2 class="text-xl font-bold text-white mb-1">Configuración Global</h2>
      <p class="text-sm text-slate-400">Ajustes generales del controlador que afectan a todas las fases.</p>
    </div>

    <div class="space-y-4 mt-2">
      
      <!-- Tiempos Globales -->
      <div class="bg-dark-900/60 border border-white/5 rounded-2xl p-5">
        <h3 class="text-base font-bold text-white mb-1">Tiempos Globales de Intersección</h3>
        <p class="text-xs text-slate-400 mb-3">Estos tiempos se aplican a todas las fases por consistencia y seguridad.</p>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <!-- Tiempo de Amarillo -->
          <div class="bg-dark-800 rounded-xl p-4 border border-accent-yellow/20 flex items-center justify-between">
            <span class="text-accent-yellow font-bold flex items-center gap-2">
              <span class="w-3 h-3 rounded-full bg-accent-yellow shadow-[0_0_10px_rgba(245,158,11,0.6)]"></span> Amarillo
            </span>
            <div class="flex items-center gap-2">
              <input type="number" v-model.number="store.globalSettings.globalYellowTime" class="w-16 bg-dark-900 border border-white/5 rounded-lg px-2 py-1 text-white text-lg font-bold focus:outline-none text-center" min="1"/>
              <span class="text-slate-400 text-sm">seg</span>
            </div>
          </div>
          
          <!-- Tiempo de Rojo / Despeje -->
          <div class="bg-dark-800 rounded-xl p-4 border border-accent-red/20 flex items-center justify-between">
            <span class="text-accent-red font-bold flex items-center gap-2">
              <span class="w-3 h-3 rounded-full bg-accent-red shadow-[0_0_10px_rgba(239,68,68,0.6)]"></span> Rojo (Despeje)
            </span>
            <div class="flex items-center gap-2">
              <input type="number" v-model.number="store.globalSettings.globalRedTime" class="w-16 bg-dark-900 border border-white/5 rounded-lg px-2 py-1 text-white text-lg font-bold focus:outline-none text-center" min="0"/>
              <span class="text-slate-400 text-sm">seg</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Modo Nocturno -->
      <div class="bg-dark-900/60 border border-white/5 rounded-2xl p-5 flex flex-col gap-3 transition-all"
           :class="{'ring-1 ring-accent-yellow/50': store.globalSettings.nightModeEnabled}">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold text-white">Modo Nocturno (Basado en hora del juego)</h3>
            <p class="text-xs text-slate-400 mt-1">Activa un comportamiento distinto en el cruce durante la noche.</p>
          </div>
          <button 
            @click="store.globalSettings.nightModeEnabled = !store.globalSettings.nightModeEnabled"
            class="w-12 h-6 rounded-full relative transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-accent-yellow focus:ring-offset-2 focus:ring-offset-dark-900"
            :class="store.globalSettings.nightModeEnabled ? 'bg-accent-yellow' : 'bg-dark-800'"
          >
            <div class="w-4 h-4 rounded-full absolute top-1 transition-transform duration-300"
                 :class="store.globalSettings.nightModeEnabled ? 'bg-white translate-x-7' : 'bg-slate-400 translate-x-1'">
            </div>
          </button>
        </div>

        <transition name="slide-up">
          <div v-if="store.globalSettings.nightModeEnabled" class="pt-4 border-t border-white/10 space-y-4">
            
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-slate-300 mb-1">Hora Inicio (0-23)</label>
                <input 
                  type="number" 
                  v-model.number="store.globalSettings.nightModeStart" 
                  min="0" max="23"
                  class="w-full bg-dark-800 border border-white/10 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-accent-yellow focus:ring-1 focus:ring-accent-yellow transition-all"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-slate-300 mb-1">Hora Fin (0-23)</label>
                <input 
                  type="number" 
                  v-model.number="store.globalSettings.nightModeEnd" 
                  min="0" max="23"
                  class="w-full bg-dark-800 border border-white/10 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-accent-yellow focus:ring-1 focus:ring-accent-yellow transition-all"
                />
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-slate-300 mb-2">Comportamiento del Cruce</label>
              <div class="grid grid-cols-2 gap-3">
                <button 
                  @click="store.globalSettings.nightModeAction = 'blink'"
                  class="px-4 py-3 rounded-xl border text-left transition-all"
                  :class="store.globalSettings.nightModeAction === 'blink' ? 'border-accent-yellow bg-accent-yellow/10 text-accent-yellow' : 'border-white/10 text-slate-400 hover:bg-white/5'"
                >
                  <div class="font-bold">Intermitente</div>
                  <div class="text-xs mt-1 opacity-80">Principal Amarillo, Secundarias Rojo</div>
                </button>
                <button 
                  @click="store.globalSettings.nightModeAction = 'reduced'"
                  class="px-4 py-3 rounded-xl border text-left transition-all"
                  :class="store.globalSettings.nightModeAction === 'reduced' ? 'border-accent-yellow bg-accent-yellow/10 text-accent-yellow' : 'border-white/10 text-slate-400 hover:bg-white/5'"
                >
                  <div class="font-bold">Ciclos Rápidos</div>
                  <div class="text-xs mt-1 opacity-80">Los tiempos de verde se reducen</div>
                </button>
              </div>
            </div>

            <transition name="fade">
              <div v-if="store.globalSettings.nightModeAction === 'blink'" class="pt-2">
                <label class="block text-sm font-medium text-slate-300 mb-2">Avenida Principal (ámbar intermitente)</label>
                <div class="grid grid-cols-2 gap-3">
                  <button
                    v-for="opt in axisOptions"
                    :key="opt.id"
                    @click="store.globalSettings.nightMainAxis = opt.id"
                    class="px-4 py-3 rounded-xl border text-left transition-all"
                    :class="mainAxis === opt.id ? 'border-accent-yellow bg-accent-yellow/10 text-accent-yellow' : 'border-white/10 text-slate-400 hover:bg-white/5'"
                  >
                    <div class="font-bold">{{ opt.label }}</div>
                    <div class="text-xs mt-1 opacity-80">{{ opt.desc }}</div>
                  </button>
                </div>
                <p class="text-xs text-slate-500 mt-2">El resto de luces queda en rojo intermitente. Puedes ajustar en qué brazo está cada luz en el paso de Fases.</p>
              </div>
            </transition>

            <transition name="fade">
              <div v-if="store.globalSettings.nightModeAction === 'reduced'" class="pt-2">
                <label class="block text-sm font-medium text-slate-300 mb-1">Tiempo de Verde Nocturno (seg)</label>
                <input 
                  type="number" 
                  v-model.number="store.globalSettings.nightModeGreenTime" 
                  min="1"
                  class="w-full bg-dark-800 border border-white/10 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-accent-yellow focus:ring-1 focus:ring-accent-yellow transition-all"
                />
                <p class="text-xs text-slate-500 mt-2">Las fases con un verde más corto no se alargan. Los tiempos de amarillo y rojo se mantienen igual por seguridad.</p>
              </div>
            </transition>

          </div>
        </transition>

      </div>
    </div>
  </div>
</template>
