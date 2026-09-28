<script setup>
import { computed } from 'vue'
import { useTrafficStore } from '../stores/trafficStore'
import { resolveMainAxis } from '../utils/conflicts'

const store = useTrafficStore()
const g = computed(() => store.globalSettings)

const mainAxis = computed(() => resolveMainAxis(store.intersectionType, store.globalSettings.nightMainAxis))
const axisOptions = computed(() => store.intersectionType === '3-way'
  ? [{ id: 'EW', label: 'Este – Oeste', desc: 'La avenida que atraviesa' }, { id: 'NS', label: 'Norte', desc: 'La calle del centro' }]
  : [{ id: 'NS', label: 'Norte – Sur', desc: 'Luces de los brazos N y S' }, { id: 'EW', label: 'Este – Oeste', desc: 'Luces de los brazos E y O' }])

const nightActions = [
  { id: 'blink', label: 'Intermitente', desc: 'La avenida principal en ámbar intermitente y el resto en rojo intermitente.' },
  { id: 'reduced', label: 'Ciclos rápidos', desc: 'El ciclo sigue igual, con verdes más cortos.' }
]
</script>

<template>
  <div class="flex flex-col gap-8">
    <div>
      <h1 class="text-3xl font-extrabold tracking-tight sm:text-4xl">Tiempos globales</h1>
      <p class="mt-2 max-w-2xl text-paint-dim">Se aplican igual a todas las fases, para que cada cambio de luz sea predecible para quien conduce.</p>
    </div>

    <section class="grid gap-4 sm:grid-cols-2">
      <label class="panel flex items-center gap-4 p-5">
        <span class="h-10 w-10 shrink-0 rounded-full bg-lamp-amber shadow-[0_0_18px_rgba(255,168,38,0.45)]" aria-hidden="true"></span>
        <span class="flex-1">
          <span class="block text-lg font-bold">Ámbar</span>
          <span class="block text-sm text-paint-dim">Aviso antes del rojo</span>
        </span>
        <span class="flex items-baseline gap-1.5">
          <input type="number" v-model.number="store.globalSettings.globalYellowTime" min="1" class="field num w-20 text-center text-xl font-semibold" />
          <span class="text-sm text-paint-faint">s</span>
        </span>
      </label>
      <label class="panel flex items-center gap-4 p-5">
        <span class="h-10 w-10 shrink-0 rounded-full bg-lamp-red shadow-[0_0_18px_rgba(242,72,47,0.45)]" aria-hidden="true"></span>
        <span class="flex-1">
          <span class="block text-lg font-bold">Rojo de despeje</span>
          <span class="block text-sm text-paint-dim">Todo en rojo mientras se vacía el cruce</span>
        </span>
        <span class="flex items-baseline gap-1.5">
          <input type="number" v-model.number="store.globalSettings.globalRedTime" min="0" class="field num w-20 text-center text-xl font-semibold" />
          <span class="text-sm text-paint-faint">s</span>
        </span>
      </label>
    </section>

    <section class="panel">
      <div class="flex items-center justify-between gap-4 p-5">
        <div>
          <h2 class="text-lg font-bold">Modo nocturno</h2>
          <p class="mt-1 text-sm text-paint-dim">Cambia el comportamiento del cruce según la hora del juego.</p>
        </div>
        <button
          role="switch"
          :aria-checked="g.nightModeEnabled"
          aria-label="Modo nocturno"
          @click="store.globalSettings.nightModeEnabled = !g.nightModeEnabled"
          class="relative h-7 w-12 shrink-0 rounded-full border-2 transition-colors"
          :class="g.nightModeEnabled ? 'border-pole bg-pole' : 'border-asphalt-600 bg-asphalt-950'"
        >
          <span
            class="absolute left-0.5 top-0.5 h-5 w-5 rounded-full transition-transform"
            :class="g.nightModeEnabled ? 'translate-x-5 bg-asphalt-950' : 'bg-paint-faint'"
          ></span>
        </button>
      </div>

      <transition name="slide-up">
        <div v-if="g.nightModeEnabled" class="flex flex-col gap-6 border-t border-asphalt-700 p-5">
          <div class="grid max-w-md grid-cols-2 gap-4">
            <label>
              <span class="field-label">Empieza a las</span>
              <span class="flex items-baseline gap-1.5">
                <input type="number" v-model.number="store.globalSettings.nightModeStart" min="0" max="23" class="field num" />
                <span class="text-sm text-paint-faint">h</span>
              </span>
            </label>
            <label>
              <span class="field-label">Termina a las</span>
              <span class="flex items-baseline gap-1.5">
                <input type="number" v-model.number="store.globalSettings.nightModeEnd" min="0" max="23" class="field num" />
                <span class="text-sm text-paint-faint">h</span>
              </span>
            </label>
          </div>

          <fieldset>
            <legend class="field-label">Qué hace el cruce de noche</legend>
            <div class="grid gap-3 sm:grid-cols-2">
              <button
                v-for="a in nightActions"
                :key="a.id"
                @click="store.globalSettings.nightModeAction = a.id"
                :aria-pressed="g.nightModeAction === a.id"
                class="choice px-4 py-3"
              >
                <span class="block font-bold text-paint">{{ a.label }}</span>
                <span class="mt-0.5 block text-sm leading-snug text-paint-dim">{{ a.desc }}</span>
              </button>
            </div>
          </fieldset>

          <fieldset v-if="g.nightModeAction === 'blink'">
            <legend class="field-label">Avenida principal</legend>
            <div class="grid gap-3 sm:grid-cols-2">
              <button
                v-for="opt in axisOptions"
                :key="opt.id"
                @click="store.globalSettings.nightMainAxis = opt.id"
                :aria-pressed="mainAxis === opt.id"
                class="choice px-4 py-3"
              >
                <span class="block font-bold text-paint">{{ opt.label }}</span>
                <span class="mt-0.5 block text-sm text-paint-dim">{{ opt.desc }}</span>
              </button>
            </div>
            <p class="mt-2 text-sm text-paint-faint">Puedes cambiar en qué brazo está cada luz en el paso de Fases.</p>
          </fieldset>

          <label v-if="g.nightModeAction === 'reduced'" class="max-w-md">
            <span class="field-label">Verde nocturno</span>
            <span class="flex items-baseline gap-1.5">
              <input type="number" v-model.number="store.globalSettings.nightModeGreenTime" min="1" class="field num" />
              <span class="text-sm text-paint-faint">s</span>
            </span>
            <span class="mt-2 block text-sm text-paint-faint">Las fases con un verde más corto no se alargan. Ámbar y rojo no cambian.</span>
          </label>
        </div>
      </transition>
    </section>
  </div>
</template>
