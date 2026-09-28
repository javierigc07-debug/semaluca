<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useTrafficStore } from '../stores/trafficStore'

const store = useTrafficStore()

const isConnected = ref(false)
const intersections = ref([])
let ws = null

const connectWebSocket = () => {
  ws = new WebSocket('ws://localhost:8080')
  
  ws.onopen = () => {
    isConnected.value = true
  }
  
  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data)
      if (data.type === 'state_update') {
        intersections.value = data.intersections
      }
    } catch (e) {
      console.error(e)
    }
  }
  
  ws.onclose = () => {
    isConnected.value = false
    setTimeout(connectWebSocket, 3000) // Reconnect
  }
}

onMounted(() => {
  connectWebSocket()
})

onUnmounted(() => {
  if (ws) ws.close()
})

const forcePhase = (id, phase) => {
  if (ws && isConnected.value) {
    ws.send(JSON.stringify({ command: 'force_phase', id, phase }))
  }
}

const triggerEmergency = (id) => {
  if (ws && isConnected.value) {
    ws.send(JSON.stringify({ command: 'emergency', id }))
  }
}

const resumeNormal = (id) => {
  if (ws && isConnected.value) {
    ws.send(JSON.stringify({ command: 'resume', id }))
  }
}

const toggleManual = (id, isManual) => {
  if (ws && isConnected.value) {
    ws.send(JSON.stringify({ command: 'toggle_manual', id, isManual }))
  }
}
</script>

