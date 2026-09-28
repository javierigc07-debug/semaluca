<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useTrafficStore } from '../stores/trafficStore'

defineProps({
  // Dentro del panel de administración no hace falta la cabecera propia
  embedded: { type: Boolean, default: false }
})

const store = useTrafficStore()

const isConnected = ref(false)
const intersections = ref([])
let ws = null
let reconnectTimer = null
let closedByUs = false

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
    if (!closedByUs) reconnectTimer = setTimeout(connectWebSocket, 3000) // Reconnect
  }
}

onMounted(() => {
  connectWebSocket()
})

onUnmounted(() => {
  closedByUs = true
  clearTimeout(reconnectTimer)
  if (ws) ws.close()
})

const send = (payload) => {
  if (ws && isConnected.value) ws.send(JSON.stringify(payload))
}

const forcePhase = (id, phase) => send({ command: 'force_phase', id, phase })
const triggerEmergency = (id) => send({ command: 'emergency', id })
const resumeNormal = (id) => send({ command: 'resume', id })
const toggleManual = (id, isManual) => send({ command: 'toggle_manual', id, isManual })

const RED = '#f2482f'
const GREEN = '#25d49b'
// Fase en la que cada luz del esquema está en verde
const lightColor = (inter, greenPhases) => {
  if (inter.isEmergency) return RED
  return greenPhases.includes(inter.phase) ? GREEN : RED
}
</script>

