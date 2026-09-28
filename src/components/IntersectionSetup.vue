<script setup>
import { ref } from 'vue'
import { useTrafficStore } from '../stores/trafficStore'

const store = useTrafficStore()
const showAdvanced = ref(false)

const templates = [
  { id: '4-way', name: 'Cruce en cruz', desc: 'Cuatro brazos: Norte, Sur, Este y Oeste.' },
  { id: '3-way', name: 'Cruce en T', desc: 'Una avenida que sigue y una calle que llega por el norte.' },
  { id: 'custom', name: 'Personalizado', desc: 'Empiezas sin fases y defines cada grupo a mano.' }
]

const controllers = [
  { id: 'CTe 05', name: 'CTe 05', type: 'Avanzado', desc: 'De 2 a 8 fases. La flecha izquierda parpadea antes de pasar a recto.', image: '/modelos/cte05-cerrado.webp' },
  { id: 'DgA3', name: 'DgA3', type: 'Básico', desc: 'De 2 a 6 fases.', image: '/modelos/dga3.webp' },
  { id: 'Int-sp', name: 'Int-sp', type: 'Escolar', desc: 'Para zonas escolares.', image: '/modelos/int-sp.webp' }
]

const setLights = (n) => {
  store.lightsCount = Math.min(20, Math.max(1, Number(n) || 1))
}
</script>

<template>
  <div class="flex flex-col gap-8">
    <div>
      <h1 class="text-3xl font-extrabold tracking-tight sm:text-4xl">¿Qué tipo de cruce es?</h1>
      <p class="mt-2 max-w-2xl text-paint-dim">Según la forma del cruce, Semaluca reparte los semáforos entre los brazos y prepara una fase por cada uno.</p>
    </div>

    <div class="grid gap-4 md:grid-cols-3" role="radiogroup" aria-label="Tipo de cruce">
      <button
        v-for="tpl in templates"
        :key="tpl.id"
        @click="store.setIntersectionType(tpl.id)"
        role="radio"
        :aria-checked="store.intersectionType === tpl.id"
        class="choice group flex items-center gap-4 p-4 md:flex-col md:items-start"
      >
        <!-- Planta esquemática -->
        <svg viewBox="0 0 64 64" class="h-16 w-16 shrink-0 md:h-20 md:w-20" aria-hidden="true">
          <rect width="64" height="64" rx="6" fill="#3a3e42" />
          <g :fill="store.intersectionType === tpl.id ? '#1b1d1f' : '#26292c'">
            <rect x="22" y="0" width="20" height="42" />
            <rect v-if="tpl.id !== '3-way'" x="22" y="22" width="20" height="42" />
            <rect x="0" y="22" width="64" height="20" />
          </g>
          <g stroke="#eeeee8" stroke-opacity="0.6" stroke-width="1.2" stroke-dasharray="3 3">
            <path d="M32 0V20" />
            <path v-if="tpl.id !== '3-way'" d="M32 44V64" />
            <path d="M0 32H20M44 32H64" />
          </g>
          <circle v-if="tpl.id === 'custom'" cx="32" cy="32" r="6" fill="none" stroke="#f2c400" stroke-width="2" />
        </svg>
        <span>
          <span class="block text-lg font-bold text-paint">{{ tpl.name }}</span>
          <span class="mt-0.5 block text-sm leading-snug text-paint-dim">{{ tpl.desc }}</span>
        </span>
      </button>
    </div>

    <section class="panel p-5">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="max-w-lg">
          <h2 class="text-lg font-bold">Semáforos en el cruce</h2>
          <p class="mt-1 text-sm text-paint-dim">Cuenta cada cabezal que tenga su propia tarjeta, peatonales incluidos. Al cambiar el tipo de cruce se reparten otra vez entre los brazos.</p>
        </div>
        <div class="flex items-center rounded-md border border-asphalt-600 bg-asphalt-950">
          <button @click="setLights(store.lightsCount - 1)" class="h-11 w-11 text-xl text-paint-dim hover:text-paint" aria-label="Quitar un semáforo">−</button>
          <input
            type="number"
            :value="store.lightsCount"
            @change="setLights($event.target.value)"
            min="1"
            max="20"
            aria-label="Cantidad de semáforos"
            class="num h-11 w-14 border-x border-asphalt-600 bg-transparent text-center text-xl font-semibold text-paint focus:outline-none"
          />
          <button @click="setLights(store.lightsCount + 1)" class="h-11 w-11 text-xl text-paint-dim hover:text-paint" aria-label="Añadir un semáforo">+</button>
        </div>
      </div>
    </section>

    <section class="panel">
      <button
        @click="showAdvanced = !showAdvanced"
        :aria-expanded="showAdvanced"
        class="flex w-full items-center justify-between gap-4 rounded-lg p-5 text-left"
      >
        <span>
          <span class="block text-lg font-bold">Controlador</span>
          <span class="mt-0.5 block text-sm text-paint-dim">Usando {{ store.hardwareModel }}. Cambia el comportamiento de las flechas de giro.</span>
        </span>
        <svg viewBox="0 0 16 16" class="h-5 w-5 shrink-0 text-paint-dim transition-transform" :class="showAdvanced ? 'rotate-180' : ''" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6l5 5 5-5" /></svg>
      </button>

      <transition name="slide-up">
        <div v-if="showAdvanced" class="grid gap-4 border-t border-asphalt-700 p-5 sm:grid-cols-3" role="radiogroup" aria-label="Controlador">
          <button
            v-for="ctrl in controllers"
            :key="ctrl.id"
            @click="store.hardwareModel = ctrl.id"
            role="radio"
            :aria-checked="store.hardwareModel === ctrl.id"
            class="choice overflow-hidden"
          >
            <img :src="ctrl.image" :alt="ctrl.name" class="aspect-[16/9] w-full object-cover" />
            <span class="block p-3">
              <span class="flex items-baseline justify-between gap-2">
                <span class="font-bold text-paint">{{ ctrl.name }}</span>
                <span class="text-xs font-semibold text-pole">{{ ctrl.type }}</span>
              </span>
              <span class="mt-1 block text-sm leading-snug text-paint-dim">{{ ctrl.desc }}</span>
            </span>
          </button>
        </div>
      </transition>
    </section>
  </div>
</template>