<template>
  <div class="flex flex-col w-full max-w-7xl mx-auto">
    <!-- Encabezado -->
    <div class="flex justify-between items-center mb-8 py-2 border-b border-white/5">
      <div>
        <h2 class="text-3xl font-black text-white tracking-tight">Live Dashboard</h2>
        <p class="text-slate-400">Prueba Piloto: Monitoreo en tiempo real de intersecciones simuladas.</p>
      </div>
      <div class="flex items-center gap-4">
        <button @click="store.currentStep = 0" class="btn-outline text-sm py-2 flex items-center gap-2" title="Volver a la pantalla principal">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
          Volver a Inicio
        </button>
        <div class="flex items-center gap-3 bg-white/5 border border-white/10 px-4 py-2 rounded-xl">
          <span class="relative flex h-3 w-3">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" :class="isConnected ? 'bg-green-400' : 'bg-red-400'"></span>
            <span class="relative inline-flex rounded-full h-3 w-3" :class="isConnected ? 'bg-green-500' : 'bg-red-500'"></span>
          </span>
          <span class="text-sm font-bold text-slate-300">{{ isConnected ? 'Servidor Conectado' : 'Conectando...' }}</span>
        </div>
      </div>
    </div>

    <!-- Grid de Intersecciones -->
    <div class="pb-4">
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        <div v-for="inter in intersections" :key="inter.id" class="bg-gradient-to-b from-white/5 to-transparent border border-white/10 rounded-[2rem] p-5 flex flex-col relative group hover:border-white/20 transition-all shadow-xl shadow-black/20">
          
          <!-- El overlay que tapaba todo se ha eliminado a favor de un badge discreto -->

          <!-- Luz de fondo por fase -->
          <div class="absolute top-0 right-0 w-32 h-32 blur-[60px] opacity-20 pointer-events-none transition-colors duration-500"
               :class="inter.isEmergency ? 'bg-red-500' : 'bg-accent-yellow'">
          </div>

          <div class="flex justify-between items-start mb-4 relative z-10">
            <div>
              <span class="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1 block">Intersección ID #{{ inter.id }}</span>
              <h3 class="text-xl font-black text-white leading-tight">{{ inter.name }}</h3>
            </div>
            
            <!-- OFFLINE BADGE -->
            <div v-if="inter.connected === false" class="flex items-center gap-2 bg-red-500/10 border border-red-500/20 px-3 py-1.5 rounded-lg" title="Esperando señal de telemetría desde la computadora de Minecraft...">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-red-500 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <span class="text-xs font-bold text-red-400 uppercase tracking-wider">Sin Conexión</span>
            </div>
          </div>

          <!-- Imagen Real de la intersección -->
          <div v-if="inter.image" class="w-full h-24 mb-4 rounded-xl overflow-hidden border border-white/10 relative z-10 shadow-lg">
            <img :src="inter.image" alt="Captura intersección" class="w-full h-full object-cover hover:scale-105 transition-transform duration-500" />
          </div>

          <!-- Estado Actual (Diagrama SVG) -->
          <div class="bg-[#0a0f18]/80 rounded-2xl p-3 mb-5 border border-white/5 shadow-inner relative z-10 flex flex-col items-center">
            <span class="text-xs font-medium text-slate-400 mb-2 block w-full text-left">Visualización en Vivo</span>
            
            <div class="relative w-36 h-36 sm:w-44 sm:h-44">
              <!-- SVG Intersection Diagram -->
              <svg viewBox="0 0 100 100" class="w-full h-full drop-shadow-xl" preserveAspectRatio="xMidYMid meet">
                <defs>
                  <!-- Pattern for Crosswalks (Zebra stripes vertical) -->
                  <pattern id="zebra" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(90)">
                    <rect width="2" height="4" fill="#ffffff" opacity="0.6"/>
                    <rect x="2" width="2" height="4" fill="transparent"/>
                  </pattern>
                  <!-- Pattern for Crosswalks (Zebra stripes horizontal) -->
                  <pattern id="zebraH" width="4" height="4" patternUnits="userSpaceOnUse">
                    <rect width="2" height="4" fill="#ffffff" opacity="0.6"/>
                    <rect x="2" width="2" height="4" fill="transparent"/>
                  </pattern>
                </defs>
                
                <!-- Asphalt Base -->
                <g v-if="inter.type === 'T'">
                  <!-- T-Junction: Main Road (Vertical), Side Road (Left/West) -->
                  <rect x="30" y="0" width="40" height="100" fill="#2d333b" rx="2" />
                  <rect x="0" y="30" width="30" height="40" fill="#2d333b" rx="2" />
                  
                  <!-- Lane Dividers (White Dashed) -->
                  <line x1="50" y1="0" x2="50" y2="30" stroke="#ffffff" stroke-width="1" stroke-dasharray="3 3" opacity="0.4" />
                  <line x1="50" y1="70" x2="50" y2="100" stroke="#ffffff" stroke-width="1" stroke-dasharray="3 3" opacity="0.4" />
                  <line x1="0" y1="50" x2="30" y2="50" stroke="#ffffff" stroke-width="1" stroke-dasharray="3 3" opacity="0.4" />
                  
                  <!-- Crosswalks -->
                  <rect x="35" y="25" width="30" height="4" fill="url(#zebra)" :class="(inter.phase === 3 && !inter.isEmergency) ? 'animate-pulse opacity-100' : 'opacity-30'" />
                  <rect x="35" y="71" width="30" height="4" fill="url(#zebra)" :class="(inter.phase === 3 && !inter.isEmergency) ? 'animate-pulse opacity-100' : 'opacity-30'" />
                  <rect x="25" y="35" width="4" height="30" fill="url(#zebraH)" :class="(inter.phase === 3 && !inter.isEmergency) ? 'animate-pulse opacity-100' : 'opacity-30'" />
                  
                  <!-- Traffic Lights -->
                  <!-- Enfoque Norte (hacia abajo): Verde solo en Fase 2 -->
                  <circle cx="45" cy="20" r="3" 
                    :fill="inter.isEmergency ? '#ef4444' : (inter.phase === 2 ? '#22c55e' : '#ef4444')" 
                    :class="inter.isEmergency ? 'animate-pulse shadow-[0_0_10px_red]' : (inter.phase === 2 ? 'shadow-[0_0_10px_green]' : '')" />
                  
                  <!-- Enfoque Sur (hacia arriba, cruza a la izq): Verde en Fase 1 y Fase 2 -->
                  <circle cx="55" cy="80" r="3" 
                    :fill="inter.isEmergency ? '#ef4444' : ((inter.phase === 1 || inter.phase === 2) ? '#22c55e' : '#ef4444')" 
                    :class="inter.isEmergency ? 'animate-pulse shadow-[0_0_10px_red]' : ((inter.phase === 1 || inter.phase === 2) ? 'shadow-[0_0_10px_green]' : '')" />
                  
                  <!-- Enfoque Oeste (izquierda): Verde en Fase 3 -->
                  <circle cx="20" cy="55" r="3" 
                    :fill="inter.isEmergency ? '#ef4444' : (inter.phase === 3 ? '#22c55e' : '#ef4444')" 
                    :class="inter.isEmergency ? 'animate-pulse shadow-[0_0_10px_red]' : (inter.phase === 3 ? 'shadow-[0_0_10px_green]' : '')" />
                </g>

                <g v-else>
                  <!-- 4-way Cross -->
                  <rect x="30" y="0" width="40" height="100" fill="#2d333b" rx="2" />
                  <rect x="0" y="30" width="100" height="40" fill="#2d333b" rx="2" />
                  <rect x="30" y="30" width="40" height="40" fill="#2d333b" />
                  
                  <!-- Lane Dividers (White Dashed) -->
                  <line x1="50" y1="0" x2="50" y2="30" stroke="#ffffff" stroke-width="1" stroke-dasharray="3 3" opacity="0.4" />
                  <line x1="50" y1="70" x2="50" y2="100" stroke="#ffffff" stroke-width="1" stroke-dasharray="3 3" opacity="0.4" />
                  <line x1="0" y1="50" x2="30" y2="50" stroke="#ffffff" stroke-width="1" stroke-dasharray="3 3" opacity="0.4" />
                  <line x1="70" y1="50" x2="100" y2="50" stroke="#ffffff" stroke-width="1" stroke-dasharray="3 3" opacity="0.4" />
                  
                  <!-- Crosswalks -->
                  <rect x="35" y="25" width="30" height="4" fill="url(#zebra)" :class="(inter.phase === 5 && !inter.isEmergency) ? 'animate-pulse opacity-100' : 'opacity-30'" />
                  <rect x="35" y="71" width="30" height="4" fill="url(#zebra)" :class="(inter.phase === 5 && !inter.isEmergency) ? 'animate-pulse opacity-100' : 'opacity-30'" />
                  <rect x="25" y="35" width="4" height="30" fill="url(#zebraH)" :class="(inter.phase === 5 && !inter.isEmergency) ? 'animate-pulse opacity-100' : 'opacity-30'" />
                  <rect x="71" y="35" width="4" height="30" fill="url(#zebraH)" :class="(inter.phase === 5 && !inter.isEmergency) ? 'animate-pulse opacity-100' : 'opacity-30'" />
                  
                  <!-- Traffic Lights -->
                  <!-- Fase 1: Norte (cx 45, cy 20) -->
                  <circle cx="45" cy="20" r="3" 
                    :fill="inter.isEmergency ? '#ef4444' : (inter.phase === 1 ? '#22c55e' : '#ef4444')" 
                    :class="inter.isEmergency ? 'animate-pulse shadow-[0_0_10px_red]' : (inter.phase === 1 ? 'shadow-[0_0_10px_green]' : '')" />
                  
                  <!-- Fase 3: Sur (cx 55, cy 80) -->
                  <circle cx="55" cy="80" r="3" 
                    :fill="inter.isEmergency ? '#ef4444' : (inter.phase === 3 ? '#22c55e' : '#ef4444')" 
                    :class="inter.isEmergency ? 'animate-pulse shadow-[0_0_10px_red]' : (inter.phase === 3 ? 'shadow-[0_0_10px_green]' : '')" />
                  
                  <!-- Fase 4: Oeste (cx 20, cy 55) -->
                  <circle cx="20" cy="55" r="3" 
                    :fill="inter.isEmergency ? '#ef4444' : (inter.phase === 4 ? '#22c55e' : '#ef4444')" 
                    :class="inter.isEmergency ? 'animate-pulse shadow-[0_0_10px_red]' : (inter.phase === 4 ? 'shadow-[0_0_10px_green]' : '')" />
                  
                  <!-- Fase 2: Este (cx 80, cy 45) -->
                  <circle cx="80" cy="45" r="3" 
                    :fill="inter.isEmergency ? '#ef4444' : (inter.phase === 2 ? '#22c55e' : '#ef4444')" 
                    :class="inter.isEmergency ? 'animate-pulse shadow-[0_0_10px_red]' : (inter.phase === 2 ? 'shadow-[0_0_10px_green]' : '')" />
                </g>
              </svg>
              
              <!-- Fase Flotante en el Centro -->
              <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/70 px-3 py-1 rounded-full backdrop-blur-md border border-white/10 shadow-lg">
                <span class="text-sm font-black tracking-widest" :class="inter.isEmergency ? 'text-red-500 animate-pulse' : 'text-white'">
                  {{ inter.isEmergency ? 'ERROR' : 'FASE ' + inter.phase }}
                </span>
              </div>
            </div>
          </div>

          <!-- Controles -->
          <div class="mt-auto flex flex-col gap-3 relative z-10">
            <div class="flex justify-between items-center bg-white/5 border border-white/10 px-3.5 py-2.5 rounded-2xl">
              <span class="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
                Control Manual
              </span>
              <label class="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" :checked="inter.isManual" @change="toggleManual(inter.id, $event.target.checked)" :disabled="inter.connected === false" class="sr-only peer">
                <div class="w-9 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
              </label>
            </div>
            
            <div class="grid grid-cols-2 gap-2" v-if="!inter.isEmergency">
              <button v-for="p in inter.maxPhases" :key="p" @click="forcePhase(inter.id, p)"
                      :disabled="inter.connected === false || !inter.isManual"
                      :class="inter.phase === p ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 hover:bg-emerald-500/30' : 'bg-white/5 hover:bg-white/10 text-white border-white/10'"
                      class="disabled:opacity-50 disabled:cursor-not-allowed border font-semibold py-2.5 rounded-xl transition-colors shadow-sm"
                      :title="!inter.isManual ? 'Activa el control manual para cambiar la fase' : ''">
                Fase {{ p }}
              </button>
            </div>
            
            <button v-if="!inter.isEmergency" @click="triggerEmergency(inter.id)"
                    :disabled="inter.connected === false"
                    class="w-full mt-2 bg-red-500/10 hover:bg-red-500/20 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-red-500/10 border border-red-500/30 text-red-400 font-bold py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm group-hover:shadow-red-500/10">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd" /></svg>
              Emergencia Total
            </button>

            <button v-if="inter.isEmergency" @click="resumeNormal(inter.id)"
                    :disabled="inter.connected === false"
                    class="w-full mt-2 bg-green-500/10 hover:bg-green-500/20 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-green-500/10 border border-green-500/30 text-green-400 font-bold py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm animate-bounce">
              Reanudar Ciclo
            </button>
          </div>
        </div>

      </div>
    </div>
  </div>
</template>