<template>
  <div class="flex w-full flex-col">
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4" :class="embedded ? '' : 'border-b border-asphalt-700 pb-5'">
      <div v-if="!embedded">
        <button @click="store.currentStep = 0" class="btn-ghost -ml-3 mb-3">
          <svg viewBox="0 0 16 16" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3L5 8l5 5" /></svg>
          Inicio
        </button>
        <h1 class="text-3xl font-extrabold tracking-tight sm:text-4xl">Monitor en vivo</h1>
        <p class="mt-2 text-paint-dim">Cruces conectados al servidor de Semaluca. Puedes forzar fases o activar la emergencia.</p>
      </div>
      <p class="flex items-center gap-2 rounded-md border border-asphalt-600 px-3 py-2 text-sm font-semibold" role="status">
        <span class="h-2.5 w-2.5 rounded-full" :class="isConnected ? 'bg-lamp-green' : 'animate-pulse bg-lamp-amber'" aria-hidden="true"></span>
        {{ isConnected ? 'Conectado al servidor' : 'Buscando el servidor…' }}
      </p>
    </div>

    <div v-if="!intersections.length" class="rounded-lg border-2 border-dashed border-asphalt-600 px-6 py-14 text-center">
      <p class="font-semibold">{{ isConnected ? 'Todavía no hay cruces conectados' : 'El servidor no responde' }}</p>
      <p class="mx-auto mt-2 max-w-md text-sm text-paint-dim">
        <template v-if="isConnected">Cuando una computadora de OpenComputers envíe su estado, aparecerá aquí.</template>
        <template v-else>Arráncalo con <code class="num rounded bg-asphalt-800 px-1.5 py-0.5 text-paint">server/run.bat</code>. Esta página se reconecta sola.</template>
      </p>
    </div>

    <div class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <article v-for="inter in intersections" :key="inter.id" class="panel flex flex-col p-5" :class="inter.isEmergency ? 'border-lamp-red/60' : ''">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="text-sm text-paint-faint">Cruce <span class="num">#{{ inter.id }}</span></p>
            <h2 class="text-xl font-bold leading-tight">{{ inter.name }}</h2>
          </div>
          <span v-if="inter.connected === false" class="shrink-0 rounded-md border border-lamp-red/40 bg-lamp-red/10 px-2 py-1 text-xs font-bold text-paint" title="Esperando datos de la computadora en Minecraft">Sin conexión</span>
        </div>

        <img v-if="inter.image" :src="inter.image" alt="" class="mt-4 h-24 w-full rounded-md border border-asphalt-700 object-cover" />

        <div class="relative mx-auto mt-4 w-full max-w-[13rem]">
          <svg viewBox="0 0 100 100" class="block w-full" role="img" :aria-label="inter.isEmergency ? 'Emergencia: todo en rojo' : `Fase ${inter.phase} en verde`">
            <rect width="100" height="100" rx="6" fill="#3a3e42" />
            <g v-if="inter.type === 'T'">
              <!-- Avenida vertical y calle por el oeste -->
              <rect x="30" y="0" width="40" height="100" fill="#26292c" />
              <rect x="0" y="30" width="30" height="40" fill="#26292c" />
              <g stroke="#eeeee8" stroke-opacity="0.45" stroke-dasharray="3 3">
                <path d="M50 0V26M50 74V100M0 50H26" />
              </g>
              <g :opacity="inter.phase === 3 && !inter.isEmergency ? 1 : 0.35" fill="#eeeee8">
                <rect v-for="i in 5" :key="`n${i}`" :x="33 + i * 6" y="24" width="3" height="4" />
                <rect v-for="i in 5" :key="`s${i}`" :x="33 + i * 6" y="72" width="3" height="4" />
                <rect v-for="i in 5" :key="`w${i}`" x="24" :y="33 + i * 6" width="4" height="3" />
              </g>
              <circle cx="45" cy="20" r="3.4" :fill="lightColor(inter, [2])" />
              <circle cx="55" cy="80" r="3.4" :fill="lightColor(inter, [1, 2])" />
              <circle cx="20" cy="55" r="3.4" :fill="lightColor(inter, [3])" />
            </g>
            <g v-else>
              <rect x="30" y="0" width="40" height="100" fill="#26292c" />
              <rect x="0" y="30" width="100" height="40" fill="#26292c" />
              <g stroke="#eeeee8" stroke-opacity="0.45" stroke-dasharray="3 3">
                <path d="M50 0V26M50 74V100M0 50H26M74 50H100" />
              </g>
              <g :opacity="inter.phase === 5 && !inter.isEmergency ? 1 : 0.35" fill="#eeeee8">
                <rect v-for="i in 5" :key="`n${i}`" :x="33 + i * 6" y="24" width="3" height="4" />
                <rect v-for="i in 5" :key="`s${i}`" :x="33 + i * 6" y="72" width="3" height="4" />
                <rect v-for="i in 5" :key="`w${i}`" x="24" :y="33 + i * 6" width="4" height="3" />
                <rect v-for="i in 5" :key="`e${i}`" x="72" :y="33 + i * 6" width="4" height="3" />
              </g>
              <circle cx="45" cy="20" r="3.4" :fill="lightColor(inter, [1])" />
              <circle cx="80" cy="45" r="3.4" :fill="lightColor(inter, [2])" />
              <circle cx="55" cy="80" r="3.4" :fill="lightColor(inter, [3])" />
              <circle cx="20" cy="55" r="3.4" :fill="lightColor(inter, [4])" />
            </g>
          </svg>
          <span class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded bg-asphalt-950/85 px-2 py-0.5 text-sm font-bold"
                :class="inter.isEmergency ? 'text-lamp-red' : 'text-paint'">
            {{ inter.isEmergency ? 'Emergencia' : `Fase ${inter.phase}` }}
          </span>
        </div>

        <div class="mt-5 flex flex-col gap-3">
          <label class="flex items-center justify-between gap-3 rounded-md border border-asphalt-600 px-3 py-2.5" :class="inter.connected === false ? 'opacity-50' : ''">
            <span class="text-sm font-semibold">Control manual</span>
            <input type="checkbox" :checked="inter.isManual" @change="toggleManual(inter.id, $event.target.checked)" :disabled="inter.connected === false" class="peer sr-only" />
            <span class="relative h-6 w-10 rounded-full border-2 border-asphalt-600 bg-asphalt-950 transition-colors peer-checked:border-pole peer-checked:bg-pole peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-pole" aria-hidden="true">
              <span class="absolute left-0.5 top-0.5 h-4 w-4 rounded-full transition-transform" :class="inter.isManual ? 'translate-x-4 bg-asphalt-950' : 'bg-paint-faint'"></span>
            </span>
          </label>

          <div v-if="!inter.isEmergency" class="grid grid-cols-2 gap-2">
            <button
              v-for="p in inter.maxPhases"
              :key="p"
              @click="forcePhase(inter.id, p)"
              :disabled="inter.connected === false || !inter.isManual"
              :aria-pressed="inter.phase === p"
              :title="!inter.isManual ? 'Activa el control manual para cambiar de fase' : ''"
              class="btn border"
              :class="inter.phase === p ? 'border-lamp-green/60 bg-lamp-green/10 text-paint' : 'border-asphalt-600 text-paint-dim hover:border-paint-faint hover:text-paint'"
            >Fase {{ p }}</button>
          </div>

          <button v-if="!inter.isEmergency" @click="triggerEmergency(inter.id)" :disabled="inter.connected === false"
                  class="btn border border-lamp-red/50 py-3 text-paint hover:bg-lamp-red/15">
            Activar emergencia
          </button>
          <button v-else @click="resumeNormal(inter.id)" :disabled="inter.connected === false" class="btn-primary py-3">
            Reanudar el ciclo
          </button>
        </div>
      </article>
    </div>
  </div>
</template>
